---
name: skyline-city-builder
description: >-
  End-to-end 1:1 WGS-84 3D real-world city & landmark production pipeline for the
  Skyline 3D multi-city web showcase (Blender 5.3 headless modeling + Draco 14-bit export
  + Three.js WebGL 24H atmosphere/shaders + 3D Earth Great-Circle Flight Portal +
  full ZH/EN bilingual UI + headless Chrome QA +
  Cloudflare Pages deployment). Use whenever adding a new 3D city/region (e.g., Hokkaido
  Otaru Winter, Hong Kong, New York, Paris) or upgrading an existing city in this repository.
---

# Wander Plan (漫游计划) City Builder Skill

Build and integrate any new 1:1 real-world 3D city or anime/literary landmark scene into the **「漫游计划 · WANDER PLAN」** multi-city platform (`Shanghai` / `Hokkaido Otaru` / `Tokyo` / `Hakone Tokyo-III` / future cities) with cinema-grade lighting, zero-error WebGL performance, 3D Earth flight connectivity, and full ZH/EN localization.

---

## Core Architecture & File Layout

All cities deploy into one Cloudflare Pages static bundle (`shanghai-lujiazui-3d`), either directly in `web_viewer/` or isolated in `<city_dir>/web/` (auto-merged by `server.js` fallback & `deploy_pages.ps1`):

- `<city_dir>/scripts/build_<city>.py` (or `<city_dir>/build_<city>.py`) — Headless Blender 5.3 Python builder (OSM/DEM + Hero Landmarks + Draco GLB export)
- `web_viewer/<slug>.html` or `<city_dir>/web/<slug>.html` — Direct root HTML route (`/<slug>` returns direct HTTP 200 on Cloudflare Pages; add `/<slug>/ /<slug> 301` in `web_viewer/_redirects`)
- `web_viewer/tex/preview_<slug>.jpg` — Mandatory clean UI-free 16:9 hero preview still (`1280×720`, `< 200 KB`) for the bottom Cinema Intro Dock & Top Boarding Pass banner
- `web_viewer/skyline_portal.js` — Shared **Wander Plan** Engine: Top-Left `漫游计划` Masthead, Bottom Horizontal 16:9 Cinema City Poster Dock (with Country/Region filter pills + Fullscreen Hover Crossfade + Dynamic Hero Title Sync), Top Multi-City Capsule & Segmented Boarding Pass, 60FPS 3D Earth Great-Circle Flight Simulator, Unified Music Player, and ZH/EN Store
- `server.js` — Local dev server (maps `/<slug>` → `<slug>.html` + optional `<city_dir>/web/` fallback)
- `.gitignore` — **MANDATORY**: Exclude `<city_dir>/qa/`, `archive/`, `references/`, `models/`, `data/`, `*.blend` BEFORE staging/committing so Git never bloats!

---

## Mandatory 6-Stage Pipeline

Execute stages in strict order. Read the linked reference doc before starting each stage.

### Stage 1: Blueprint & Geographic Data
1. Define exact WGS-84 origin `(LAT0, LON0)`, bounding radius (`1.2–2.2 km`), terrain/water elevation model, hero landmarks, signature seasonal gimmick, and 8–12 camera presets.
   - For Hokkaido Winter scenes, follow [blueprints/hokkaido_otaru_winter.md](./blueprints/hokkaido_otaru_winter.md) (`/otaru`) or [blueprints/hokkaido_hakodate_winter.md](./blueprints/hokkaido_hakodate_winter.md) (`/hakodate`).
2. Fetch real OpenStreetMap footprints, roads, waterways, and coastlines via Overpass API and project strictly to local meters `(X = East, Y = North)` using `cos(LAT0)`.

### Stage 2: Headless Blender 5.3 Modeling & Draco Export
Read [references/blender_and_draco.md](./references/blender_and_draco.md) before writing Blender scripts.
1. Model hero landmarks to museum-grade architectural proportion (roofs, eaves, cornices, window frames, street lamps, bridges, railings — never bare boxes).
2. Keep OSM surrounding buildings clean and matte (no noisy white rooftop clutter).
3. Model botanical trees / seasonal hero assets as standalone GLBs with real alpha-cutout textures and outward-transferred spherical normals (never low-poly icosahedron balls).
4. Run Blender headless (`D:\Program Files\blender\blender.exe --background --python ...`) and export Draco 14-bit GLB (`<= 3.5 MB` target).

### Stage 3: Three.js Web Viewer, Unified UI Design, 24H Atmosphere & Shaders
Read [references/ui_design_system.md](./references/ui_design_system.md) AND [references/threejs_and_pitfalls.md](./references/threejs_and_pitfalls.md) before writing any HTML/CSS or WebGL code.
1. **Unified Wander Plan Loader**: Radial city-tinted dark backdrop + spinning ring/reticle + `WANDER PLAN · <CITY>` eyebrow + 2px glowing progress bar + tabular percentage + smooth `opacity: 0; visibility: hidden; pointer-events: none` fade-out on ready.
2. **City-Themed Frosted-Glass Consoles**: Match the studio typography (`Noto Serif SC` + `Noto Sans SC`) with city-matched frosted glass (e.g., Otaru Frost-Blue × Gas-Lamp Gold; Tokyo-III EVA Amber ↔ Crimson Alert dual-state + MAGI dual-tab right console for complex interactions without spawning overlapping drawers).
3. **Mandatory Layout Guards**:
   - **NEVER override `.sp-*`** (`sp-world-panel`, `sp-dest-pill`, `sp-pass`, `sp-dock`, `sp-music`) in city CSS;
   - **NEVER add a duplicate language toggle** (use `SkylinePortal`'s `中 | EN` pill);
   - Keep `#left-panel` / `#camera-panel` clear of bottom-left `#sp-music-player` (`max-height: calc(100dvh - 210px)`);
   - Add top `76px` clip safe-zone on `#landmark-layer` (`clip-path: inset(76px 0 0); z-index: 2;`) so 3D pins never overlap the top portal capsule.
4. Use `WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true })` + `ACESFilmicToneMapping` + `RenderPass` + `UnrealBloomPass` (**NEVER append a raw `ShaderPass` after `UnrealBloomPass` without `OutputPass`**).
5. Enforce strict anti-clipping camera bounds (`minDistance`, `maxDistance`, horizontal radius clamp, altitude ceiling, ground floor `y >= 2.5`) so mouse-wheel zooming NEVER exposes the outer map edge.

### Stage 4: Portal, 3D Earth Flight & Full ZH/EN Integration
Read [references/portal_i18n_contract.md](./references/portal_i18n_contract.md).
1. Register the new city **once** inside `CITIES` in `web_viewer/skyline_portal.js` **before** coming-soon slots (with `id`, `country`, `flag`, `countryZh`, `countryEn`, unique `iata`/`code`, `route`, `lat`, `lon`, `tzOffset`, `available: true`, `accent`, `ctaGrad`, `ctaText`, `preview: './tex/preview_<slug>.jpg'`, `eyebrow`, and `zh`/`en` `{ name, hero, short, sub, tag }`).
2. Mount `SkylinePortal.init(...)` in `<slug>.html`:
   - Top HUD multi-city capsule (`N城 ▾`) + segmented boarding pass + `中 / EN` pill
   - Bottom Horizontal 16:9 Cinema City Poster Dock + Top-Left `漫游计划` Masthead (city `#intro` keeps bottom clearance `>= 180px` and lets `skyline_portal.js` hide redundant per-city intro CTA buttons!)
   - Inbound `?from=...&tod=...&lang=...` arrival handler (skip intro, sync TOD/language, smooth aerial swoop-in).
3. Implement 100% bilingual `apply<City>Lang(lang)` covering intro, HUD, sliders, dropdowns, dynamic status labels, and all 3D landmark tags.
4. Register `/<slug>` route in `server.js` and `/<slug>/ /<slug> 301` in `web_viewer/_redirects`.

### Stage 5: Mandatory Headless Chrome Visual QA Gate
Never declare a city finished without running automated Chrome verification:
```bash
python .agents/skills/skyline-city-builder/scripts/verify_city_chrome.py --slug <slug> --port 8765
```
Verify ALL of the following before shipping:
- `ERRORS: 0 []` (zero console errors, zero page errors, zero 404 assets)
- `#loader` fades cleanly to `opacity === 0` & `pointer-events === none`
- Intro bottom Cinema Poster Dock: zero duplicate city cards, clean hover crossfade + dynamic hero title sync, zero overlap with city title
- Left panel bottom clears `#sp-music-player` cleanly; top 3D landmark pins never overlap top portal capsule
- Full ZH and EN screenshots: zero untranslated strings, zero duplicate language buttons
- 3D Earth flight click from/to another city lands cleanly with synced language & TOD
- Git hygiene: `git status` contains ZERO `qa/`, `archive/`, `references/`, `*.blend`, or `> 25 MiB` files!

### Stage 6: Safe Production Deployment & Git Release
Only run when the user explicitly requests publishing online:
```powershell
powershell -ExecutionPolicy Bypass -File .agents/skills/skyline-city-builder/scripts/deploy_pages.ps1 -Slug <slug>
```
Verify direct `HTTP 200 OK` (no `308` redirect) on `https://shanghai.kunkun1023.xyz/<slug>` and all `.glb` assets, then update `README.md` and push to GitHub.
