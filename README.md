# Lali Guras

Part of Lali_guras_darjeeling: helping small medium Business in Darjeeling with AI.

The website for Lali Guras, a restaurant on N.C. Goenka Road in Chauk Bazaar, Darjeeling that stays open late.

It's a static site with no build step. Vercel serves the files as they are.

## Changing what the site says

Open **`js/content.js`**. Everything an owner would want to change is in that file:

- `phone`, `whatsapp`: the number for the Call and WhatsApp buttons
- `facts`: the three short lines under "Come in from the cold" (from his Google listing)
- `menuNote`: the line above the menu
- `menu`: the dishes from the board at the door. Add a price to any item, e.g. `{ name: 'Chicken rice', price: '₹120', veg: false }`
- `roomsIntro`, `rooms`: the homestay. Each room is built in 3D in `js/realroom.js` (by its id); phones without 3D see a drawing, or a `photo` if you add one
- `googleMapsKey`: paste a Google Maps API key (Places API + Maps JavaScript API, restricted to this site) to show his Google Maps photos, each credited to its photographer
- `gallery`: put photos in `img/photos/` and list them here (e.g. `{ src: '/img/photos/front.webp', alt: 'Lali Guras at night' }`)
- `ideas`: the "new look" cards. Keep the six ids, because each one matches a spot in the 3D room.

Save the file and push it. Vercel redeploys on its own once the repo is linked to it.

## What's where

| File | Job |
| --- | --- |
| `index.html` | page markup, SEO tags, restaurant info for Google |
| `css/style.css` | all styling |
| `js/app.js` | fills in the content and starts the 3D scenes when they're needed |
| `js/hero.js` | the night scene at the top, with the hills, the restaurant and the fly-in on scroll |
| `js/room.js` | the 3D "new look" café room |
| `js/lib/kit.js` | shared 3D pieces: lanterns, prayer flags, rhododendron trees, petals |
| `js/three.js` | the one line that loads Three.js |
| `vendor/three.module.min.js` | Three.js r187, trimmed to just the parts the site uses |

If you use a new Three.js class, rebuild the trimmed file, or switch `js/three.js` to the CDN line written in it.

## Checking it

```bash
pip install pytest playwright pillow && python3 -m playwright install chromium
python3 -m pytest tests/smoke.py -q
```
