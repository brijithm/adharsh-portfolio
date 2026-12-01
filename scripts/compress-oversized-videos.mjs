
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

const SOURCE = path.join(ROOT, "Works");
const OUTPUT = path.join(ROOT, "Works_Compressed");

const LIMIT = 95 * 1024 * 1024;
const TARGET = 90 * 1024 * 1024;
const AUDIO_BITRATE = 128000;

function run(command, args) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    stdio: "inherit",
    windowsHide: true,
  });

  if (result.error) throw result.error;

  if (result.status !== 0) {
    throw new Error(`${command} exited with code ${result.status}`);
  }
}

function probe(args) {
  const result = spawnSync("ffprobe", args, {
    encoding: "utf8",
    windowsHide: true,
  });

  if (result.status !== 0) {
    throw new Error(result.stderr || "FFprobe failed");
  }

  return result.stdout.trim();
}

function collectVideos(folder) {
  let files = [];

  for (const entry of fs.readdirSync(folder, {
    withFileTypes: true,
  })) {
    const fullPath = path.join(folder, entry.name);

    if (entry.isDirectory()) {
      files.push(...collectVideos(fullPath));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".mp4")) {
      files.push(fullPath);
    }
  }

  return files;
}

if (!fs.existsSync(SOURCE)) {
  throw new Error("Works folder not found. Run from the project.");
}

fs.mkdirSync(OUTPUT, { recursive: true });

const videos = collectVideos(SOURCE);

const oversized = videos.filter(
  file => fs.statSync(file).size > LIMIT
);

console.log(`\nFound ${videos.length} MP4 videos.`);
console.log(`${oversized.length} videos need compression.\n`);

let successful = 0;
let failed = 0;

for (const [index, input] of oversized.entries()) {
  const relative = path.relative(SOURCE, input);
  const output = path.join(OUTPUT, relative);
  const outputDir = path.dirname(output);

  fs.mkdirSync(outputDir, { recursive: true });

  const tempOutput = output.replace(/\.mp4$/i, ".partial.mp4");
  const passLog = path.join(outputDir, `pass-${index}`);

  try {
    const duration = Number(probe([
      "-v", "error",
      "-show_entries", "format=duration",
      "-of", "default=noprint_wrappers=1:nokey=1",
      input
    ]));

    if (!Number.isFinite(duration) || duration <= 0) {
      throw new Error("Invalid video duration");
    }

    const hasAudio = probe([
      "-v", "error",
      "-select_streams", "a:0",
      "-show_entries", "stream=index",
      "-of", "csv=p=0",
      input
    ]).length > 0;

    const audioRate = hasAudio ? AUDIO_BITRATE : 0;

    const totalRate = Math.floor(
      (TARGET * 8 / duration) * 0.92
    );

    const videoRate = Math.max(
      250000,
      totalRate - audioRate
    );

    console.log(`\n[${index + 1}/${oversized.length}] ${relative}`);
    console.log(`Duration: ${duration.toFixed(1)} seconds`);
    console.log(`Video bitrate: ${Math.round(videoRate / 1000)} kbps`);

    fs.rmSync(tempOutput, { force: true });

    const common = [
      "-hide_banner",
      "-y",
      "-i", input,
      "-map", "0:v:0",
      "-c:v", "libx264",
      "-preset", "slow",
      "-b:v", String(videoRate),
      "-pix_fmt", "yuv420p",
      "-map_metadata", "0",
      "-passlogfile", passLog,
    ];

    console.log("Pass 1/2...");
    run("ffmpeg", [
      ...common,
      "-an",
      "-pass", "1",
      "-f", "null",
      "NUL",
    ]);

    console.log("Pass 2/2...");

    const secondPass = [
      ...common,
      "-map", "0:a?",
      "-c:a", "aac",
      "-b:a", "128k",
      "-pass", "2",
      "-movflags", "+faststart",
      tempOutput,
    ];

    run("ffmpeg", secondPass);

    const outputSize = fs.statSync(tempOutput).size;

    if (outputSize >= LIMIT) {
      throw new Error(
        `Output is too large: ${(outputSize / 1048576).toFixed(2)} MiB`
      );
    }

    // Verify the resulting MP4 can be read.
    probe([
      "-v", "error",
      "-show_entries", "format=duration",
      "-of", "default=noprint_wrappers=1:nokey=1",
      tempOutput
    ]);

    fs.rmSync(output, { force: true });
    fs.renameSync(tempOutput, output);

    const originalSize = fs.statSync(input).size;

    console.log(
      `SUCCESS: ${(originalSize / 1048576).toFixed(1)} MiB`
      + ` -> ${(outputSize / 1048576).toFixed(1)} MiB`
    );

    successful++;
  } catch (error) {
    console.error(`FAILED: ${relative}`);
    console.error(error.message);
    fs.rmSync(tempOutput, { force: true });
    failed++;
  } finally {
    for (const suffix of ["", ".mbtree"]) {
      fs.rmSync(passLog + suffix, { force: true });
    }
  }
}

console.log("\n========== COMPRESSION SUMMARY ==========");
console.log(`Successful: ${successful}`);
console.log(`Failed: ${failed}`);
console.log(`Output folder: ${OUTPUT}`);
console.log("Original Works/ videos were not modified.");
