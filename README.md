# Adharsh — Video Editor Portfolio

React + Vite. No animation library (custom motion only).

```bash
npm install
npm run dev
```

## Where things are
- `src/data/` — ALL placeholder content (sections, media, skills, editor, contact)
- `src/data/assets.js` — PLUG POINT: map real videos/images/links to media ids
- `public/media/` — drop real files here
- `src/styles/tokens.css` — palette, fonts, spacing
- `src/components/MediaSlot.jsx` — shows real media when mapped, else placeholder
- `src/components/editor/EditorIdentityCard.jsx` — `TEAR_ANGLE_DEG` controls the torn edge

Phase 3 (static layouts) is done. Not built yet: rest-pages navbar, scroll/hover motion, playback state.
