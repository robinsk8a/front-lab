// Builds dist/: copies the site shell and every project, writes the catalog
// and one detail page per build at /builds/<slug>/.
// Zero dependencies. Run with `npm run build` (Node 20+).
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { markdown } from "./markdown.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const projectsDir = join(root, "projects");
const siteDir = join(root, "site");
const dist = join(root, "dist");

const skip = (src) => !/(^|\/)\.DS_Store$/.test(src);

const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const fmtDate = (d) =>
  new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

async function readJson(file) {
  return JSON.parse(await readFile(file, "utf8"));
}

// Pull what we can from a frontend-roulette brief, if the project has one.
async function readBrief(dir) {
  const briefDir = join(dir, "brief");
  if (!existsSync(briefDir)) return { fields: {}, raw: null };
  const files = await readdir(briefDir);
  const json = files.find((f) => /^frontend-roulette-.*\.json$/.test(f));
  const svg = files.find((f) => /^frontend-roulette-.*\.svg$/.test(f));
  if (!json) return { fields: { layoutSvg: svg && `brief/${svg}` }, raw: null };
  const b = await readJson(join(briefDir, json));
  const role = (name) => b.palette?.roles?.find((r) => r.role === name)?.hex;
  return {
    raw: b,
    fields: {
      title: b.client?.name,
      seed: b.seed,
      niche: b.client?.niche,
      goal: b.goal?.label,
      twist: b.twist?.label,
      accent: role("primary"),
      background: role("background"),
      harmony: b.palette?.harmony,
      theme: b.palette?.theme,
      palette: (b.palette?.roles ?? []).map((r) => r.hex),
      briefJson: `brief/${json}`,
      layoutSvg: svg && `brief/${svg}`,
    },
  };
}

async function loadProjects() {
  const slugs = (await readdir(projectsDir, { withFileTypes: true }))
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  const projects = [];
  for (const slug of slugs) {
    const dir = join(projectsDir, slug);
    if (!existsSync(join(dir, "index.html"))) {
      console.warn(`skip ${slug}: no index.html`);
      continue;
    }
    const meta = existsSync(join(dir, "project.json")) ? await readJson(join(dir, "project.json")) : {};
    if (meta.draft) continue;
    const { fields, raw } = await readBrief(dir);
    const thumb = ["thumb.webp", "thumb.png", "thumb.jpg"].find((f) => existsSync(join(dir, f)));
    const notesFile = join(dir, "notes.md");
    const notes = existsSync(notesFile) ? await readFile(notesFile, "utf8") : null;
    // project.json wins over the brief, so you can always override.
    projects.push({
      slug,
      title: slug,
      thumb,
      ...fields,
      ...meta,
      site: `/projects/${slug}/`,
      url: `/builds/${slug}/`,
      hasNotes: Boolean(notes),
      // Kept out of projects.json (see below).
      _brief: raw,
      _notes: notes,
    });
  }
  return projects.sort((a, b) => String(b.date ?? "").localeCompare(String(a.date ?? "")));
}

const paletteBar = (p, cls) => {
  const palette = (p.palette ?? [p.background, p.accent]).filter(Boolean);
  const profile = [p.harmony, p.theme].filter(Boolean).map(esc).join(" · ");
  const bar = palette.map((c) => `<span style="background:${esc(c)}"></span>`).join("");
  return `<div class="${cls} palette" role="img" aria-label="Palette: ${profile || "colours"}, ${palette.length} colours">
            <div class="palette__bar" aria-hidden="true">${bar}</div>
            ${profile ? `<span class="palette__profile" aria-hidden="true">${profile}</span>` : ""}
          </div>`;
};

function card(p) {
  const facts = [
    ["Goal", p.goal],
    ["Twist", p.twist],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`)
    .join("");
  const tags = (p.tags ?? []).map((t) => `<li>${esc(t)}</li>`).join("");
  const date = p.date ? `<time datetime="${esc(p.date)}">${fmtDate(p.date)}</time>` : "";
  const thumb = p.thumb
    ? `<img src="${esc(p.site + p.thumb)}" alt="" width="960" height="600" loading="lazy" decoding="async">`
    : "";

  return `
      <li class="cell">
        <article class="card" style="--card-bg:${esc(p.background ?? "var(--surface)")}">
          <div class="card__thumb">${thumb}</div>
          ${paletteBar(p, "card__palette")}
          <h2 class="card__title"><a href="${esc(p.url)}">${esc(p.title)}</a></h2>
          ${p.niche ? `<p class="card__niche">${esc(p.niche)}</p>` : ""}
          ${p.summary ? `<p class="card__summary">${esc(p.summary)}</p>` : ""}
          ${facts ? `<dl class="card__facts">${facts}</dl>` : ""}
          ${tags ? `<ul class="card__tags">${tags}</ul>` : ""}
          <p class="card__foot">${date}${p.hasNotes ? `<span class="card__notes">+ author notes</span>` : ""}${p.seed ? `<span>seed <code>${esc(p.seed)}</code></span>` : ""}</p>
        </article>
      </li>`;
}

// ---------- detail page ----------

const head = (title, description) => `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="color-scheme" content="dark light">
  <meta name="theme-color" content="#0a1f26" media="(prefers-color-scheme: dark)">
  <meta name="theme-color" content="#f7f4ee" media="(prefers-color-scheme: light)">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Mukta:wght@600;700;800&family=Figtree:wght@400..700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/catalog.css">
  <script>
    (function () {
      try {
        var saved = localStorage.getItem('r8-theme');
        var light = saved ? saved === 'light' : window.matchMedia('(prefers-color-scheme: light)').matches;
        document.documentElement.setAttribute('data-theme', light ? 'light' : 'dark');
      } catch (e) {}
    })();
  </script>
</head>`;

const ext = `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3H3v10h10v-3M9 3h4v4M13 3 7 9"/></svg>`;
const arrowLeft = `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3m4-4L3 8l4 4"/></svg>`;
const arrowRight = `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>`;

const row = (k, v) => (v ? `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>` : "");
const list = (arr) => (arr?.length ? arr.map(esc).join(", ") : "");

function briefPanel(p) {
  const b = p._brief;
  const docs = [
    p.layoutSvg && `<a class="btn btn--ghost" href="${esc(p.site + p.layoutSvg)}" target="_blank" rel="noopener">Layout wireframe (SVG) ${ext}</a>`,
    p.briefJson && `<a class="btn btn--ghost" href="${esc(p.site + p.briefJson)}" target="_blank" rel="noopener">Raw brief (JSON) ${ext}</a>`,
  ].filter(Boolean).join("");

  if (!b) {
    return `
        <h2 class="panel__title">The brief</h2>
        <p class="panel__lead">No roulette brief file was saved for this build. Here is what it set:</p>
        <dl class="facts">
          ${row("Seed", p.seed && `<code>${esc(p.seed)}</code>`)}
          ${row("Goal", esc(p.goal ?? ""))}
          ${row("Twist", esc(p.twist ?? ""))}
          ${row("Palette", esc([p.harmony, p.theme].filter(Boolean).join(", ")))}
        </dl>
        ${docs ? `<div class="docs">${docs}</div>` : ""}`;
  }

  const L = b.layout ?? {};
  const sections = (L.sections ?? [])
    .map((s) => `<li>${esc(s.name)}${s.variant ? ` <span>${esc(s.variant)}</span>` : ""}</li>`)
    .join("");
  const swatches = (b.palette?.roles ?? [])
    .map((r) => `<li><span class="swatch" style="background:${esc(r.hex)}"></span><span>${esc(r.role)}</span><code>${esc(r.hex)}</code></li>`)
    .join("");
  const shape = b.shape ? Object.entries(b.shape).map(([k, v]) => `${esc(k)}: ${esc(v)}`).join(" · ") : "";

  return `
        <h2 class="panel__title">The brief</h2>
        <p class="panel__lead">Generated by frontend-roulette, seed <code>${esc(b.seed)}</code>. These were the constraints.</p>
        ${p.layoutSvg ? `<a class="wireframe" href="${esc(p.site + p.layoutSvg)}" target="_blank" rel="noopener"><img src="${esc(p.site + p.layoutSvg)}" alt="Layout wireframe from the brief: ${esc(L.gridLabel ?? "")}" loading="lazy"></a>` : ""}
        <h3 class="panel__sub">Client</h3>
        <dl class="facts">
          ${row("Name", esc(b.client?.name ?? ""))}
          ${row("Niche", esc(b.client?.niche ?? ""))}
          ${row("Sector", esc(b.client?.sector?.label ?? ""))}
          ${row("Scale", esc(b.client?.scale ?? ""))}
          ${row("Audience", esc(b.client?.audience ?? ""))}
        </dl>
        <h3 class="panel__sub">Direction</h3>
        <dl class="facts">
          ${row("Goal", esc(b.goal?.label ?? ""))}
          ${row("Twist", esc(b.twist?.label ?? "") + (b.twist?.tip ? `<small>${esc(b.twist.tip)}</small>` : ""))}
          ${row("Archetype", b.personality?.archetype ? `${esc(b.personality.archetype.label)} <small>${esc(b.personality.archetype.drive ?? "")}</small>` : "")}
          ${row("Tone", list(b.personality?.toneWords))}
          ${row("Voice", b.voice?.sampleLine ? `“${esc(b.voice.sampleLine)}”` : "")}
        </dl>
        <h3 class="panel__sub">Layout</h3>
        <dl class="facts">
          ${row("Type", esc(L.archetype?.label ?? ""))}
          ${row("Grid", esc(L.gridLabel ?? ""))}
          ${row("Density", esc(L.density ?? ""))}
          ${row("Breaks", list(L.breakOperators))}
          ${row("Shape", shape)}
          ${row("Type", b.type ? `${esc(b.type.headingFamily)} / ${esc(b.type.bodyFamily)} <small>${esc(b.type.strategy ?? "")}</small>` : "")}
        </dl>
        ${sections ? `<ol class="sections">${sections}</ol>` : ""}
        <h3 class="panel__sub">Palette <span>${esc([b.palette?.harmony, b.palette?.theme, b.palette?.chroma].filter(Boolean).join(" · "))}</span></h3>
        <ul class="swatches">${swatches}</ul>
        ${docs ? `<div class="docs">${docs}</div>` : ""}`;
}

function detailPage(p, newer, older) {
  const date = p.date ? `<time datetime="${esc(p.date)}">${fmtDate(p.date)}</time>` : "";
  const neighbour = (q, dir) =>
    q
      ? `<a class="pager__link pager__link--${dir}" href="${esc(q.url)}">${dir === "prev" ? arrowLeft : ""}<span><small>${dir === "prev" ? "Newer" : "Older"}</small>${esc(q.title)}</span>${dir === "next" ? arrowRight : ""}</a>`
      : `<span></span>`;

  return `${head(`${p.title} · Front Lab`, p.summary ?? `${p.title}, a frontend-roulette build.`)}
<body>
  <a class="skip" href="#viewer">Skip to the live site</a>

  <nav class="top" aria-label="Site">
    <a class="brand" href="/" aria-label="Front Lab, all builds">
      <svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="var(--logo-bg)"/><text x="32" y="43" text-anchor="middle" font-family="Georgia,serif" font-size="30" font-weight="700" fill="var(--primary)">8a</text></svg>
      <span>Front Lab</span>
    </a>
    <div class="top__end">
      <a class="back" href="/">${arrowLeft}<span>All builds</span></a>
      <button class="theme" type="button" aria-label="Switch to light theme" data-theme-toggle>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 7a5 5 0 0 0 0 10z" class="theme__half"/></svg>
      </button>
    </div>
  </nav>

  <header class="build">
    <div class="build__text">
      <h1 class="build__title">${esc(p.title)}</h1>
      ${p.niche ? `<p class="build__niche">${esc(p.niche)}</p>` : ""}
      ${p.summary ? `<p class="build__summary">${esc(p.summary)}</p>` : ""}
    </div>
    <div class="build__side">
      <div class="build__actions">
        <a class="btn" href="${esc(p.site)}" target="_blank" rel="noopener">Open full site ${ext}</a>
        ${p.hasNotes ? `<a class="btn btn--ghost" href="#notes">Author notes</a>` : ""}
        <a class="btn btn--ghost" href="#brief">The brief</a>
      </div>
      ${paletteBar(p, "build__palette")}
      <p class="build__meta">${date}${p.seed ? `<span>seed <code>${esc(p.seed)}</code></span>` : ""}</p>
    </div>
  </header>

  <section class="viewer" id="viewer" aria-label="Live preview of ${esc(p.title)}">
    <div class="viewer__bar">
      <span class="viewer__dots" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="viewer__url">${esc(p.site)}</span>
      <div class="viewer__sizes" role="group" aria-label="Preview width">
        <button type="button" data-size="100%" aria-pressed="true">Desktop</button>
        <button type="button" data-size="820px" aria-pressed="false">Tablet</button>
        <button type="button" data-size="390px" aria-pressed="false">Mobile</button>
      </div>
      <a class="viewer__open" href="${esc(p.site)}" target="_blank" rel="noopener" aria-label="Open ${esc(p.title)} in a new tab">${ext}</a>
    </div>
    <div class="viewer__stage">
      <iframe src="${esc(p.site)}" title="${esc(p.title)}, live site" loading="lazy"></iframe>
    </div>
  </section>

  <main class="board">
    <div class="detail${p._notes ? "" : " detail--single"}">
      ${p._notes ? `<section class="panel prose" id="notes" aria-labelledby="notes-title">
        <h2 class="panel__title" id="notes-title">Author notes</h2>
        ${markdown(p._notes, 1)}
      </section>` : ""}
      <section class="panel" id="brief">
        ${briefPanel(p)}
      </section>
    </div>
  </main>

  <nav class="pager" aria-label="Other builds">
    ${neighbour(newer, "prev")}
    ${neighbour(older, "next")}
  </nav>

  <footer class="foot">
    <p>All clients are fictional. Built for practice by <a href="https://robinsk8a.com">Robinson Ochoa</a>.</p>
  </footer>

  <script src="/theme.js"></script>
  <script src="/viewer.js"></script>
</body>
</html>
`;
}

async function build() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });

  await cp(siteDir, dist, { recursive: true, filter: skip });
  await cp(projectsDir, join(dist, "projects"), { recursive: true, filter: skip });

  const projects = await loadProjects();

  const indexFile = join(dist, "index.html");
  const html = (await readFile(indexFile, "utf8"))
    .replace("<!-- CATALOG -->", projects.map(card).join(""))
    .replaceAll("<!-- COUNT -->", String(projects.length));
  await writeFile(indexFile, html);

  for (const [i, p] of projects.entries()) {
    const dir = join(dist, "builds", p.slug);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "index.html"), detailPage(p, projects[i - 1], projects[i + 1]));
  }

  const publicData = projects.map(({ _brief, _notes, ...rest }) => rest);
  await writeFile(join(dist, "projects.json"), JSON.stringify(publicData, null, 2));

  console.log(`Built ${projects.length} project(s) into dist/:`);
  for (const p of projects) console.log(`  ${p.url}  ${p.title}${p.hasNotes ? "  (notes)" : ""}`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
