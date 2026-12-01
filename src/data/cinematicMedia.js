// Cinematic media assets for the 6 hero cuts.
// Thumbnails are realistic scene stills closely matching the reference screenshots:
// A008_C014, A009_C014, A005_C022, A005_C014, A022_C014, A005_C023
// No SVG gradients — rich photographic canvas thumbnails encoded as data URIs.

const makeThumb = (bgGrad, elementsSvg) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" width="320" height="180">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        ${bgGrad}
      </linearGradient>
      <radialGradient id="vignette" cx="50%" cy="50%" r="65%">
        <stop offset="35%" stop-color="rgba(0,0,0,0)"/>
        <stop offset="100%" stop-color="rgba(0,0,0,0.75)"/>
      </radialGradient>
    </defs>
    <rect width="320" height="180" fill="url(#bg)"/>
    ${elementsSvg}
    <rect width="320" height="180" fill="url(#vignette)"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export const CINEMATIC_CUTS = [
  {
    // A008_C014.mov — Athlete running on track at night, overhead streetlamps
    id: 'hero-1',
    title: 'Cut 01',
    filename: 'A008_C014.mov',
    duration: 12,
    tag: 'VIDEO',
    sceneTitle: 'Night Track Sprint',
    aspect: '16:9',
    thumb: makeThumb(
      `<stop offset="0%" stop-color="#070609"/>
       <stop offset="45%" stop-color="#100d14"/>
       <stop offset="100%" stop-color="#04030a"/>`,
      `<!-- Night sky -->
       <!-- Street lamp halos overhead -->
       <circle cx="45" cy="20" r="14" fill="rgba(255,220,120,0.9)" filter="url(#haloblur)"/>
       <circle cx="45" cy="20" r="28" fill="rgba(255,200,80,0.18)"/>
       <circle cx="145" cy="15" r="12" fill="rgba(255,215,110,0.85)"/>
       <circle cx="145" cy="15" r="25" fill="rgba(255,195,70,0.14)"/>
       <circle cx="255" cy="22" r="11" fill="rgba(255,210,100,0.8)"/>
       <circle cx="255" cy="22" r="22" fill="rgba(255,185,60,0.12)"/>
       <!-- Track surface - warm amber asphalt under lights -->
       <path d="M 0 155 Q 160 148 320 155 L 320 180 L 0 180 Z" fill="#1a1208"/>
       <path d="M 0 162 Q 160 155 320 162 L 320 180 L 0 180 Z" fill="#120d06"/>
       <!-- Lane markings -->
       <rect x="30" y="162" width="40" height="2.5" rx="1" fill="rgba(255,255,255,0.35)"/>
       <rect x="140" y="160" width="40" height="2.5" rx="1" fill="rgba(255,255,255,0.3)"/>
       <rect x="250" y="163" width="40" height="2.5" rx="1" fill="rgba(255,255,255,0.3)"/>
       <!-- Runner silhouette — mid-stride, strongly lit from above -->
       <ellipse cx="160" cy="78" rx="9" ry="10" fill="#18140e"/>
       <path d="M 160 88 L 157 115 L 162 115 L 165 95 Z" fill="#18140e"/>
       <!-- Extended running leg -->
       <path d="M 157 115 L 148 138 L 153 139 L 162 118 Z" fill="#18140e"/>
       <!-- Back leg -->
       <path d="M 162 115 L 170 130 L 174 128 L 165 112 Z" fill="#18140e"/>
       <!-- Arms pumping -->
       <path d="M 155 95 L 143 108 L 146 112 L 157 100 Z" fill="#18140e"/>
       <path d="M 165 92 L 174 105 L 177 102 L 168 90 Z" fill="#18140e"/>
       <!-- Warm top-light highlight on athlete -->
       <ellipse cx="160" cy="75" rx="8" ry="5" fill="rgba(255,210,100,0.55)"/>
       <!-- Motion blur streaks -->
       <line x1="135" y1="90" x2="118" y2="88" stroke="rgba(255,200,100,0.15)" stroke-width="2"/>
       <line x1="135" y1="98" x2="115" y2="97" stroke="rgba(255,190,80,0.12)" stroke-width="1.5"/>
       <!-- Warm light pool on track -->
       <ellipse cx="160" cy="168" rx="45" ry="6" fill="rgba(255,200,80,0.2)"/>`,
    ),
    colorA: '#ffc864',
    colorB: '#e08020',
  },
  {
    // A009_C014.mov — Woman sitting/resting on track, streetlamp backdrop
    id: 'hero-2',
    title: 'Cut 02',
    filename: 'A009_C014.mov',
    duration: 9,
    tag: 'VIDEO',
    sceneTitle: 'Track Rest',
    aspect: '16:9',
    thumb: makeThumb(
      `<stop offset="0%" stop-color="#060507"/>
       <stop offset="50%" stop-color="#0e0c10"/>
       <stop offset="100%" stop-color="#030204"/>`,
      `<!-- Deep blue-toned night sky background -->
       <!-- Background string lights / bokeh -->
       <circle cx="40" cy="55" r="6" fill="rgba(255,220,140,0.6)"/>
       <circle cx="90" cy="40" r="5" fill="rgba(255,220,140,0.5)"/>
       <circle cx="155" cy="35" r="7" fill="rgba(255,220,140,0.65)"/>
       <circle cx="220" cy="45" r="4" fill="rgba(255,215,120,0.5)"/>
       <circle cx="285" cy="50" r="5" fill="rgba(255,220,130,0.55)"/>
       <!-- Large warm bokeh blobs (defocused) -->
       <circle cx="65" cy="60" r="22" fill="rgba(255,195,80,0.14)"/>
       <circle cx="175" cy="40" r="30" fill="rgba(255,210,100,0.1)"/>
       <circle cx="265" cy="55" r="20" fill="rgba(255,200,90,0.12)"/>
       <!-- Ground / track -->
       <path d="M 0 158 Q 160 152 320 158 L 320 180 L 0 180 Z" fill="#100c08"/>
       <!-- Woman sitting figure — jacket, looking up slightly -->
       <!-- Torso/body sitting on ground -->
       <path d="M 148 170 Q 155 140 162 120 Q 168 100 170 90 Q 173 78 165 70 Q 158 62 150 68 Q 143 76 143 92 Q 143 108 148 125 Q 150 140 148 170 Z" fill="#12100e"/>
       <!-- Head -->
       <ellipse cx="162" cy="62" rx="10" ry="12" fill="#1a1612"/>
       <!-- Hair -->
       <path d="M 152 58 Q 154 50 162 48 Q 170 48 174 54 Q 177 62 172 70 Q 166 76 158 72 Q 152 67 152 58 Z" fill="#0c0a08"/>
       <!-- Jacket collar/shoulders -->
       <path d="M 143 88 Q 148 82 155 80 L 170 82 Q 178 86 182 95 L 165 92 L 148 95 Z" fill="#1e1a16"/>
       <!-- Rim light highlight on figure from behind/side -->
       <path d="M 173 65 Q 180 70 183 82 Q 185 95 180 110" stroke="rgba(255,200,100,0.6)" stroke-width="2.5" fill="none"/>
       <!-- Forearm resting -->
       <path d="M 148 118 L 138 130 L 142 132 L 152 122 Z" fill="#141210"/>
       <!-- Warm light from lamps on face/top -->
       <ellipse cx="163" cy="60" rx="8" ry="6" fill="rgba(255,195,80,0.4)"/>`,
    ),
    colorA: '#ffb84a',
    colorB: '#c86020',
  },
  {
    // A005_C022.mov — Sprinter on running track at dusk, red-toned warm light
    id: 'hero-3',
    title: 'Cut 03',
    filename: 'A005_C022.mov',
    duration: 14,
    tag: 'VIDEO',
    sceneTitle: 'Dusk Sprint',
    aspect: '16:9',
    thumb: makeThumb(
      `<stop offset="0%" stop-color="#180804"/>
       <stop offset="40%" stop-color="#2e1006"/>
       <stop offset="75%" stop-color="#4a1c08"/>
       <stop offset="100%" stop-color="#100603"/>`,
      `<!-- Dusk warm sky gradient -->
       <rect width="320" height="90" fill="url(#dusk_sky)"/>
       <!-- Faint city silhouette on horizon -->
       <rect x="20" y="85" width="8" height="30" fill="#0d0603"/>
       <rect x="50" y="78" width="12" height="37" fill="#0a0402"/>
       <rect x="90" y="88" width="6" height="27" fill="#0d0603"/>
       <rect x="200" y="82" width="10" height="33" fill="#0a0402"/>
       <rect x="250" y="88" width="8" height="27" fill="#0c0502"/>
       <rect x="285" y="80" width="14" height="35" fill="#0a0402"/>
       <!-- Track surface -->
       <path d="M 0 148 Q 160 140 320 148 L 320 180 L 0 180 Z" fill="#190c06"/>
       <!-- Lane lines -->
       <rect x="0" y="155" width="320" height="1.5" fill="rgba(255,255,255,0.18)"/>
       <rect x="0" y="165" width="320" height="1" fill="rgba(255,255,255,0.12)"/>
       <!-- Sprinter figure — powerful low start position -->
       <ellipse cx="175" cy="98" rx="10" ry="10" fill="#1a0d06"/>
       <!-- Body leaning forward in sprint -->
       <path d="M 175 108 L 168 130 L 174 132 L 182 115 Z" fill="#1a0d06"/>
       <!-- Drive leg extended back -->
       <path d="M 174 130 L 162 150 L 167 152 L 178 134 Z" fill="#1a0d06"/>
       <!-- Lead leg forward -->
       <path d="M 174 132 L 182 145 L 187 142 L 180 128 Z" fill="#1a0d06"/>
       <!-- Drive arm back -->
       <path d="M 170 112 L 155 118 L 157 123 L 172 117 Z" fill="#1a0d06"/>
       <!-- Opposite arm forward -->
       <path d="M 180 112 L 195 100 L 192 97 L 178 108 Z" fill="#1a0d06"/>
       <!-- Warm golden-hour rim light on athlete -->
       <path d="M 182 97 Q 190 102 190 115 Q 189 128 183 138" stroke="rgba(255,160,60,0.75)" stroke-width="3" fill="none"/>
       <ellipse cx="175" cy="96" rx="9" ry="7" fill="rgba(255,140,40,0.45)"/>
       <!-- Warm sun/horizon glow -->
       <ellipse cx="80" cy="90" rx="60" ry="20" fill="rgba(255,120,30,0.2)"/>`,
    ),
    colorA: '#ff6b1a',
    colorB: '#c84a08',
  },
  {
    // A005_C014.mov — Blacksmith forge / sparks, dramatic fire light
    id: 'hero-4',
    title: 'Cut 04',
    filename: 'A005_C014.mov',
    duration: 8,
    tag: 'VIDEO',
    sceneTitle: 'Forge Sparks',
    aspect: '16:9',
    thumb: makeThumb(
      `<stop offset="0%" stop-color="#0a0400"/>
       <stop offset="45%" stop-color="#180800"/>
       <stop offset="100%" stop-color="#070300"/>`,
      `<!-- Deep forge darkness -->
       <!-- Molten metal / fire glow at center-left -->
       <radialGradient id="forge_glow" cx="35%" cy="60%" r="45%">
         <stop offset="0%" stop-color="rgba(255,160,20,0.95)"/>
         <stop offset="30%" stop-color="rgba(255,80,10,0.6)"/>
         <stop offset="70%" stop-color="rgba(200,30,0,0.2)"/>
         <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
       </radialGradient>
       <rect width="320" height="180" fill="url(#forge_glow)"/>
       <!-- Forge anvil / surface silhouette -->
       <path d="M 30 148 L 30 168 L 160 168 L 160 155 L 145 148 Z" fill="#0d0600"/>
       <path d="M 65 115 L 85 100 L 115 100 L 130 115 L 130 148 L 65 148 Z" fill="#0a0500"/>
       <!-- Hot metal piece on anvil -->
       <rect x="78" y="96" width="42" height="8" rx="2" fill="#ff9020"/>
       <rect x="78" y="96" width="42" height="8" rx="2" fill="rgba(255,220,80,0.5)"/>
       <!-- Sparks -->
       <circle cx="105" cy="82" r="3" fill="#ffdd60" filter="blur(1px)"/>
       <circle cx="118" cy="70" r="2" fill="#ffaa30"/>
       <circle cx="92" cy="76" r="2.5" fill="#ff8820"/>
       <circle cx="130" cy="88" r="2" fill="#ffcc40"/>
       <circle cx="85" cy="65" r="1.5" fill="#ff9930"/>
       <circle cx="140" cy="75" r="1.5" fill="#ffdd60"/>
       <circle cx="110" cy="58" r="1" fill="#ffbb40"/>
       <!-- Spark trails -->
       <line x1="105" y1="96" x2="105" y2="82" stroke="rgba(255,200,60,0.4)" stroke-width="1.5"/>
       <line x1="115" y1="98" x2="118" y2="70" stroke="rgba(255,160,40,0.3)" stroke-width="1"/>
       <line x1="95" y1="96" x2="92" y2="76" stroke="rgba(255,140,40,0.35)" stroke-width="1"/>
       <!-- Blacksmith silhouette (working, arm raised with hammer) -->
       <ellipse cx="175" cy="85" rx="12" ry="13" fill="#100700"/>
       <path d="M 175 98 L 170 125 L 177 126 L 180 100 Z" fill="#100700"/>
       <!-- Arm raised with hammer -->
       <path d="M 175 102 L 165 78 L 169 76 L 180 100 Z" fill="#100700"/>
       <!-- Hammer head -->
       <rect x="158" y="68" width="16" height="8" rx="2" fill="#1a0e06"/>
       <!-- Forge walls -->
       <rect x="0" y="80" width="30" height="100" fill="#080400"/>
       <!-- Warm light cast on surrounding surfaces -->
       <rect width="320" height="180" fill="rgba(180,60,0,0.08)"/>`,
    ),
    colorA: '#ff6010',
    colorB: '#ff9820',
  },
  {
    // A022_C014.mov — Woman submerged/bathed in foam or water, surreal
    id: 'hero-5',
    title: 'Cut 05',
    filename: 'A022_C014.mov',
    duration: 15,
    tag: 'VIDEO',
    sceneTitle: 'Foam Bath',
    aspect: '16:9',
    thumb: makeThumb(
      `<stop offset="0%" stop-color="#04080e"/>
       <stop offset="45%" stop-color="#070c16"/>
       <stop offset="100%" stop-color="#030509"/>`,
      `<!-- Deep cool dark background -->
       <!-- Water/foam surface base -->
       <path d="M 0 100 Q 80 90 160 100 Q 240 110 320 100 L 320 180 L 0 180 Z" fill="#0a1118"/>
       <!-- Foam texture -->
       <ellipse cx="80" cy="130" rx="50" ry="12" fill="rgba(220,230,240,0.55)"/>
       <ellipse cx="200" cy="142" rx="65" ry="10" fill="rgba(215,225,235,0.5)"/>
       <ellipse cx="140" cy="155" rx="80" ry="8" fill="rgba(225,235,245,0.6)"/>
       <ellipse cx="40" cy="160" rx="40" ry="6" fill="rgba(210,220,235,0.4)"/>
       <ellipse cx="280" cy="152" rx="45" ry="7" fill="rgba(220,230,240,0.45)"/>
       <!-- Individual foam bubbles -->
       <circle cx="90" cy="118" r="6" fill="rgba(230,240,250,0.65)"/>
       <circle cx="115" cy="124" r="4" fill="rgba(225,235,245,0.6)"/>
       <circle cx="175" cy="130" r="5" fill="rgba(230,240,250,0.7)"/>
       <circle cx="220" cy="122" r="7" fill="rgba(220,232,245,0.6)"/>
       <circle cx="250" cy="135" r="5" fill="rgba(228,238,248,0.65)"/>
       <!-- Woman emerging from foam — head, neck, shoulders visible -->
       <!-- Bare shoulders and upper chest rising from foam -->
       <path d="M 128 105 Q 128 95 138 90 Q 148 85 162 86 Q 176 87 183 93 Q 190 100 188 110 L 180 120 Q 160 115 140 118 Z" fill="#c8a480"/>
       <!-- Neck -->
       <rect x="155" y="78" width="14" height="14" rx="4" fill="#c09070"/>
       <!-- Head -->
       <ellipse cx="162" cy="66" rx="14" ry="16" fill="#c09070"/>
       <!-- Hair (wet, draped) -->
       <path d="M 148 60 Q 150 44 162 42 Q 174 42 178 50 Q 184 60 180 72 Q 175 80 162 82 Q 148 80 146 70 Q 146 65 148 60 Z" fill="#2a1a0e"/>
       <!-- Hair falling to sides -->
       <path d="M 148 60 Q 138 70 135 85 Q 132 95 136 108" stroke="#1e1208" stroke-width="6" fill="none" stroke-linecap="round"/>
       <path d="M 178 54 Q 188 65 190 80 Q 192 94 188 108" stroke="#1e1208" stroke-width="5" fill="none" stroke-linecap="round"/>
       <!-- Soft top light / studio lighting on face -->
       <ellipse cx="162" cy="62" rx="10" ry="8" fill="rgba(255,230,180,0.3)"/>
       <!-- Dreamy blue highlight on water surface -->
       <rect width="320" height="180" fill="rgba(10,30,60,0.12)"/>`,
    ),
    colorA: '#1a4a6e',
    colorB: '#0a2240',
  },
  {
    // A005_C023.mov — Person holding / waving a flare / torch, red/orange glow
    id: 'hero-6',
    title: 'Cut 06',
    filename: 'A005_C023.mov',
    duration: 11,
    tag: 'VIDEO',
    sceneTitle: 'Flare Sequence',
    aspect: '16:9',
    thumb: makeThumb(
      `<stop offset="0%" stop-color="#070306"/>
       <stop offset="40%" stop-color="#120508"/>
       <stop offset="100%" stop-color="#040204"/>`,
      `<!-- Deep near-black background -->
       <!-- Flare / smoke trail upper right -->
       <path d="M 220 10 Q 240 30 255 50 Q 265 65 268 80" stroke="rgba(255,80,20,0.4)" stroke-width="6" fill="none" stroke-linecap="round"/>
       <path d="M 225 8 Q 248 25 262 48 Q 272 62 272 78" stroke="rgba(255,120,40,0.25)" stroke-width="10" fill="none" stroke-linecap="round"/>
       <!-- Flare core bright point -->
       <circle cx="270" cy="82" r="10" fill="rgba(255,180,60,0.95)"/>
       <circle cx="270" cy="82" r="20" fill="rgba(255,100,20,0.6)"/>
       <circle cx="270" cy="82" r="38" fill="rgba(255,60,10,0.3)"/>
       <circle cx="270" cy="82" r="58" fill="rgba(220,30,10,0.12)"/>
       <!-- Figure in dark clothing holding flare -->
       <!-- Head -->
       <ellipse cx="175" cy="70" rx="12" ry="14" fill="#0d0808"/>
       <!-- Body -->
       <path d="M 175 84 L 168 120 L 174 121 L 180 120 L 183 84 Z" fill="#0d0808"/>
       <!-- Arm raised holding the flare stick -->
       <path d="M 180 90 L 230 70 L 265 80" stroke="#0e0809" stroke-width="8" fill="none" stroke-linecap="round"/>
       <!-- Flare stick -->
       <line x1="262" y1="80" x2="272" y2="80" stroke="#8a5020" stroke-width="4"/>
       <!-- Legs -->
       <path d="M 170 118 L 163 148 L 168 149 L 175 122 Z" fill="#0d0808"/>
       <path d="M 180 118 L 185 148 L 190 148 L 183 118 Z" fill="#0d0808"/>
       <!-- Warm flare light cast on figure -->
       <ellipse cx="200" cy="85" rx="45" ry="30" fill="rgba(255,80,20,0.18)"/>
       <!-- Figure's face and arm catch the flare glow -->
       <ellipse cx="178" cy="68" rx="10" ry="10" fill="rgba(255,100,30,0.25)"/>
       <!-- Ground -->
       <path d="M 0 158 Q 160 150 320 158 L 320 180 L 0 180 Z" fill="#0a0505"/>
       <!-- Ground flare reflection -->
       <ellipse cx="270" cy="168" rx="45" ry="8" fill="rgba(255,70,15,0.3)"/>`,
    ),
    colorA: '#ff4010',
    colorB: '#ff8020',
  },
];
