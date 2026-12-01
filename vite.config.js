import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { CURATED_WORKS_FILES } from './src/data/curatedMedia.js';

const PREFIX = '/media/curated/';

function createCuratedMediaMiddleware(rootDir) {
  return (req, res, next) => {
    const cleanUrl = (req.url || '').split('?')[0];
    if (!cleanUrl.startsWith(PREFIX)) return next();

    const key = decodeURIComponent(cleanUrl.slice(PREFIX.length));
    const relPath = CURATED_WORKS_FILES[key];
    if (!relPath) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }

    const absPath = path.resolve(rootDir, relPath);
    if (!fs.existsSync(absPath)) {
      res.statusCode = 404;
      res.end('File missing');
      return;
    }

    const stat = fs.statSync(absPath);
    const total = stat.size;
    const range = req.headers.range;

    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');

    if (range) {
      const match = /bytes=(\d+)-(\d*)/.exec(range);
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(total - 1, Number(match[2])) : total - 1;
        if (start >= total || start > end) {
          res.statusCode = 416;
          res.setHeader('Content-Range', `bytes */${total}`);
          res.end();
          return;
        }
        res.statusCode = 206;
        res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
        res.setHeader('Content-Length', end - start + 1);
        fs.createReadStream(absPath, { start, end }).pipe(res);
        return;
      }
    }

    res.statusCode = 200;
    res.setHeader('Content-Length', total);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(absPath).pipe(res);
  };
}

function curatedWorksMediaPlugin() {
  let rootDir = process.cwd();
  return {
    name: 'curated-works-media',
    configResolved(config) {
      rootDir = config.root;
    },
    configureServer(server) {
      server.middlewares.use(createCuratedMediaMiddleware(rootDir));
    },
    configurePreviewServer(server) {
      server.middlewares.use(createCuratedMediaMiddleware(rootDir));
    },
  };
}

export default defineConfig({
  plugins: [react(), curatedWorksMediaPlugin()],
});
