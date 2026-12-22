# OpsSight · Operations overview

A React, Express, Vite and Tailwind dashboard for the supplied service usage data. React Icons supplies the interface icons.

## Run

With Node.js 20.19+ or 22.12+ installed, run:

```sh
npm install
npm run dev
```

Open http://localhost:3000. The single server hosts both the API and the page. Set `PORT` to use another port.

## Deploy to Vercel

Import the repository into Vercel with the Vite preset. The included `vercel.json` sets the build command to `npm run build` and output directory to `dist`. The `api/overview.js` entry serves the same overview handler as the local Express server. Ensure `data/service-usage.json` is committed. After deployment, open `/api/overview` on the deployment URL to verify the JSON response.

`npm test` runs the data-handling tests. `npm run build` creates the production frontend in `dist`. To serve it, set `NODE_ENV=production` and run `npm start`.

## Data and API

The original supplied JSON is stored in `data/service-usage.json`. The server cleans it at startup. `GET /api/overview` returns summary metrics, daily series, service details, priority signals, filter bounds and data-quality counts. Optional query parameters are `service`, `from`, `to` and `search`. Dates use inclusive YYYY-MM-DD bounds.

The source contains an exact duplicate, a conflicting case-variant record for the same service/day/region, two missing p95 values and a negative cost. Names are trimmed and lowercased. Exact duplicates and conflicting keys are skipped, keeping the first record. The conflicting record is not reassigned to another service because its correct identity cannot be established from the file. Missing or invalid latency and cost values become null. Missing latency is excluded from averages. Invalid dates and impossible request/error counts are rejected. No missing days are fabricated.

## Reading the dashboard

- Total requests and error rate use summed counts over the selected period. Error rate is errors divided by requests.
- Mean daily p95 is the arithmetic mean of available reported service-day p95 values. It is not a combined request-level percentile.
- Service status uses the latest observed day in the selection. Investigate starts at 1% errors and Watch at 0.5%.
- A priority signal requires at least 1% errors on the latest observed day and an increase of at least 0.5 percentage points against the pooled error rate of the previous seven observed days. The highest increase is shown first.
- The date control, service selector and search filter the displayed results. Selecting a service from the priority card or table applies the service filter.
