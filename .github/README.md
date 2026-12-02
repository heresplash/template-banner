# HereSplash template: GDN HTML5 banner

![preview](preview.png)

A 15-second Google Display Network banner (clickTag, no loop) played by
heresplash-lite. **Use it from HereSplash: File › New from Template… › GDN HTML5
banner**, pick the size (300 × 250, 970 × 250, 320 × 480, 300 × 600,
320 × 50). The editor downloads this repository's latest commit, writes a
new project folder and runs `.template/setup.js` for the size: the stage,
where each part sits, and pictures published at 2× (1× for 970 × 250).

- `.template/template.json` — the options and what each one keeps.
- `.template/setup.js` — the command script run on the new project.
- `.template/build.mjs` — rebuilds this repository's project through the
  editor (`cd ../demos/_tools && HM05_URL=<editor> node
  ../../templates/banner/.template/build.mjs` from a HereSplash checkout).

Nothing in `.template/` or `.github/` is copied into a new project.
