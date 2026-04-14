# Modern Speedtest

Modern Speedtest is a Next.js application for measuring download speed, upload speed, latency, jitter, and packet loss from the browser. It also detects the current ISP, stores results locally, and highlights new personal bests without requiring an account or backend persistence layer.

## What It Does

- Runs sequential browser-based download and upload measurements
- Detects the active ISP through server-side provider aggregation
- Stores recent results in localStorage for on-device comparison
- Surfaces best results and improvement feedback in the UI
- Supports automatic and manual language selection
- Supports Auto, Light, and Dark themes
- Includes a responsive dashboard and a local comparison view

## Stack

- Next.js 16
- React 19
- TypeScript
- ESLint with flat config
- Global CSS with theme tokens

## Requirements

- Node.js 20 or newer
- npm 10 or newer

## Install

```bash
npm install
```

## Run In Development

```bash
npm run dev
```

The app is available at http://localhost:3000.

## Build And Run

```bash
npm run build
npm run start
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the local development server |
| `npm run build` | Builds the production bundle |
| `npm run start` | Serves the production build |
| `npm run lint` | Runs ESLint |

## Operational Notes

- Measurements depend on the browser, network conditions, and upstream test endpoints.
- ISP detection depends on third-party provider availability.
- Result history is local to the current browser profile and device.
- Translated UI labels may depend on an external translation service when no cached translation is available.

## API And Docs

When the application is running, the documentation page is available at `/docs`.

The project also exposes internal routes used by the UI, including health and network analysis endpoints under `/api/v1`.

## Development Notes

The most important implementation areas are:

- `src/lib/speedtest.ts` for measurement orchestration
- `src/lib/storage.ts` for local persistence
- `src/lib/i18n.ts` for language resolution and translation caching
- `src/app/api/isp/route.ts` for ISP detection
- `src/components/speedometer.tsx` for the live meter experience

## License

This repository is distributed under the license included in [LICENSE](./LICENSE).

The project is source-available under restricted terms. Review the license before using it outside private evaluation or internal development.