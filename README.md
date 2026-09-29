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
| Hero | A reel of **real footage** (tandoori skewers being basted over charcoal, a cream pour into saag paneer, a wok over roaring flame) that crossfades between clips. **Photoscanned** onion, ginger, lime, lemon and pomegranate float over it in real-time 3D and react to the mouse and scroll. |
| **The Flip** | **Real slow-motion footage** of a wok over high flame, scrubbed frame by frame by scroll, with a REC/timecode HUD. Scanned produce is tossed up through the frame in 3D. |
| Signatures | Pinned horizontal scroll with 3D tilt cards. Three of the cards play real footage on hover. |
| The Tandoor | Real footage of bread baked in a tandoor, framed as a tilted 3D card that swings flat to full screen as you scroll |
| Menu | All 224 items with category tabs, live search with highlighting, and a vegetarian filter |
| Qualities | CSS 3D flip cards |
| Gallery | Masonry grid with a lightbox (keyboard arrows work) |
| Visit | A live **Open now / Closed** status in Nanaimo time, hours, a map, and click-to-call |

Videos play only while they're on screen. The 3D layers pause when off-screen, and phones get fewer objects. Browsers without WebGL simply show the footage with no 3D layer, and `prefers-reduced-motion` stops the reel from cycling.

**Online ordering and table booking** use the same GloriaFood restaurant IDs as the current site, so orders keep flowing to the same account.

## Using the restaurant's own flip footage

Film a real pan toss (slow-mo on a phone works well), then encode it with a keyframe on every frame so scrubbing is smooth:

```bash
ffmpeg -i toss.mov -vf scale=1920:-2 -c:v libx264 -g 1 -crf 23 -an -movflags +faststart assets/flip.mp4
```

Then set `data-video="assets/flip.mp4"` on `<section id="flip">` in `index.html` to replace the stock clip.

## 3D produce

The floating onion, ginger, lime, lemon and pomegranate are photoscanned models from [Poly Haven](https://polyhaven.com/models/food). They're CC0 (public domain), so there's nothing to credit or license. `js/produce.js` currently loads them from Poly Haven's CDN. Before launch, download the 1k glTF versions into `/assets/models` and point `BASE` in that file at them, so the site doesn't depend on someone else's bandwidth.

## Video

The clips are free stock footage from [Pexels](https://www.pexels.com/license/), which allows commercial use with no attribution required. Pexels video IDs used: 9574814, 34798481, 4926209 (hero); 2894888 (The Flip); 38483155 (tandoor); 11895617, 29711427, 9574814 (card hovers). They are hotlinked from `videos.pexels.com`. Before launch, download the 720p files into `/assets/video` and self-host them, and ideally replace them with footage from the restaurant's own kitchen.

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
