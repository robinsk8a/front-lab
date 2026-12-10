# Front Lab

A catalog of small websites built from frontend-roulette briefs. The root page lists every build. Each build gets a page at `/builds/<slug>/` (the site in a preview frame, the brief and author notes), and the raw site itself lives at `/projects/<slug>/`.

Plain HTML, CSS and JS. The only build step is a zero-dependency Node script that copies files and writes the catalog.

## Layout

```
site/                 catalog shell, styled with robinsk8a.com tokens: index.html (with <!-- CATALOG --> marker), catalog.css, 404.html, _headers, favicon
projects/<slug>/      one folder per build, served as-is at /projects/<slug>/
  index.html          required
  project.json        catalog metadata (optional but recommended)
  thumb.webp          card thumbnail, made by `npm run thumbs`
  notes.md            author notes (optional): your direction, decisions and the prompts you gave
  brief/              frontend-roulette-<seed>.json (+ .svg layout), optional
scripts/build.mjs     builds dist/ (catalog + /builds/<slug>/ pages)
scripts/markdown.mjs  tiny Markdown renderer for notes.md
scripts/thumbs.mjs    thumbnail screenshots
dist/                 output, gitignored; this is what Cloudflare Pages serves
```

## Commands

```bash
npm run build     # writes dist/
npm run thumbs    # screenshots new projects into thumb.webp (headless Chrome + cwebp); --all to redo, or pass a slug
npm run preview   # build + serve dist/ on http://localhost:5180
```

## Adding a build

1. Create `projects/<slug>/` (lowercase, dashes, no spaces) and build the site there. Use relative paths (`styles.css`, not `/styles.css`).
2. Save the roulette brief JSON (and SVG) in `projects/<slug>/brief/`.
3. Add `projects/<slug>/project.json`:

   ```json
   {
     "date": "2026-12-10",
     "summary": "One or two sentences for the card.",
     "tags": ["food", "centered"]
   }
   ```

   Title, seed, niche, goal, twist, palette and its harmony (tetradic, analogous…) are read from the brief. Anything you put in `project.json` overrides the brief. Without a brief, set them by hand, including `harmony`, `theme` and `palette` (see `projects/workshop-club/project.json`). Add `"draft": true` to hide a build from the catalog.
4. Optional: write `projects/<slug>/notes.md` with what you added beyond the brief. Plain Markdown (headings, lists, quotes, bold, links); it shows on the build page and the card gets a "+ author notes" mark.
5. `npm run thumbs` to make its card thumbnail.
6. `npm run preview`, check it, commit and push. Cloudflare Pages deploys `main`.

## Cloudflare Pages

- Build command: `npm run build`
- Build output directory: `dist`
- Production branch: `main`
- Custom domain: set under the Pages project → Custom domains.
