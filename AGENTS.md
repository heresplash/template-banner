# {{name}} (agent notes)

A HereSplash folder project: a {{option.size}} GDN HTML5 banner.

- The project is the folder: `doc.json` (settings, main timeline),
  `library/<id>.json` (one symbol each), `{{name}}.xh5` (the index — what
  every file is). Prefer editing through the HereSplash editor or its MCP
  tools; hand edits of the JSON are read back when the editor's window
  gets focus.
- Publish type is "GDN HTML5 banner": heresplash-lite (SVG, no pixi.js), so no
  player scripts, sounds or videos; keep the zipped `output/` under
  150 KB.
- The clickTag is written by Publish (`?clickTAG=` from the ad server,
  `#clickArea` over the stage); do not add your own.
- The banner must end within 30 s and stop (the `actions` layer's stop on
  the last frame). It does not loop.
- `assets/` = files published as they are (never packed or re-encoded).
- `output/` is generated: never edit it.
