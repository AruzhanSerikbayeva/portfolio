# Aruzhan Serikbayeva — Research Portfolio

Research portfolio for the MIT Media Lab, Program in Media Arts and Sciences.
A static website: plain HTML, CSS and JavaScript, no build step.

## Deploy on Vercel

1. vercel.com → Add New → Project → import this repository.
2. Framework preset: **Other**. Build command: none. Output directory: leave empty (the site is in the repository root).
3. Deploy. Every push to `main` redeploys.

## Edit

| File | What it holds |
|---|---|
| `index.html` | All text of the portfolio |
| `js/links.js` | Links in "Materials and links" (edit here to add or change a link) |
| `js/data.js` | Architecture descriptions and the TalentGrow feature inventory with statuses |
| `js/demos.js` | The four interactive demonstrations |
| `css/site.css` | Design; colours and fonts are variables at the top |
| `files/` | PDFs and videos linked from the site |
| `assets/` | Fonts and screenshots from the running TalentGrow system |

## What is real and what is illustrative

- Screenshots show the real interface with synthetic data.
- The game demo uses the same adaptive rule as the platform, rewritten for the page.
- The transfer demo and the fusion panel are illustrative models and are labelled as such.
- The voice demo runs real signal processing on a synthetic or recorded signal; it is not the trained network.
- Simulated results are labelled as simulated. No child has been tested yet.
