# DCA Calculator

A sleek, responsive Dollar Cost Averaging (DCA) calculator built with React, Vite, and Recharts. This tool helps investors visualize how their cost basis and potential profit projections change when buying more of an asset at a different price.

## Features

- **Real-Time DCA Calculation**: Instantly computes the new average cost basis when you add to an existing position.
- **Interactive Profit Projection Chart**: An interactive area chart powered by Recharts that visualizes potential profits across different price points, comparing your original position to the new DCA position.
- **Position Saving**: Save your entries locally (via `localStorage`) by ticker symbol. Quickly pull up your saved positions later without having to re-enter your data.
- **Break-Even & Crossover Analysis**: Clearly highlights break-even points and the exact crossover price where the new DCA position starts outperforming the original position.
- **Premium UI/UX**: Features a custom dark-mode design with sleek typography (`IBM Plex Mono`), smooth micro-animations, and dynamic visual feedback.

## Tech Stack

- **[React](https://react.dev/)**: Frontend UI library
- **[Vite](https://vitejs.dev/)**: Next-generation frontend tooling and build runner
- **[Recharts](https://recharts.org/)**: Composable charting library built on React components
- **[Vite PWA](https://vite-pwa-org.netlify.app/)**: Progressive Web App integration

## Getting Started

### Prerequisites

Ensure you have [Node.js](https://nodejs.org/) installed on your machine.

### Installation

1. Clone the repository or navigate to the project directory:
   ```bash
   cd dca-app
   ```

2. Install the dependencies:
   ```bash
   npm install
   ```

### Development

To start the local development server with Hot Module Replacement (HMR):

```bash
npm run dev
```

Open your browser and visit `http://localhost:5173/` to view the app.

### Build and Preview

To generate a production-ready build:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

### Deployment

The project includes a handy deployment script configured for [Surge.sh](https://surge.sh/). To deploy the app:

```bash
npm run deploy
```

*Note: Ensure you have Surge configured, or modify the `deploy` script in `package.json` to suit your preferred hosting provider.*

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is private and intended for personal use.
