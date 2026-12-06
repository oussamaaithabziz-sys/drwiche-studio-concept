# DRWICHE — Le studio

Independent concept by Oussama for episode 003 of the basic-to-premium website series. An animated storefront shutter opens into an original Three.js clothing studio. Visitors can explore the room, inspect actual Drwiche product variants and use a demo basket.

## Run

Use Node.js and run `npm run dev` in this directory. Open http://localhost:4177. No dependency installation or build is required. `PORT` may select a different port. `npm run check` checks the source syntax.

Vercel is configured for a static deployment with no framework or build step.

The directory is also deployable as a static site. Serve it over HTTP; loading `index.html` directly as a file does not support JSON fetching/modules.

## Catalogue and scope

108 products, 977 variants, 21 collections; public Drwiche snapshot of 2026-12-05. Search, collection filters, price/name sorting, pagination, variant stock checks, original photo galleries and persistent demo basket are implemented. The catalogue is not connected to real-time stock. No payment, order submission, account or backend is included.

The room is actual WebGL geometry. Clothing uses photo-informed enclosed front/back/seam geometry with gentle folds and cast shadows, supported by shoulder or clip hangers and curved hooks fixed to the rail. Hover excites damped sway; dragging a garment slides its hanger slightly along the rail and releasing returns it to its slot. These shapes are approximate display geometry inferred from photographs, not scans or a full cloth solver. Two shoe display cutouts are AI-assisted derivatives; product details retain the original source photographs. No affiliation or endorsement is implied.

Sneakers rest on the original shelves: visible sole bounds are aligned to shelf height, with layered contact shadows. Hover adds a slight brightness response without moving the shoe. These are photo displays, not full 360-degree shoe models. Five original category buttons select the overview, Jackets, Hoodies, Denim and Sneakers. Reduced motion freezes garment effects.

Keyboard users can enter the studio and access the complete catalogue using standard buttons and native dialogs. Reduced motion disables camera transitions. When WebGL is unavailable, the collection remains fully usable. The deterministic `window.__drwicheCapture(0..1)` controls the storefront-to-interior transition for future recording.

## Assets and rights

Three.js MIT license is in `vendor/THREE-LICENSE.txt`. Font licenses are in `assets/fonts/`. Original catalogue photos and product marks remain the property of their owners. This demo does not claim ownership of third-party assets. The episode's private `assets/` directory holds source and derivative ledgers.

No private reference footage, credentials or source website snapshots belong in the public package.
