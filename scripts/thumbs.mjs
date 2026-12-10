// Screenshots each project's first screen into projects/<slug>/thumb.webp.
// Uses headless Chrome (macOS path by default, override with CHROME=...) and cwebp if installed.
//   npm run thumbs              -> only projects without a thumb
//   npm run thumbs -- --all     -> redo every thumb
//   npm run thumbs -- my-slug   -> just that project
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, renameSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const projectsDir = join(root, "projects");
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const [width, height] = [1440, 900];

const args = process.argv.slice(2);
const all = args.includes("--all");
const only = args.filter((a) => !a.startsWith("--"));

const hasCwebp = (() => {
  try { execFileSync("cwebp", ["-version"], { stdio: "ignore" }); return true; } catch { return false; }
})();

const slugs = readdirSync(projectsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(projectsDir, d.name, "index.html")))
  .map((d) => d.name)
  .filter((s) => (only.length ? only.includes(s) : true))
  .filter((s) => all || only.length || !existsSync(join(projectsDir, s, "thumb.webp")));

if (!slugs.length) console.log("All projects already have thumbs. Use --all to redo them.");

for (const slug of slugs) {
  const dir = join(projectsDir, slug);
  const profile = mkdtempSync(join(tmpdir(), "front-lab-chrome-"));
  const png = join(profile, "shot.png");
  execFileSync(chrome, [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-prefers-reduced-motion",
    `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`,
    "--virtual-time-budget=4000",
    `--screenshot=${png}`,
    pathToFileURL(join(dir, "index.html")).href,
  ], { stdio: "ignore" });

  if (hasCwebp) {
    execFileSync("cwebp", ["-quiet", "-q", "80", "-resize", "960", "0", png, "-o", join(dir, "thumb.webp")]);
  } else {
    renameSync(png, join(dir, "thumb.png"));
  }
  rmSync(profile, { recursive: true, force: true });
  console.log(`thumb: ${slug}`);
}
