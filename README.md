# Manvirro's Indian Grill — website

A static, single-page redesign of manvirros-indiangrill.ca. It needs no build step: plain HTML, CSS and ES modules.

## Run locally

ES modules don't load over `file://`, so serve the folder:

```bash
python -m http.server 5173
```

Then open http://localhost:5173.

## Deploy

Upload the folder to any static host (the current host, Netlify, Cloudflare Pages or GitHub Pages).

## What's inside

| Section | Tech |
|---|---|
| Hero | Real-time 3D (Three.js): a copper karahi of butter chicken with a rippling sauce surface and steam, plus floating chillies, star anise, cardamom, cinnamon, peppercorns and bay leaves. It reacts to the mouse and scroll, with bloom post-processing. |
| **The Flip** | A scroll-scrubbed 3D "slow-motion video". The karahi gets tossed over a gas flame, then naan, tikka, paneer, spices and sauce droplets hang in bullet time while the camera orbits them. A REC/timecode HUD sits on top. |
| Signatures | Pinned horizontal scroll with 3D tilt cards |
| The Tandoor | A 3D clay oven with glowing coals, skewers, ember and smoke particles, and orbiting naan. The camera cranes as you scroll. |
| Menu | All 224 items with category tabs, live search with highlighting, and a vegetarian filter |
| Qualities | CSS 3D flip cards |
| Gallery | Masonry grid with a lightbox (keyboard arrows work) |
| Visit | A live **Open now / Closed** status in Nanaimo time, hours, a map, and click-to-call |

All 3D models are built in code (`js/models.js`), so there are no model files to download or break. Rendering pauses when a scene is off-screen. Phones get lighter scenes with no bloom. Browsers without WebGL fall back to photos, and `prefers-reduced-motion` is respected.

**Online ordering and table booking** use the same GloriaFood restaurant IDs as the current site, so orders keep flowing to the same account.

## Using real flip footage

Film a real pan toss (slow-mo on a phone works well), then encode it with a keyframe on every frame so scrubbing is smooth:

```bash
ffmpeg -i toss.mov -vf scale=1920:-2 -c:v libx264 -g 1 -crf 23 -an -movflags +faststart assets/flip.mp4
```

Then set `data-video="assets/flip.mp4"` on `<section id="flip">` in `index.html`. Scroll now scrubs the video in place of the 3D scene.

## 3D produce

The floating onion, ginger, lime, lemon and pomegranate are photoscanned models from [Poly Haven](https://polyhaven.com/models/food). They're CC0 (public domain), so there's nothing to credit or license. `js/produce.js` currently loads them from Poly Haven's CDN. Before launch, download the 1k glTF versions into `/assets/models` and point `BASE` in that file at them, so the site doesn't depend on someone else's bandwidth.

## Photos

The photos are free stock from [Unsplash](https://unsplash.com/license): free for commercial use, attribution not required, and hotlinking from `images.unsplash.com` is officially supported. Photographers include Raman, Nathan Dumlao, Ajeet Panesar, Abhijit Biswas, kabir cheema, Muha Ajjan, Shreyak Singh, Jeffrey van Rossum, Anju Ravindranath, Marion Botella, Ratul Ghosh, Perspective Studio, Andy Hay, Harsh Pandey, Zoshua Colah, Jaspinder Singh, Hrushi Chavhan, Kalyani Akella, amirali mirhashemian, Z Grills Australia and Kanika Kishore.

The restaurant's own photos will always sell better than stock. To use them, swap the URLs in `index.html` and the `photos` list in `js/main.js`.

## Menu clean-up: please confirm with the owner

These problems on the old menu page were fixed or removed:

- **Duplicate items with conflicting prices.** The first price was kept:
  - Chicken Pakora: $12.99 / $14.99
  - Spicy Wings: $13.99 / $11.99
  - Vegetable Pakora: $12.99 / $10.99
  - Tandoori Butter Chicken: $21.99 / $18.99
- **Kashmiri Lamb** was listed twice (same price). One copy was removed.
- **"Mango Beef Curry $16.99"** was filed under Lamb, with a jalfrezi description. It was removed; Beef keeps Mango Beef Curry at $19.99.
- **"Lamb Coconut $20.99"** was filed under Combos. It was removed as a combo (it's still in Lamb & Goat).
- **"Masala Fries $7.99"** was filed under Drinks. It was removed; Kids & Sides keeps it at $6.99.
- **Wrong descriptions copied from other dishes.** Vegetable Pakora had the wings text, and Chilli Naan had the beef samosa text. Both were rewritten.
- **A "Breads" row with no name or price.** It was removed.
- **"Lassi $7.99"** is shown as "Mango Lassi". Check which flavours are offered.
- **Typos fixed:** basmatic → basmati, Conttage → Cottage, "Indian look" → "Indian wok", Dal Turka → Dal Tadka, Jerra → Jeera, Kofka → Kofta, Shahee → Shahi, Keema Masal → Keema Masala, and others.
- **Descriptions for items that had none** (Manvirro's Noodles, Butter Sauce and the kids' dishes) are placeholders and need the owner's wording.
- Veg / hot / house-favourite tags are editorial guesses. Adjust them in `js/menu-data.js`.

The old site also had an empty testimonials slider. It was left out rather than filled with made-up reviews. Real Google or TripAdvisor quotes can go in once the owner provides them.
