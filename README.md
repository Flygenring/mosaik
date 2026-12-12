# mosaik
Turn digital images into patterns for regular mosaics, stitching, needlepoint, colourwork knitting, bead weaving, and other grid and dot-based crafting.

For the time being it lives at https://bonusviden.dk/mosaik/.

I didn't care to write a backend, so everything runs in the browser — uploaded images are not really uploaded anywhere; they never leave your device.

## Notes on trademarks
Preset names and codes are for pattern reference only; this project is not affiliated with or endorsed by DMC, Coats/Anchor, or any toy manufacturer.

## Features
- **Bilingual interface & exports (English & Danish)**
    - Switch between **Dansk (`DA`)** and **English (`EN`)** from the header; preferences persist in `localStorage`.
    - Both on-screen controls and exported vector PDFs follow the active language and regional date format.
- **Five pattern outputs**
    - **Normal Mosaic**: square tiles with subtle grout lines.
    - **1×1 Tile Template**: choose between **1×1 round** and **1×1 square** tiles on a dark baseplate with a colour-by-colour parts count.
    - **DOTS (Multi-Shape)**: combines `2×2` round tiles, `1×2` horizontal and vertical rectangle tiles, `1×1` quarter-circle tiles, `1×1` square tiles, and `1×1` round tiles, with a parts list grouped by colour and shape.
    - **Cross-Stitch Instructions**: symbol chart with bold `10×10` counting lines, configurable Aida fabric count (`11`, `14`, `16`, `18`), strand count (`2` or `3`), and estimated thread length in metres plus `8 m` skeins.
    - **Knitting Pattern**: gauge-proportioned chart read bottom-up (`←` right side, `→` flat wrong side) with bold `10×10` guides, yarn weight presets (fingering, DK, worsted, chunky), stranded vs. intarsia mode, float warnings, duplicate-stitch hints, row-by-row written instructions, and yarn estimates in metres and balls.
- **Colour control**
    - Grouped presets for **DMC** and **Anchor** embroidery floss (minimal and expanded sets), **1×1 tile** mosaics, **DOTS**, and **monochrome / grayscale**. Loading a craft-specific preset switches to that output view automatically.
    - Custom colour editor with optional code, hex picker, and chart symbol.
    - Automatic palette extraction from the uploaded image using k-means clustering.
    - Toggleable **Floyd-Steinberg dithering**.
    - Rare-colour pruning (`minColourCount`) to drop stray colours—and in DOTS mode, fold or drop sparse shapes before dropping whole colours.
- **PNG and vector PDF export**
    - PNG exports bundle the pattern with its parts list or floss key.
    - Vector PDFs draw shapes, grid lines, tables, and UTF-8 chart symbols directly rather than embedding a screenshot.
    - Pattern pages pick portrait or landscape automatically and step up through **ISO A4 → A0** as needed.
    - Supporting pages (knitting row-by-row sheets, parts lists, yarn tables, and floss keys) render in **ISO A4 portrait**, repeat table headers across pages, aim for roughly 4/5 fill on earlier pages, and place title, date, and `Page X of Y` along each page's shorter edge.
- **In-app About guide**
    - Accessible from the top-right **About** button without losing your loaded image or active tab.

## How to use it
1. **Load an image** with the file picker, or click the sample image button to try the built-in example.
2. **Set the grid width** (`16`–`80` units). Height scales to match the image's aspect ratio.
3. **Choose or build a palette**:
    - Pick a preset and click **Load Preset**,
    - extract `2`–`24` colours from the image, or
    - add and remove individual swatches.
4. **Tidy the result** by toggling Floyd-Steinberg dithering or raising the minimum count to drop one-off specks.
5. **Inspect the output** and tune mode-specific options:
    - In **1×1 Tile Template**, switch between round and square tiles.
    - In **DOTS**, choose base tile type (1×1 round, square, or both) and toggle `2×2 Round`, `1×2 Rectangle`, and `1×1 Quarter-Circle` shapes.
    - In **Cross-Stitch**, set your Aida count and strand count.
    - In **Knitting**, pick a yarn weight preset (or enter your own gauge and ball length), then choose stranded vs. intarsia and flat vs. in-the-round.
6. **Export** as PNG or vector PDF. The PDF engine preloads in the background once the app is idle so exports start without a long pause.

## Tips and tricks
- **Turn dithering off for irregular tiles**  
  Error diffusion breaks flat regions into speckles, which stops `2×2` and `1×2` merges and quarter-circle corners from forming.
- **Start with a minimal preset.**  
  Six colours read far better at `24`–`36` units wide than sixteen; step up only where faces, lettering, or shading collapse.
- **Crop tightly before uploading.**  
  At `32` units wide, background clutter eats half your budget of tiles or stitches.
- **Raise the minimum count one step at a time.**  
  Setting it to `2` or `3` clears stray highlights without flattening small details like eyes. In tile mode, a lone `2×2` or `1×2` tile still counts as `1` tile, so raising the threshold trims single-piece shapes too.
- **Mind custom symbols in PDFs.**  
  Common geometric symbols work out of the box once the Noto `.ttf` files are in `public/fonts/`. If you paste an obscure glyph, check the exported PDF before printing.
- **Read knitting charts from the bottom right.**  
  Row 1 is cast-on. Follow `←` on right-side rows and `→` on flat wrong-side rows; in the round, every row reads right-to-left.
- **Use duplicate stitch for tiny accents.**  
  Isolated spots flagged in the knitting yarn table are usually neater sewn on afterwards than carried across the back, and knitting PDFs put written rows ahead of the yarn list, so you can print only what you need at the sofa.
- **Treat thread and yarn numbers as shopping estimates.**  
  Cross-stitch assumes `(4 / Aida count)` inches per stitch scaled by `strands / 2` plus a `15%` buffer for starting and ending, rounded up to `8 m` skeins; knitting adds `25%` for stranded floats or `15%` for intarsia ends.  
  The formula below is based on the Aida grid count, which is measured in inches, so metric is adapted accordingly:
  $$
  \text{Length} = \text{Stitches} \times \frac{4}{\text{Aida Count}} \times \frac{\text{Strands}}{2} \times 1.15
  $$

## Local development
Requirements: Node.js and `pnpm`.

```bash
pnpm install
pnpm run dev
```

### Project layout
```text
public/
└── fonts/                  # Noto Sans & Noto Sans Symbols 2 (.ttf)
src/
├── assets/                 # Bundled logo and sample images
├── components/
│   ├── controls/           # Reusable UI controls (ColorSwatch, PillGroup)
│   ├── elements/           # Shared view sections (ImageControls, PaletteManager, OutputToolbar)
│   └── views/              # Craft output views and About page
├── composables/            # Image processing, background PDF export, and i18n
├── data/
│   └── locales/            # Danish (da) and English (en) translation dictionaries
├── types/                  # Shared TypeScript and i18n interfaces
└── utils/                  # Colour math, geometry, DOTS & knitting engines, canvas & PDF export
    └── pdf/                # Shared PDF document/pagination helpers and per-craft renderers
        └── modes/          # Mosaic, studs, DOTS, cross-stitch, and knitting PDF modules
```

### Scripts
| Command                   | Purpose                                                |
|:--------------------------|:-------------------------------------------------------|
| `pnpm run dev`            | Start the Vite dev server                              |
| `pnpm run build`          | Type-check app code (`vue-tsc -b`) and build `dist/`   |
| `pnpm run preview`        | Serve `dist/` locally                                  |
| `pnpm run test`           | Run Vitest in watch mode                               |
| `pnpm run test:run`       | Run the Vitest suite once                              |
| `pnpm run test:typecheck` | Type-check app code, `.vue` templates, and `*.test.ts` |

### Notes on assets, deployment, and testing
The Vite build uses `base: './'`, bundles CSS into a single stylesheet, tries to separate out vendor code in individual chunks (e.g. `vue` and `jspdf`).

It should work from either a subdomain (`https://mosaik.example.com`) or subdirectory (`https://example.com/mosaik`) without rebuilding.
- Keep subdirectory URLs ending with a trailing slash (for example `/mosaik/`, not `/mosaik`) so relative paths resolve inside that folder.
- Keep bundled images in `src/assets/` imported through Vite rather than referenced from `/`.
- Keep the two OFL-licensed font files in `public/fonts/` so they stay out of the JavaScript bundles:
    - `public/fonts/NotoSans-Regular.ttf`
    - `public/fonts/NotoSansSymbols2-Regular.ttf`

Automated tests cover colour matching, rare-colour pruning, shared canvas/PDF geometry, tiling invariants, knitting row/gauge calculations, i18n parity, composable state, component wiring, and PDF pagination/mode renderers.
Canvas rasterisation itself is left to the browser.
