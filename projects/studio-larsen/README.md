# Studio Larsen

Fictional independent bookshop (Copenhagen), made up for practice. Not a real business.

- **Brief:** seed `0h3e132l` (`brief/frontend-roulette-0h3e132l.json`), 3 h, goal: showcase work
- **Layout reference:** `brief/frontend-roulette-0h3e132l.svg`
- **Stack:** plain HTML, CSS and a little JS (no build step)
- **Twist:** keyboard-first (skip links, strong `:focus-visible`, DOM order = tab order)
- **Concept:** the idealist friend who still has faith in the world. Caring, plain-spoken, quietly hopeful.
- **Audience:** tourists on mobile, in a hurry, so it's mobile-first with open/closed status, tap-to-call and a "tell us how long you've got" CTA.

## Break operators used
- **drop-hero:** the page opens straight into the bento grid (the H1 lives there)
- **repeat:** two alternating-feature sections back to back (zigzag, then sticky)
- **invert-density:** every section is dense except the pull-quote, which is deliberately airy

## Run

```bash
python3 -m http.server 5177
```

## Test with Tab only
1. First Tab stop shows the skip links.
2. Tab through nav → bento links → gallery buttons (Enter/Space swaps the featured shelf) → project links → form.
3. Focus ring is a 3px primary outline (white on dark cards) and is never hidden behind a sticky bar, since there isn't one.
