// The proof this template works: File › New from Template made through the
// editor's dialog for every size (GitHub answered from this repository's
// HEAD), each project checked, published as a GDN banner and the page played:
// clickTag + ad.size, under 150 KB zipped, stopped by 16 s. Screenshots in SHOTS.
//   cd ../../demos/_tools && HM05_URL=<editor> node ../../templates/banner/.template/check.mjs
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { openEditor } from "../../../demos/_tools/editor.mjs";
import { fakeGitHub, newFromTemplate, readProject } from "../../../demos/_tools/templates.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SHOTS = process.env.SHOTS ?? "/tmp/banner-check";
const SIZES = ["300x250", "970x250", "320x480", "300x600", "320x50"];
mkdirSync(SHOTS, { recursive: true });
const fail = [];
const expect = (ok, what) => {
	console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
	if (!ok) fail.push(what);
};

const ed = await openEditor({ width: 1400, height: 900 });
try {
	await fakeGitHub(ed.page, { "heresplash/template-banner": REPO });
	for (const size of SIZES) {
		const [w, h] = size.split("x").map(Number);
		const name = `Banner ${size}`;
		await newFromTemplate(ed, "banner", name, { size });
		const doc = await ed.doc();
		expect(doc.name === name && doc.settings.width === w && doc.settings.height === h, `${size}: opened as "${doc.name}" ${doc.settings.width}×${doc.settings.height}`);
		const scale = w === 970 ? 1 : 2;
		expect(doc.settings.publishType === "gdn" && doc.settings.publishFit === scale && doc.settings.publishResolution === scale, `${size}: GDN, pictures ×${scale}`);
		const state = await ed.state();
		expect((await ed.state()).isDirty === false, `${size}: saved after setup`);
		const files = await readProject(ed, name);
		const paths = Object.keys(files);
		expect(paths.includes("doc.json") && paths.includes(`${name}.xh5`) && !paths.includes("Banner.xh5"), `${size}: index renamed (${name}.xh5)`);
		expect(!paths.some((p) => p.startsWith(".template/") || p.startsWith(".github/") || p.startsWith(".git/")), `${size}: no template-only files`);
		expect(files["AGENTS.md"]?.toString().includes(`${size.replace("x", "x")} GDN`) && files["README.md"]?.toString().startsWith(`# ${name}`), `${size}: README / AGENTS filled`);
		expect(!!files[".gitignore"], `${size}: .gitignore, no git init`);
		await ed.shot(join(SHOTS, `stage-${size}.png`), { frame: 359 });

		// publish (web: a zip) and play it
		const download = ed.page.waitForEvent("download", { timeout: 180_000 });
		await ed.run("publish.run", {});
		const got = await download;
		const dir = mkdtempSync(join(tmpdir(), "banner-"));
		const zip = join(dir, "banner.zip");
		await got.saveAs(zip);
		expect(statSync(zip).size < 150_000, `${size}: zip ${statSync(zip).size} bytes < 150 KB`);
		execFileSync("unzip", ["-q", zip, "-d", join(dir, "page")]);
		const unzipped = join(dir, "page");
		const root = existsSync(join(unzipped, "index.html")) ? unzipped : join(unzipped, readdirSync(unzipped)[0]);
		const html = readFileSync(join(root, "index.html"), "utf8");
		expect(html.includes(`content="width=${w},height=${h}"`) && html.includes("clickTag") && html.includes('id="clickArea"') && html.includes("heresplash-lite"), `${size}: ad.size, clickTag, click area, heresplash-lite`);
		expect(!html.includes("pixi.js") && !html.includes("pixijs"), `${size}: no pixi.js`);
		const server = createServer((req, res) => {
			try {
				let file = join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
				if (statSync(file).isDirectory()) file = join(file, "index.html");
				const type = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png" }[extname(file)] ?? "application/octet-stream";
				res.writeHead(200, { "content-type": type }).end(readFileSync(file));
			} catch {
				res.writeHead(404).end();
			}
		}).listen(0);
		const port = server.address().port;
		// headless Chrome runs a 50 px tall window's frames at ~1 a second: the banner plays at the top-left of a bigger one
		const page = await ed.browser.newPage({ viewport: { width: Math.max(w, 320), height: Math.max(h, 200) } });
		const errors = [];
		page.on("pageerror", (e) => errors.push(String(e)));
		await page.goto(`http://localhost:${port}/?clickTAG=https%3A%2F%2Fexample.com%2Flanding`);
		// the free editor's watermark scrolls forever: the banner alone is compared
		await page.addStyleTag({ content: "#hm05-wm{display:none!important}" });
		await page.waitForTimeout(1000);
		const early = await page.screenshot();
		await page.waitForTimeout(15_500);
		const end = await page.screenshot({ path: join(SHOTS, `played-${size}.png`) });
		await page.waitForTimeout(2000);
		const later = await page.screenshot();
		expect(!early.equals(end), `${size}: it animates`);
		expect(end.equals(later), `${size}: stopped after 15 s (no loop)`);
		expect((await page.evaluate(() => window.clickTag)) === "https://example.com/landing", `${size}: clickTag from the ad server`);
		expect(errors.length === 0, `${size}: no page errors ${errors.join(" ")}`);
		await page.close();
		server.close();
	}
	await ed.screen(join(SHOTS, "editor.png"));
} finally {
	await ed.close();
}
writeFileSync(join(SHOTS, "result.txt"), fail.length ? fail.join("\n") : "all passed");
console.log(fail.length ? `${fail.length} failed` : "all passed");
process.exit(fail.length ? 1 : 0);
