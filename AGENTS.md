# AGENTS.md — DCA Calculator

> **Read this file in full before making any changes to this codebase.**  
> It captures architecture decisions, design constraints, naming conventions, and contribution rules for all AI agents and human developers.

---

## 1. Project Overview

**DCA Calculator** is a mobile-first Progressive Web App (PWA) that helps investors compute new average cost-basis values when adding to an existing position (Dollar Cost Averaging). It also projects profit/loss curves across a range of future prices, highlights break-even points, and persists named positions to `localStorage`.

**Live deploy target:** Specified by `SURGE_DOMAIN` in `.env` (via `npm run deploy`)

---

## 2. Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| Framework | React 19 (JSX) | Functional components + hooks only |
| Build tool | Vite 8 | ESM-native, HMR in dev |
| Charting | Recharts 3 | `AreaChart` via `ResponsiveContainer` |
| PWA | `vite-plugin-pwa` 1.x | `autoUpdate` strategy |
| Styling | Inline styles + scoped `<style>` tag | **No CSS-in-JS library, no Tailwind** |
| Persistence | `localStorage` | Key: `"dca_saves"` |
| Linting | ESLint 10 (flat config) | `eslint-plugin-react-hooks`, `react-refresh` |
| Deployment | Surge.sh | `npx surge ./dist` |
| Font | IBM Plex Mono (Google Fonts CDN) | Loaded inside component `<style>` block |

**Do NOT introduce new dependencies without a compelling reason.** The entire app is intentionally a single-file component with zero runtime dependencies beyond React and Recharts. Adding a state management library, CSS framework, router, or utility library would be over-engineering for the current scope.

---

## 3. File & Directory Map

```
dca-app/
├── index.html           # PWA shell — viewport-fit=cover, iOS meta tags
├── vite.config.js       # Vite + VitePWA plugin config, manifest, icons
├── eslint.config.js     # Flat ESLint config (js.recommended + react-hooks + react-refresh)
├── package.json         # Scripts: dev | build | deploy | lint | preview
├── public/
│   ├── favicon.svg      # App icon (SVG)
│   ├── icons.svg        # Additional icon assets
│   ├── pwa-192.png      # PWA icon 192×192
│   └── pwa-512.png      # PWA icon 512×512 (any + maskable)
└── src/
    ├── main.jsx         # React root mount — StrictMode wrapper
    ├── index.css        # Global reset only (box-sizing, margin/padding 0, body bg)
    └── App.jsx          # ENTIRE application logic and UI (single component file)
```

> **Important:** There is intentionally no `components/`, `hooks/`, `utils/`, or `context/` directory. All logic lives in `src/App.jsx`. When adding features, maintain this structure unless a refactor is explicitly requested and scoped.

---

## 4. Architecture — `src/App.jsx`

The app exports a **single default component** `DCACalculator`. A secondary named component `CustomTooltip` is co-located in the same file. This is by design — do not split them into separate files unless explicitly asked.

### 4.1 State Schema

| State variable | Type | Purpose |
|---|---|---|
| `fields` | `{ costBasis, ownedQty, price, quantity }` | Controlled form inputs (string values, empty-string default) |
| `result` | `null \| Result` | Derived calculation result; `null` when inputs are invalid |
| `flash` | `boolean` | Triggers `pop` keyframe animation on the result value |
| `rangeMultiplier` | `number` (1.5–10, step 0.5) | Chart X-axis max = `newCB × rangeMultiplier` |
| `chartData` | `Array<{price, origProfit, newProfit}>` | 141 data points for the Recharts `AreaChart` |
| `saves` | `Array<SaveEntry>` | Loaded from `localStorage` on mount |
| `hoverData` | `null \| {price, origProfit, newProfit}` | Lifted from `CustomTooltip` via `onHover` callback |
| `menuOpen` | `boolean` | Dropdown for saved positions |
| `modalOpen` | `boolean` | Save-position modal |
| `symbolInput` | `string` | Ticker symbol input inside the modal |

### 4.2 Derived / Computed Values

These are computed inline inside the render function — **not stored in state**:

- `allFilled` — `true` when all four fields parse to `> 0`
- `improving` — `true` when buy price < new cost basis (averaging down)
- `crossoverPrice` — price at which the DCA portfolio overtakes the original; only meaningful when `improving` is true
- `overwriteWarning` — `true` when the typed symbol already exists in `saves`

### 4.3 The Core DCA Formula

```
newCostBasis = (costBasis × ownedQty + buyPrice × buyQty) / (ownedQty + buyQty)
```

This is computed inside the `useEffect` that watches `[fields]`. The `result` object produced is:

```js
{
  newCB,       // new cost basis
  totalQty,    // ownedQty + buyQty
  totalCost,   // costBasis × ownedQty + buyPrice × buyQty
  totalSpend,  // buyPrice × buyQty (this purchase only)
  pnlPct,      // ((buyPrice - newCB) / newCB) * 100
  cb,          // original cost basis (parsed)
  oq,          // original owned qty (parsed)
  p,           // buy price (parsed)
  q,           // buy qty (parsed)
}
```

**Do not rename these fields** — `CustomTooltip`, `buildChartData`, and all downstream render code reference them directly.

### 4.4 Chart Data Generation

`buildChartData(cb, oq, newCB, totalQty, min, max)` creates `STEPS + 1` (141) equally-spaced price points from `min` to `max`.

- `min` = `Math.min(cb, newCB) * 0.4`
- `max` = `newCB * rangeMultiplier`
- `origProfit` = `(price - cb) * oq`
- `newProfit` = `(price - newCB) * totalQty`

The `STEPS` constant is `140`. Do not reduce it — the chart relies on sufficient resolution for smooth curves.

### 4.5 Reference Lines in the Chart

The `AreaChart` renders four `ReferenceLine` elements:

| Line | X value | Color | Label |
|---|---|---|---|
| Break-even (original) | `result.cb` | `#3b6fd4` (blue) | "BE orig" |
| Break-even (DCA) | `result.newCB` | `#c8ff00` (yellow-green) | "BE dca" |
| Buy price | `result.p` | `#2e2e2e` (dim) | "buy" |
| Crossover | `crossoverPrice` | `#555` | "×over" (only when `improving && crossoverPrice > 0`) |

### 4.6 `localStorage` Persistence

- **Key:** `"dca_saves"` (exported as `STORAGE_KEY` constant)
- **Format:** JSON array of `SaveEntry` objects: `{ symbol, costBasis, ownedQty, price, quantity, savedAt }`
- **Load:** `loadSaves()` — called once as the `useState` initializer; wrapped in try/catch
- **Save:** `persistSaves(v)` — called via `useEffect([saves])` on every `saves` mutation
- **Deduplication:** Saving with the same ticker symbol **replaces** the existing entry (filter + prepend pattern)

---

## 5. Design System

This app has a deliberately narrow and consistent design language. **Do not deviate from these values** without explicit instructions.

### 5.1 Color Palette

| Token | Hex | Usage |
|---|---|---|
| Background | `#080808` | App background, `<body>` |
| Surface | `#0e0e0e` | Cards, modals, tooltip |
| Surface Alt | `#0a0a0a` | Chart container |
| Border Default | `#1e1e1e` / `#161616` | Cards, dividers |
| Border Subtle | `#121212` / `#111` | Grid lines, list separators |
| Accent | `#c8ff00` | Primary highlight: active input border, result value, DCA chart line, range thumb, badges |
| Accent Dim | `#8aaf00` | Secondary accent for "BE dca" label, crossover text |
| Blue | `#3b6fd4` | Original position chart line and BE reference |
| Text Primary | `#e0e0e0` / `#ddd` | Input text, headings |
| Text Secondary | `#666` | Stat values |
| Text Muted | `#444` / `#383838` / `#3a3a3a` | Labels, hints |
| Text Disabled | `#333` / `#252525` / `#222` | Placeholders, placeholder hints |
| Danger | `#ff5050` | Negative profit, averaging-up badge |
| Danger Bg | `rgba(255,80,80,0.08)` | Averaging-up tag background |
| Success Bg | `rgba(200,255,0,0.08)` | Averaging-down tag background |
| Orange | `#e8944a` | Hovered price in the summary sentence |

### 5.2 Typography

- **Font family:** `'IBM Plex Mono', monospace` — applied globally via inline `@import` in the component `<style>` block
- **Weights used:** 300, 400, 500, 600
- **Letter spacing conventions:**
  - Section labels / uppercase caps: `0.1em` – `0.25em`
  - Result value: `-0.04em` (tight)
  - Input text: `-0.02em`
  - Monospace figures: `-0.02em` to `-0.04em`

### 5.3 Animations & Micro-interactions

| Interaction | Implementation |
|---|---|
| Result value on recalc | `pop` keyframe: `scale(1) → scale(1.04) → scale(1)`, 0.35s |
| Modal open | `modalIn` keyframe: `opacity 0 + scale(0.96) → 1`, 0.15s |
| Saved-positions menu open | Same `modalIn` keyframe, 0.12s |
| Range thumb hover | CSS `transform: scale(1.4)`, 0.15s transition |
| Save button hover | `background: #c8ff00; color: #080808` |
| Hover summary sentence | `opacity` fade 0.18s, `pointerEvents: none`, always in DOM to prevent layout shift |
| Input focus | `border-bottom-color: #c8ff00`, 0.15s |

> **Layout shift prevention:** The hover summary `<div>` is always mounted with `minHeight: 44px` and toggled via `opacity` only. Do not change this to conditional rendering.

### 5.4 Layout

- Max content width: `520px` centered with `margin: 0 auto`
- Padding: `68px 24px 80px` (top space for status bar on mobile)
- Input grid: `2-column`, `gap: 28px 32px`
- Designed for **portrait mobile**; the PWA manifest sets `orientation: portrait`

---

## 6. Utility Functions

All utility functions are defined at the module level in `App.jsx`. **Do not move or rename them.**

| Function | Signature | Purpose |
|---|---|---|
| `fmt` | `(val, d=6) → string` | Locale-formatted number with configurable decimal places; returns `"—"` for null/NaN |
| `fmtK` | `(v) → string` | Compact dollar format: `$1.2K`, `$3.4M`, or `$123` |
| `fmtPrice` | `(v) → string` | Price-aware formatting: 4dp for micro-caps, 2dp for normal, 0dp for large |
| `parse` | `(v) → number` | `parseFloat` with comma stripping; returns `0` on failure |
| `buildChartData` | `(cb, oq, newCB, totalQty, min, max) → Array` | Generates the 141-point chart dataset |

---

## 7. Component Reference

### `DCACalculator` (default export)

The root and only page component. Contains all state, effects, event handlers, and JSX.

**Key refs:**
- `menuRef` — attached to the saved-positions dropdown container; used for outside-click dismissal
- `symbolRef` — attached to the ticker symbol input; auto-focused when the modal opens

**Key effects (in order):**
1. Outside-click handler for the dropdown menu
2. Auto-focus `symbolRef` when `modalOpen` becomes `true`
3. Recalculate `result` whenever `fields` changes
4. Rebuild `chartData` whenever `result` or `rangeMultiplier` changes
5. Persist `saves` to `localStorage` whenever `saves` changes

### `CustomTooltip`

A Recharts custom tooltip component. Receives `active`, `payload`, `label` (from Recharts), plus two custom props:

- `result` — the current `result` object (for computing percentage returns)
- `onHover` — callback to lift hover state up to `DCACalculator`

**Side effect:** Calls `onHover` via `useEffect([active, label])`. This is intentional — it updates the hover summary sentence below the chart without prop drilling through Recharts internals.

---

## 8. PWA Configuration

Defined in [vite.config.js](file:///Users/karangrover/Certifications_and_upskilling/dca-app/vite.config.js):

- `registerType: 'autoUpdate'` — service worker updates silently in background
- Theme color: `#080808`
- Display mode: `standalone`
- Orientation: `portrait`
- Icons: `pwa-192.png` (192×192) and `pwa-512.png` (512×512, any + maskable)
- `includeAssets: ['favicon.svg']`

iOS PWA meta tags are declared in [index.html](file:///Users/karangrover/Certifications_and_upskilling/dca-app/index.html):
- `apple-mobile-web-app-capable: yes`
- `apple-mobile-web-app-status-bar-style: black-translucent`
- `apple-mobile-web-app-title: DCA`
- `viewport-fit=cover` (for safe area insets)

---

## 9. Scripts Reference

```bash
npm run dev      # Start Vite dev server at http://localhost:5173 (HMR enabled)
npm run build    # Production build → ./dist/
npm run preview  # Serve the production build locally
npm run lint     # Run ESLint across all .js/.jsx files
npm run deploy   # npm run build && export $(xargs <.env) && npx surge ./dist --domain $SURGE_DOMAIN
```

---

## 10. Coding Conventions

### 10.1 General

- **ES Modules only** (`"type": "module"` in package.json)
- Use **named arrow functions** for handlers: `const handleSave = () => {}`
- Use **curried setters** for controlled inputs: `const set = (k) => (e) => setFields(f => ({ ...f, [k]: e.target.value }))`
- Boolean state setters use the functional form: `setMenuOpen(o => !o)`
- Avoid `useCallback` and `useMemo` — the component is lightweight enough that memoization adds noise

### 10.2 Inline Styles

All component styling uses **React inline style objects** with the exception of class-based rules (`:hover`, `::placeholder`, `@keyframes`, `input[type=range]` pseudo-elements) which are declared in the `<style>` tag embedded in the JSX. Follow this pattern:

```jsx
<style>{`
  .my-class { ... }
  .my-class:hover { ... }
`}</style>

<div style={{ color: '#c8ff00', fontSize: '12px' }}>...</div>
```

Do **not** create external `.css` files for component-level styles. `src/index.css` is reserved for global resets only.

### 10.3 Numbers and Parsing

- All input values are stored as **strings** in `fields` state
- Always use `parse()` (not `Number()` or `parseInt`) to convert field values — it handles comma-formatted numbers
- Always guard calculations with `> 0` checks before computing ratios or percentages

### 10.4 Formatting

- Use `fmt()` for quantities and invested amounts (preserves significant figures)
- Use `fmtK()` for chart axes and large P&L figures
- Use `fmtPrice()` for price axis ticks and inline price references
- Dollar signs are prepended manually (e.g., `` `$${fmt(val)}` ``), not inside the formatters

### 10.5 Chart

- `isAnimationActive={false}` on both `Area` components — keep it disabled; chart re-renders on every hover and animation causes jitter
- `activeDot` is manually styled with `r:3`, `strokeWidth:0`
- `CartesianGrid` has `vertical={false}` — do not enable vertical grid lines
- Tooltip `cursor` is a dashed line: `strokeDasharray: "3 3"`

---

## 11. State Management Rules

- **No external state management library.** All state is local to `DCACalculator` via `useState`.
- **Derive, don't store.** Values like `allFilled`, `improving`, `crossoverPrice`, and `overwriteWarning` are computed during render. Do not add them to state.
- **Effects are one-way.** Each `useEffect` has a single responsibility. Do not combine unrelated logic into one effect.
- **`saves` is the source of truth for persistence.** Never write to `localStorage` directly — mutate `saves` state and let the effect handle persistence.

---

## 12. Feature Boundaries

### In scope (already implemented)
- DCA cost basis calculation
- Profit/loss projection chart with adjustable range
- Break-even and crossover reference lines
- Save/load/delete positions by ticker symbol (1 entry per ticker)
- Averaging Up / Averaging Down badge
- Hover summary sentence with return percentage
- PWA (installable, offline-capable after first load)

### Out of scope (do not add without explicit instruction)
- Multi-asset portfolio tracking
- Historical price data / API calls
- Authentication or user accounts
- Multiple positions per ticker
- Drag-to-reorder saves
- Currency selection
- Dark/light mode toggle (app is dark-mode-only by design)
- Unit tests (none exist; do not add a test framework without discussion)

---

## 13. Adding New Features — Checklist

Before writing any code for a new feature:

1. **Identify where state lives.** Add to `useState` only if the value cannot be derived during render.
2. **Identify UI placement.** The layout is a single vertical scroll — decide where in the JSX the feature fits.
3. **Match the design system.** Use only colors from §5.1, the IBM Plex Mono font, and the animation patterns from §5.3.
4. **No new dependencies** unless the feature is impossible without one. If a dependency is needed, confirm it with the user first.
5. **Preserve the `STORAGE_KEY` schema.** If you add new fields to `SaveEntry`, ensure backward compatibility (`|| defaultValue`) when reading from `localStorage`.
6. **Do not break the hover-summary layout-shift guard.** The hover `<div>` must remain always-mounted with `minHeight: 44px`.

---

## 14. Common Pitfalls

| Pitfall | Correct approach |
|---|---|
| Reading `fields.costBasis` as a number | Always `parse(fields.costBasis)` |
| Rendering `result.newCB` without a null guard | Always check `result &&` before accessing result properties |
| Adding `isAnimationActive` back to chart areas | Keep it `false` — hover causes frequent re-renders |
| Moving `CustomTooltip` out of `App.jsx` | It calls `onHover` via effect; keep it co-located |
| Writing to `localStorage` directly | Mutate `saves` state; the effect persists it |
| Using `px` values in inline styles | Use unitless numbers for numeric CSS properties where React expects them |
| Importing a new Google Font | The font is loaded via `@import` inside the `<style>` tag in JSX, not in `index.css` or `index.html` |

---

## 15. Deployment Notes

Deployment targets **Surge.sh** at the domain specified by `SURGE_DOMAIN` in `.env`.

```bash
npm run deploy   # Runs: npm run build && export $(xargs <.env) && npx surge ./dist --domain $SURGE_DOMAIN
```

- The `dist/` directory is git-ignored.
- Surge requires a `CNAME` file or the `--domain` flag (already set in the script).
- The PWA service worker is bundled into `dist/` by `vite-plugin-pwa` at build time.
- After deployment, force a hard refresh on the device to pick up the new service worker.
