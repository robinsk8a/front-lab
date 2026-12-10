# Electric Sparrow

Fictional neighborhood bakery near a college, made up for practice. Not a real business.

- **Brief:** seed `5q6j5l05`, 90 min, goal: register for an event (`brief/`)
- **Business goal (from the client):** win new customers among nearby students, with a clear **Get directions** call to action
- **Stack:** plain HTML, CSS and a little JS (no build step)
- **Twist:** everything centered. Rhythm comes from spacing and scale, not alignment.
- **Voice:** funny, conversational. "Hey, welcome to Electric Sparrow, the neighborhood bakery next door."

## Structure

```
electric-sparrow/
├── index.html
├── css/styles.css
├── js/script.js
├── assets/img/          # drop real photography here (see below)
└── brief/               # the roulette JSON + wireframe SVG
```

## Page sections
1. Hero (bleed) with the event and the two main calls to action
2. **Card game:** match 6 bread pairs in 12 moves or fewer to win a first-time discount (code `FIRSTBITE15`, invented). Fully keyboard-playable, announces flips via a live region.
3. Stats: the only section with **light cards**, plus a value-proposition tagline under the title
4. Timeline: times sit in pill badges so they stand out without bigger type
5. Find us, story, pricing table, FAQ, fat footer

The patterned bands use outlined side-view bakes (loaf, cookie, croissant, muffin, baguette, cinnamon roll).
The discount is checked in the browser only; a real campaign needs server-side limits.

## Calls to action
- **Register:** "Save my seat" (hero) and "Register now" (pricing) open a native `<dialog>` form.
- **Directions:** nav, hero, "Find us", footer and the registration confirmation all open a maps route.
  Edit `DESTINATION` at the top of `js/script.js` to the real address.

## Break operators
- **repeat:** two content blocks back to back (sidebar, then manuscript)
- **reorder:** the stat cards lead with the label and end on the big number

## To do before real use
- The imagery slot is "photography": the hero image is a placeholder (neon sign illustration). Replace it with a real photo in `assets/img/`.
- Event date, prices and the college name are invented.

## Run

```bash
python3 -m http.server 5178
```
