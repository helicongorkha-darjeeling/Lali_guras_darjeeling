# Lali Guras Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a public, mobile-first 3D website for Lali Guras (Darjeeling), with a WebGL night-scene hero, content sections and an explorable 3D "new look" café room.

**Architecture:** A static site with no build step. `index.html` holds the markup. `js/content.js` is the only file an owner needs to edit. `js/app.js` renders the content and lazy-loads two WebGL modules (`js/hero.js`, `js/room.js`) that share helpers in `js/lib/kit.js`. Three.js is imported through one re-export file, `js/three.js`, so it can point at a vendored file or a CDN by changing one line.

**Tech Stack:** HTML/CSS/ES modules, Three.js r187 (one ESM file minified with esbuild), self-hosted Fontsource woff2 files, Playwright (Python) for smoke tests, Vercel static hosting.

**Spec:** `docs/superpowers/specs/2026-12-13-lali-guras-site-design.md`

## Global Constraints
- Phone: display `+91 74780 28706`, links `tel:+917478028706` and `https://wa.me/917478028706`.
- Address: `N.C. Goenka Road, Chauk Bazaar, Darjeeling, West Bengal 734101`.
- Maps: `https://www.google.com/maps/search/?api=1&query=Lali+Guras+Darjeeling&query_place_id=ChIJP0nNmPUv5DkRRXEYFforGbI`.
- No invented facts: no founding year, prices, awards, reviews or ratings. Menu data stays empty until the menu-card photos arrive.
- No rooms or homestay content.
- Renderer pixel ratio ≤ 1.75. Rendering stops when off-screen or the tab is hidden. `prefers-reduced-motion` renders a single still frame.
- Must work at 320 px wide with no horizontal scroll.

## Review Focus
1. Phone without WebGL, or Three.js fails to load: the content and buttons must still work, with a static hero fallback (`html.no-webgl`).
2. No photos or menu yet: the gallery stays hidden and the menu shows a "coming soon" card with a Call button. No empty or broken boxes.
3. Narrow 320 px phones: no horizontal overflow, and CTA buttons are at least 44 px tall.
4. Reduced-motion users: no animation loop runs (`__hero.loopRunning === false`).
5. Long menu names or many items: rows wrap without pushing the price off-screen.

---

### Task 1: Page shell, content and sections
**Files:** Create `index.html`, `css/style.css`, `js/content.js`, `js/app.js`, `img/favicon.svg`, `vercel.json`, `tests/smoke.py`
**Interfaces — Produces:** `SITE` in `content.js` = `{name, nameNe, tagline, phone, phoneDisplay, whatsapp, address, mapsUrl, mapsEmbed, hours:{label, note}, menu:[{category, items:[{name, price, veg}]}], gallery:[{src, alt}], ideas:[{id, title, text}]}`. In `app.js`: `boot()` fills `[data-bind]` nodes, renders the menu, gallery and ideas, and lazy-imports the scenes.
- [ ] Write `tests/smoke.py::test_links_and_empty_states`: the tel, wa.me and maps hrefs equal the Global Constraints; `#gallery` is hidden; `.menu-empty` is visible; there are 6 `.idea-card` elements; there are no console errors.
- [ ] Run it: it fails because the server serves no page.
- [ ] Build the shell, styles, content and app until it passes.
- [ ] Add `test_narrow_phone`: at a 320×640 viewport, `scrollWidth <= 320` and every `.btn` is at least 44 px tall. Make it pass.
- [ ] Commit.

### Task 2: Hero night scene
**Files:** Create `js/three.js`, `js/lib/kit.js`, `js/hero.js`, `vendor/three.module.min.js`
**Interfaces — Produces:** `initHero(canvas, {reducedMotion}) → {start(), stop(), renderAt(t), setScroll(p), loopRunning}`, mirrored on `window.__hero`. `kit.js` exports `glowTexture, makeGlow, textTexture, makeLantern, makeStringLights, makePrayerFlags, makeRhodoTree, makePetals, makeRidge, rng`.
- [ ] Write `test_hero_renders`: after `__hero.renderAt(4)`, the canvas screenshot has a pixel standard deviation above 12 and contains warm pixels (R > 200, G > 120, B < 120) from the windows.
- [ ] Write `test_no_webgl_fallback`: with WebGL blocked, `html` gets `no-webgl`, `.hero-fallback` is visible and there are no page errors. Write `test_reduced_motion`: `__hero.loopRunning === false`.
- [ ] Build the scene: layered ridges with snow, moon, stars, mist, the building with sign, flags, trees and petals; plus the camera drift, pointer, scroll and visibility pauses. Make the tests pass.
- [ ] Commit.

### Task 3: 3D "new look" room
**Files:** Create `js/room.js`
**Interfaces — Consumes:** `SITE.ideas` ids `lanterns, mural, counter, cozy, board, sign` and the `kit.js` helpers. **Produces:** `initRoom(canvas, ideas, {reducedMotion}) → {focus(i), start(), stop(), renderAt(t), focusIndex}`, mirrored on `window.__room`.
- [ ] Write `test_room_focus`: clicking the 3rd `.idea-card` makes `__room.focusIndex === 2` and gives the card `aria-pressed="true"`. The room canvas screenshot has a std dev above 12.
- [ ] Build the diorama: floor, walls, mural texture, window with valley, counter and stools, lanterns, a cozy bench, chalkboard and neon sign. Add camera presets per idea, drag-to-orbit, and render on demand. Make it pass.
- [ ] Commit.

### Task 4: Ship
- [ ] Generate `img/og.jpg` from a hero still (1200×630) and add JSON-LD and OG meta. Run the full `tests/smoke.py`: everything passes.
- [ ] Push to `helicongorkha-darjeeling/lali-guras` and link a Vercel project (`create_git_project`), falling back to direct upload with `js/three.js` pointed at jsDelivr. Fetch the live URL, which should return 200 with the title "Lali Guras".
