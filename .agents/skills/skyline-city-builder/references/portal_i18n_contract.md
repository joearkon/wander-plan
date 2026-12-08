# Skyline Portal, 3D Earth Flight & Bilingual Integration Contract

All cities in this repository share `web_viewer/skyline_portal.js`. Follow this exact contract when adding a new city `<slug>`.

---

## 1. Register City in `web_viewer/skyline_portal.js`

Add the new city **once** inside `CITIES` **before** coming-soon slots (never duplicate-register in a city's own JS!). Include country/region metadata, unique IATA/code, 16:9 preview image, and single-line `hero` title:

```js
{
  id: 'otaru',          // Unique lowercase ID
  country: 'JP',        // Country/region filter code (CN, JP, US, ANIME, etc.)
  flag: '🇯🇵',
  countryZh: '日本',
  countryEn: 'Japan',
  iata: 'CTS',          // Unique 3-letter airport/station code (do not duplicate HND/PVG!)
  code: 'OTR',          // 2–3 letter top capsule display code
  route: '/otaru',      // Direct Cloudflare Pages route
  lat: 43.1977,         // Exact WGS-84 latitude (used for 3D Earth Great-Circle arc!)
  lon: 141.0018,        // Exact WGS-84 longitude
  tzOffset: 9,          // UTC offset hours
  tzLabel: 'UTC+9',
  available: true,
  accent: '#7dd3fc',    // City signature accent color
  ctaGrad: 'linear-gradient(135deg, #0284c7, #38bdf8)',
  ctaText: '#f0f9ff',
  preview: './tex/preview_otaru.jpg', // Clean UI-free 16:9 hero still (< 200 KB)
  eyebrow: 'O T A R U  ·  H O K K A I D O ,  J A P A N',
  zh: { name: '北海道 · 小樽雪国', hero: '北海道 · 小樽', short: '小樽', sub: '雪灯运河石造仓库 × 船见坂长焦雪街 × 天狗山红白缆车', tag: '已开放' },
  en: { name: 'Hokkaido · Otaru', hero: 'Hokkaido · Otaru', short: 'Otaru', sub: 'Winter Snow Canal × Funamizaka Street × Mt. Tengu Ropeway', tag: 'LIVE' },
}
```

### Multi-City Switching & Intro Contract
- **Bottom Horizontal Cinema Poster Dock (`#sp-world-panel`)**: Automatically rendered by `skyline_portal.js` with dynamic Country/Region filter pills, fullscreen hover crossfade, and dynamic `.intro-title` / `.intro-en` / `.intro-sub` sync. **NEVER override `.sp-world-panel`, `.sp-dest-pill`, `.sp-pass`, or `.sp-dock` in city CSS!**
- **Top-Left Platform Masthead (`#sp-intro-brand`)**: Automatically mounts `漫游计划 · WANDER PLAN` on every Intro screen; do not duplicate it in city HTML.
- **Hidden Per-City Intro Buttons**: `skyline_portal.js` hides redundant per-city intro CTA buttons so users click the bottom city cards directly (keep `#btn-start` in DOM so clicking the active card triggers it programmatically).
- Bump `?v=N` on `<script src="./skyline_portal.js?v=N"></script>` across all city HTML files whenever `skyline_portal.js` changes.

---

## 2. Mount Portal in `web_viewer/<slug>.html`

1. Include `<script src="./skyline_portal.js?v=5"></script>` in `<head>`.
2. **Intro Screen (`#intro`)**: Keep bottom clearance (`padding-bottom: 182px` or `.intro-content { bottom: clamp(192px, 24vh, 248px) }`) so the bottom horizontal Cinema City Poster Dock sits cleanly beneath the city title with zero overlap.
3. **Top Bar (`.hud-top`)**: Flex row (`justify-content: space-between`) with `.brand-card` on the left, `SkylinePortal` dock inserted before `.top-actions` in the middle, and compact action pills (`Lighting`, `Labels`, `Hide UI`) on the right.
4. **Inbound Arrival (`portal.arrivalParams`)**:
   - When `portal.arrivalParams` is truthy (`?from=shanghai` or `?from=tokyo`):
     - Hide `#intro` immediately.
     - Map inbound `tod` (`day`, `summer`, `sunset`, `blue`, `night`) to the city's closest matching TOD preset.
     - Start the camera slightly higher/wider and animate a smooth aerial swoop-in into the target camera preset.

---

## 3. Full ZH / EN Bilingual Contract

- Read initial language via `window.SkylinePortal.getStoredLang()`.
- Pass `onLangChange: apply<City>Lang` to `SkylinePortal.init(...)`.
- `apply<City>Lang(lang)` MUST translate:
  - `document.title` & loader message
  - Intro title, subtitle, CTA button, footer
  - Top bar brand heading & all action pills
  - Every left-panel section header, camera `<select>` option, quick chip, TOD/filter/season button & status readout
  - Every right-panel slider label, toggle button, `On/Off` status, reset button
  - Bottom hint bar
  - **Every 3D floating landmark badge** (`name` / `nameEn`)

---

## 4. Local Dev Server Route (`server.js`)

Add the new route mapping inside `server.js`:
```js
else if (urlPath === '/<slug>' || urlPath === '/<slug>/') rel = '<slug>.html';
```
And add `/<slug>/ /<slug> 301` to `web_viewer/_redirects`.
