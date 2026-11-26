# PS5 Refurbished Radar — Reference layout

This project is configured for GitHub + Netlify.

## Structure
- `public/index.html` — dashboard
- `public/assets/madara-reference.png` and `gojo-reference.png` — character crops from the user-provided visual reference, blended into the red/blue sides
- `netlify/functions/check-stock.js` — Sony product page checker
- `netlify.toml` — Netlify configuration

## Update your existing repository
1. Extract this ZIP.
2. Replace the entire `public` folder in your GitHub repository with this project's `public` folder.
3. Replace `netlify/functions/check-stock.js` with the included function.
4. Keep `netlify.toml` at repository root (same settings).
5. Commit the changes. Netlify should redeploy automatically.

## Console photos
The console cards use real product photographs rather than CSS drawings. They are loaded from third-party product image hosts; image availability depends on those hosts allowing hotlinking. If one host blocks display, replace its `src` in `public/index.html` with another product-photo URL.

## Stock checking
The function fetches Sony's public refurbished product pages. It cannot guarantee real-time availability: Sony may cache or block automated requests, and a purchase signal is not a guaranteed checkout. Always confirm on Sony.

The page's own last-check time is shown separately from Sony's page modification time. The latter is displayed only if Sony returns a recognised timestamp.
