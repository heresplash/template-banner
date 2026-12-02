// Run once by File › New from Template with the size picked: sets the stage
// and moves every part of the banner to that size's place. The repository
// holds the 300 × 250 that build.mjs made by running this same script.
const LAYOUTS = {
	"300x250": { Product: [150, 68, 0.8], Headline: [150, 138, 0.85], Subline: [150, 170, 0.8], Button: [150, 212, 0.9] },
	"970x250": { Product: [150, 125, 1.6], Headline: [480, 100, 1.4], Subline: [480, 150, 1.1], Button: [810, 125, 1.4] },
	"320x480": { Product: [160, 150, 1.6], Headline: [160, 285, 1], Subline: [160, 320, 0.95], Button: [160, 400, 1.2] },
	"300x600": { Product: [150, 185, 1.6], Headline: [150, 335, 1], Subline: [150, 372, 0.9], Button: [150, 480, 1.2] },
	"320x50": { Product: [25, 25, 0.36], Headline: [138, 18, 0.62], Subline: [138, 36, 0.55], Button: [272, 25, 0.6] },
};

export default hm05.defineCommand({
	name: "Banner size",
	options: [{ key: "size", label: "Size", type: "select", choices: Object.keys(LAYOUTS), default: "300x250" }],
	async run(api, o) {
		const layout = LAYOUTS[o.size];
		if (!layout) throw new Error(`No layout for ${o.size}`);
		const [width, height] = o.size.split("x").map(Number);
		// pictures at twice their shown size, except on the billboard (file size)
		const scale = width === 970 ? 1 : 2;
		await api.run("document.setSettings", { width, height, publishType: "gdn", publishFit: scale, publishResolution: scale });
		const names = new Map(api.symbols().map((s) => [s.id, s.name]));
		/** @type {Record<string, number[]>} */
		const transforms = {};
		for (const e of await api.elements(0)) {
			const name = names.get(e.symbolId ?? "");
			if (name === "Background") transforms[e.key] = [width / 100, 0, 0, height / 100, 0, 0];
			else if (name && layout[name]) {
				const [x, y, k] = layout[name];
				transforms[e.key] = [k, 0, 0, k, x, y];
			}
		}
		await api.run("element.setTransforms", transforms);
		await api.run("selection.deselect");
		return `${width} × ${height}`;
	},
});
