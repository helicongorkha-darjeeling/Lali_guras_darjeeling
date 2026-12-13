# Lali Guras website: design

Date: 2026-12-13. Status: approved in chat ("Go, build it").

## Intent
A website given as a gift to the owner of Lali Guras, a small restaurant on
N.C. Goenka Road, Chauk Bazaar, Darjeeling that stays open late. It should
bring in customers and give him a lift. The audience is the public: locals and
tourists looking for food at night.

## Goals
- A 3D first impression: Darjeeling's hills at night, with Lali Guras glowing
  on the ridge, mist, prayer flags and rhododendron petals falling.
- Visitors can see right away that it's open late, then check the menu and photos,
  and call, WhatsApp (+91 74780 28706) or get Google Maps directions.
- A **public** "new look" section with renovation ideas, shown in an
  explorable 3D concept café. (User picked public over a private page.)
- Fast on cheap Android phones on mobile data.

## Non-goals
- No homestay or rooms section (user said restaurant only).
- No online ordering, payments or backend.

## Anti-goals
- Made-up facts: no invented founding year, prices, awards or reviews. The menu
  and prices come only from photos of his menu card. Copy can be warm and evocative,
  but it must not claim anything we can't back up.
- A page that stutters or drains the battery on budget phones.
- Copying Google reviews or ratings onto the site.

## Constraints
- GitHub: `helicongorkha-darjeeling/lali-guras` (the user creates it; this
  session can push but can't create repos).
- Hosting: Vercel or GitHub Pages. The Vercel account connected to Claude is
  linked to a different GitHub user, so it may not see the repo. If it can't,
  deploy by direct upload and load the heavy libraries from jsDelivr.
- Static site, no build step, so anyone can edit it.

## Approaches
1. **Three.js scene built in code, plus HTML sections (chosen).** Has the
   biggest wow factor, needs no image assets, and stays light, since the geometry
   is generated on the phone. Cost: about 160 KB of library over the wire.
2. CSS 2.5D parallax from photos. Lighter, but it can't start before the photos
   arrive and it isn't really 3D.
3. A pre-rendered video hero. A heavy download, not interactive, and hard to change.

## Design
- **Hero (WebGL):** layered mountain silhouettes (a snowy Kanchenjunga range
  far off, dark forested hills with twinkling town lights nearer), a moon with a halo,
  stars, drifting mist bands, and a two-storey hill-station building with a red
  tin roof, glowing windows, string lights and a "LALI GURAS" sign. Around it:
  rhododendron trees in bloom, prayer flags and falling petals. The camera
  drifts, follows the pointer, and moves in as you scroll. Rendering pauses
  off-screen and when the tab is hidden, respects reduced motion, and falls back to a
  static gradient and SVG if WebGL fails.
- **Sections:** an "open late" band, menu (built from content data; shows
  "menu coming soon" until photos arrive), photo gallery (hidden until
  there are photos), the name's story (lali guras = the rhododendron),
  "A new look is brewing" (the 3D concept room plus idea cards; tap a card and the
  camera flies to it), and "Find us" (address, Call / WhatsApp / Maps, lazy map).
- **Content:** one editable file, `js/content.js`, holds the name, phone,
  hours, menu, gallery and ideas.
- **SEO:** title and description, Open Graph image, Restaurant JSON-LD and a favicon.
- **Look:** midnight indigo, rhododendron red and lantern amber. Fraunces for
  display, Manrope for body text, and a Devanagari face for लालीगुराँस.

## Left to the builder
Exact copy, the scene composition and colours, animation timings, and the
layout of the idea cards. These are covered by the anti-goals above.
