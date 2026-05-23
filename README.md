# DCA Calculator

A mobile-first Dollar Cost Averaging calculator that tells you your new cost basis instantly and shows you how your profit projection changes when you add to a position. Built as a PWA so it installs on your home screen and works offline.

---

## Screenshots

<table>
  <tr>
    <td align="center" width="33%">
      <img src="app_images/dca-cal-1.png" width="220" alt="DCA Calculator input screen" />
      <br />
      <sub>Enter your position details and get a new cost basis instantly</sub>
    </td>
    <td align="center" width="33%">
      <img src="app_images/dca-cal-2.png" width="220" alt="Profit projection chart with hover tooltip" />
      <br />
      <sub>Hover the chart to see projected P&L at any price point</sub>
    </td>
    <td align="center" width="33%">
      <img src="app_images/save-menu.jpg" width="220" alt="Saved positions menu" />
      <br />
      <sub>Save positions by ticker and reload them in one tap</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="app_images/compare-1.png" width="220" alt="Compare mode position setup" />
      <br />
      <sub>Compare mode: set up to 5 positions side by side</sub>
    </td>
    <td align="center" width="33%">
      <img src="app_images/compare-2.jpg" width="220" alt="Compare mode profit projection chart" />
      <br />
      <sub>All positions plotted on one chart with per-position P&L on hover</sub>
    </td>
    <td></td>
  </tr>
</table>

---

## Features

- **New cost basis on every keystroke** — no submit button, results update as you type
- **Profit projection chart** — area chart showing P&L across a range of future prices for both your original position and the post-DCA position
- **Break-even and crossover lines** — vertical reference lines mark where each position turns profitable and where the DCA position starts outperforming the original
- **Compare mode** — add up to 5 separate positions and plot them all on one chart to see how they stack up at any price
- **Saved positions** — positions are stored locally by ticker symbol and load back in one tap, no account needed
- **Installable PWA** — add to your home screen on iOS or Android for a native-feeling experience with offline support

## Tech Stack

| | |
|---|---|
| [React 19](https://react.dev/) | UI components and state |
| [Vite](https://vitejs.dev/) | Build tooling with HMR |
| [Recharts](https://recharts.org/) | Area chart and tooltips |
| [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) | Service worker and manifest |

## Getting Started

### Prerequisites

[Node.js](https://nodejs.org/) needs to be installed.

### Install and run

```bash
# install dependencies
npm install

# start dev server at http://localhost:5173
npm run dev
```

### Build

```bash
npm run build     # production build -> ./dist/
npm run preview   # serve the production build locally
```

### Deploy

The project deploys to [Surge.sh](https://surge.sh/). Set `SURGE_DOMAIN` in a `.env` file, then:

```bash
npm run deploy
```

## License

[MIT](LICENSE)
