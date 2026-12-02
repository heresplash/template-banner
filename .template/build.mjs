// Rebuilds the banner project in this repository through the hm05 editor:
// every part a symbol animated inside (layer motions), the main timeline
// 15 s at 24 fps with a stop at the end, then setup.js run for 300 × 250.
//   cd ../../demos/_tools && HM05_URL=<editor> node ../../templates/banner/.template/build.mjs
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { openEditor } from "../../../demos/_tools/editor.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FPS = 24;
const FRAMES = 15 * FPS;
const NAVY = "#14213d";
const GOLD = "#fca311";

const rect = (x, y, w, h) => [x, y, x + w, y, x + w, y + h, x, y + h];
const round = (x, y, w, h, r, n = 6) => {
	const pts = [];
	for (const [cx, cy, a0] of [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]])
		for (let i = 0; i <= n; i++) {
			const a = ((a0 + (i * 90) / n) * Math.PI) / 180;
			pts.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
		}
	return pts;
};
const circle = (r, n = 48) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI)]).flat();
const star = (r, inner) => Array.from({ length: 10 }, (_, i) => [Math.sin((i * Math.PI) / 5) * (i % 2 ? inner : r), -Math.cos((i * Math.PI) / 5) * (i % 2 ? inner : r)]).flat();

const ed = await openEditor({ width: 1400, height: 900 });
try {
	await ed.newFile("Banner", { width: 300, height: 250, fps: FPS, background: NAVY });
	await ed.run("color.setSecondary", "none");
	const symbolId = async (name) => Object.values((await ed.doc()).library).find((s) => s.name === name).id;
	const text = async (x, y, w, s, size, color, bold = true) => {
		await ed.run("editor.set", { fontSize: size, textBold: bold, textAlign: "center" });
		await ed.run("color.setPrimary", color);
		await ed.run("draw.addText", x, y, w, s);
	};
	/** a symbol whose art layer runs `frames` frames, layer motions on it, a stop at its end */
	const part = async (name, frames, draw, motions) => {
		await ed.run("symbol.new", name);
		await draw();
		await ed.run("selection.deselect");
		const art = (await ed.state()).layers[0].id;
		await ed.run("layer.rename", art, "art");
		if (frames > 1) {
			await ed.run("timeline.goto", frames - 1);
			await ed.run("timeline.insertFrame");
			for (const [kind, start, length, params] of motions) {
				await ed.run("canned.add", kind, { layerId: art, start, length });
				if (params) {
					const id = (await ed.doc()).library[await symbolId(name)].scenes[0].timeline.rows.find((r) => r.id === art).cannedMotions.at(-1).id;
					await ed.run("canned.update", art, id, { params });
				}
			}
			await ed.run("layer.add", "script");
			const actions = (await ed.state()).activeLayerId;
			await ed.run("layer.rename", actions, "actions");
			await ed.run("playback.setFrameActions", actions, frames - 1, [{ type: "stop" }]);
		}
		await ed.run("symbol.closeTab");
		return symbolId(name);
	};

	const parts = {
		Background: await part("Background", 1, () => ed.run("draw.addShape", { rings: [rect(0, 0, 100, 100)], fill: NAVY }), []),
		Product: await part(
			"Product",
			FPS * 2,
			async () => {
				await ed.run("draw.addShape", { rings: [circle(50)], fill: GOLD });
				await ed.run("draw.addShape", { rings: [star(30, 13)], fill: "#ffffff" });
			},
			[["popIn", 0, 12]]
		),
		Headline: await part("Headline", FPS * 2, () => text(-140, -16, 280, "Your headline here", 24, "#ffffff"), [["slideIn", 6, 12, { direction: "left", distance: 40, fade: true }]]),
		Subline: await part("Subline", FPS * 2, () => text(-140, -10, 280, "One short line about the offer", 14, "#c9d3e6", false), [["fadeIn", 18, 12]]),
		Button: await part(
			"Button",
			FRAMES - 30,
			async () => {
				await ed.run("draw.addShape", { rings: [round(-62, -18, 124, 36, 18)], fill: GOLD });
				await text(-62, -10, 124, "Learn more", 15, NAVY);
			},
			[["popIn", 30, 10], ["pulse", 150, 15], ["pulse", 300, 15]]
		),
	};

	// the main timeline: one layer per part (bottom → top), all 15 s, a stop at the end
	const first = (await ed.state()).layers[0].id;
	await ed.run("layer.delete", first).catch(() => undefined);
	for (const name of ["Background", "Product", "Headline", "Subline", "Button"]) {
		await ed.run("layer.add", "vector");
		const layer = (await ed.state()).activeLayerId;
		await ed.run("layer.rename", layer, name);
		await ed.run("timeline.goto", 0);
		await ed.run("library.placeInstance", parts[name], 0, 0);
		await ed.run("timeline.goto", FRAMES - 1);
		await ed.run("timeline.insertFrame");
	}
	for (const layer of (await ed.state()).layers) if (!["Background", "Product", "Headline", "Subline", "Button"].includes(layer.name)) await ed.run("layer.delete", layer.id);
	await ed.run("layer.add", "script");
	const actions = (await ed.state()).activeLayerId;
	await ed.run("layer.rename", actions, "actions");
	await ed.run("playback.setFrameActions", actions, FRAMES - 1, [{ type: "stop" }]);
	await ed.run("timeline.goto", 0);
	await ed.run("selection.deselect");

	// the size: THE layouts live in setup.js (also run for every new project)
	await ed.run("script.runFile", readFileSync(join(REPO, ".template/setup.js"), "utf8"), "setup.js", { size: "300x250" });

	// save: the project files replace the old ones; the repository's own files stay
	const files = await ed.eval(() => window.hm05.projectFiles());
	const own = new Set([".git", ".github", ".template", ".gitignore", "README.md", "AGENTS.md", "assets"]);
	for (const n of readdirSync(REPO)) if (!own.has(n)) rmSync(join(REPO, n), { recursive: true, force: true });
	for (const [p, b64] of Object.entries(files)) {
		mkdirSync(dirname(join(REPO, p)), { recursive: true });
		writeFileSync(join(REPO, p), Buffer.from(b64, "base64"));
	}
	await ed.shot(join(REPO, ".github/preview.png"), { frame: FRAMES - 1 });
	console.log(`saved ${Object.keys(files).length} files; errors: ${ed.errors.length ? ed.errors.join("\n") : "none"}`);
} finally {
	await ed.close();
}
