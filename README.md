# {{name}}

A Google Display Network HTML5 banner ({{option.size}}), made with HereSplash
from the GDN banner template.

- Open `{{name}}.xh5` (or this folder) in HereSplash.
- 15 seconds at 24 fps, no loop: the last frame stops.
- Each part (Background, Product, Headline, Subline, Button) is a symbol
  animated inside; the main timeline only places them. Double-click one to
  change its art or its motion.
- **Publish** (Shift+F12) writes `output/`: `index.html` with the
  `ad.size` meta, the clickTag script and a click area over the banner,
  played by heresplash-lite (no pixi.js). Zip `output/` and upload it to Google Ads.
- Pictures are published at twice the size they are shown (Publish ›
  Picture size), except on the 970 × 250 billboard.
- `assets/`: files here are published as they are and loaded from there,
  never packed (like a Vite project's `public/`).
