# BuildIQ

LS build planner and the original turbo airflow and fuel calculators. Consumer branding is BuildIQ by Blackmon Creations. Demo mode is off.

## Scripts

- `npm run dev` — local app
- `npm run test` — power-range lookup and fuel math
- `npm run typecheck`
- `npm run lint`
- `npm run build` — static export in `out/`

Shop embeds: `/shop/rowans-rides/` and `/shop/strong-speed-works/`. Add `?embed=1` for a cleaner iframe. Colors and marks are placeholders until real assets are added in `src/config/shops.ts`.

The original calculators stay at `/calculators/`.

## Cited power data

Horsepower ranges come only from `src/data/citedBuilds.ts`. If a combo has no matching row, the planner says so. Do not invent a number.

Each row needs:

| Field | What to put |
| --- | --- |
| `id` | Unique slug |
| `engineIds` | Engine ids from `src/data/engines.ts` that the source actually names |
| `displacementLiters` | Displacement the source tested or rated |
| `induction` | `stock`, `cam`, `bolt_on`, `heads_cam`, `turbo`, or `supercharger` |
| `cam` | `stock` or `not_stock` |
| `fuel` | `pump_gas`, `e85`, or `unknown` if the page does not say |
| `measurement` | `manufacturer_rated`, `engine_dyno_crank`, or `wheel_dyno` |
| `horsepower` | The number printed on the page |
| `torqueLbFt` | Only if the page states it |
| `boostPsi` | Peak boost only if the page states it. The range includes that row when the plan is within 1 psi |
| `vehicleIds` | Factory ratings only, when the page names the vehicle |
| `summary` | What was tested, in plain language |
| `sourceTitle`, `sourceUrl`, `sourcePublisher` | The page you read |
| `checkedOn` | `YYYY-MM-DD` you read it |

Wheel and crank results are never converted into each other. Factory ratings are never mixed into a dyno range.

## Affiliate placeholders

Links are built in `src/config/affiliates.ts`. They search Summit, JEGS, Amazon, or Fuel Injector Connection and append a placeholder id. No program is enrolled.

Optional public env vars, read at build time:

- `NEXT_PUBLIC_SUMMIT_AFFILIATE_ID`
- `NEXT_PUBLIC_JEGS_AFFILIATE_ID`
- `NEXT_PUBLIC_AMAZON_ASSOCIATES_TAG`
- `NEXT_PUBLIC_FIC_AFFILIATE_ID`

## Analytics

Events: `plan_started`, `plan_completed`, `part_swapped`, `affiliate_click`, `share`.

If `NEXT_PUBLIC_POSTHOG_KEY` is unset, tracking is a no-op. Optional host: `NEXT_PUBLIC_POSTHOG_HOST` (defaults to `https://us.i.posthog.com`).

## Leads

The consumer planner does not collect leads. A shop embed emails the shop only when `leadEmail` is set on that shop. Both beta shops leave it empty, so nothing is sent.
