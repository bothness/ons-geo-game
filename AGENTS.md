# AGENTS.md

Guidance for coding agents (Claude Code, GitHub Copilot and others) and for people working on this project. `CLAUDE.md` points here.

## What this is

"Guess the geography": a game that shows the outline of a random UK area over aerial imagery and asks the player to pick its name from three options. It's a static SvelteKit 2 / Svelte 5 app, with its tooling taken from [ONSdigital/sveltekit-starter](https://github.com/ONSdigital/sveltekit-starter). It uses the ONS Design System CSS and fonts (through `@onsvisual/svelte-components`) but has no ONS branding, and its own playful styling.

## Commands

```bash
npm install
npm run dev            # dev server at http://localhost:5173
npm run verify         # lint + svelte-check + conventions + strict prerender build (run before finishing any change)
npm run format         # prettier --write .
npm run build          # production build -> build/ (relative URLs), then scripts/js-fix.js
npm run build:preview  # GitHub Pages build: base /ons-geo-game, SPA with 404.html fallback
```

There are no tests. After `npm run verify`, play the game in `npm run dev` (desktop and a narrow mobile window) and check the console. `npm run preview` doesn't serve the `build:preview` output at `/ons-geo-game/`, so to test the sub-path, serve `build/` from an `ons-geo-game/` folder.

## Architecture

- **Data** (`src/lib/data.js`): there's no backend and no data in the repo.
  - Area lists are CSVs (`areacd,areanm`) loaded from GitHub raw: `https://raw.githubusercontent.com/ONSdigital/geo-scripts/main/output/lists/<list>.csv`.
  - Each area's boundary is a GeoJSON Feature from the ONS CDN: `https://cdn.ons.gov.uk/maptiles/ap-geos/v5/<first 3 chars of code>/<code>.json`. Its `properties` include `bounds` ([w,s,e,n]) and `parents[]`. `parents[0]` is the local authority for wards and BUAs, and is used to label otherwise duplicate names.
  - Both sources send `Access-Control-Allow-Origin: *`.
- **Modes** (`src/lib/geographies.js`): each mode names its geo-scripts list (`ltla25`, `wpc24`, `wd25`, `bua24`). The `wd25` and `bua24` lists are England and Wales only. Mode keys (`lad`, `con`, `war`, `cit`) are also the keys of saved scores, so don't rename them.
- **Game state** (`src/lib/game.svelte.js`): a singleton class with `$state` fields. The phases are `menu → loading → question → revealed`, plus `error`.
  - Each round loads the answer and 2 decoys (with names that differ from the answer) from the CDN in parallel. While the player answers, the next round is prefetched.
  - Areas whose boundaries fail to load are skipped.
  - A `#session` counter makes results from a quit or restarted game get ignored.
- **Scores** (`src/lib/history.svelte.js`): saved in `localStorage` under `history` as `{ [mode]: { turns, score, streak, maxstreak } }`. This shape matches the original Svelte 4 app, so don't change it. Missing modes are backfilled. Scores load in `onMount`, because the page is prerendered.
- **Map** (`src/lib/components/GameMap.svelte`): plain `maplibre-gl` (not svelte-maps), non-interactive, using the Esri imagery style in `src/lib/mapstyle.json`, which is imported, so it's bundled into the JS. Esri has no @2x tiles, so on screens with `devicePixelRatio > 1`, `mapStyle()` sets the raster `tileSize` to 128, which loads more detailed tiles. `maxZoom` is 13.9, because the imagery layer stops at map zoom 14.
  - A new question jumps to its area without animating, because flying there would hint at where it is.
  - When the answer is revealed, the map zooms out to 3× the area's bounds and adds a label marker.
  - The page passes `padding` so the area stays clear of the game card. The card is on the left on desktop, and a bottom sheet below 640px.
- **UI** (`src/routes/+page.svelte` and `src/lib/components/`): one page. The card shows `ModeMenu`, `ScoresPanel`, `AboutPanel` or `QuestionCard`. The page passes `compact` to `QuestionCard` below 640px, which hides labels so the sheet leaves room for the map.
  - **Look: a "survey sheet".** The card is a cream map sheet (`--paper`) with a double ink rule, monospace labels (`.mono-label`, RobotoMono from the ONS CSS) and lettered legend-style buttons (`.sheet-btn`). The map has a neat line, a north arrow, a restyled MapLibre scale bar, and the boundary as a plain 2px white line, as in the original game, which turns green or red when the answer is revealed. A `resize` listener refits the view instantly when the map changes size. The neat line is hidden below 640px. Coordinates show only once the answer is revealed, because they'd be a clue before. Shared tokens and classes are in `src/app.css`.
  - **Streak chip:** from 2 in a row, a small tilted chip ("Streak ×4") sits on the sheet's header rule, like the menu's "Best" tags. Its colour changes at 5, 10 and 20. A wrong answer that ends a streak shows it grey and struck through ("Streak ×6 lost"), using `game.lostStreak`.
  - **Keyboard:** A, B and C (or 1, 2 and 3) answer, and N goes to the next place. Focus moves to the "next" button when the answer is revealed.

## Rules (from the starter)

- **Svelte 5 only**: the app's components compile in runes mode. Use `$props()`, `$state()`, `$derived()`, snippets and `onclick`-style attributes. `npm run verify` fails on `on:` directives, `<slot>` and root-absolute URLs.
- **URLs**: never write root-absolute URLs. Use `asset()` from `$app/paths` for files in `static/` and `pageUrl()` from `$lib/paths.js` for pages. External `https://` URLs are fine.
- **svelte-components**: check props in `node_modules/@onsvisual/svelte-components/dist/llms-full.txt` before using a component. Any `ons-*` Design System class (v73.5.0) can be used.
- **Formatting**: Prettier with tabs, no trailing commas and a print width of 100.
- **Builds**: `vite.config.js` drops `console` and `debugger`. `src/app.config.js` sets `base_preview = "/ons-geo-game"` and `app_url`.

## Deployment

On pushes to `main`, `.github/workflows/deploy.yml` runs `npm run verify` and `npm run build:preview`, then publishes `build/` to the `gh-pages` branch (https://bothness.github.io/ons-geo-game).
