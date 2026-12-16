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

The consumer planner does not collect leads. A shop embed emails the shop only when `leadEmail` is set on that shop and `NEXT_PUBLIC_LEAD_ROUTING` is exactly `live`. Both beta shops leave the inbox empty, so nothing is sent. Test requests stay in this browser.

PostHog stays off unless `NEXT_PUBLIC_POSTHOG_KEY` is set at build time.

## Accounts, saved builds, and the mailing list

Accounts are optional. The planner runs with nobody signed in.

By default the account store is a mock in this browser (`localStorage`). It does not send email. A magic-link request shows a test link on the page. Passwords are checked only inside that mock.

Supabase Auth is used only when all of these are present at build time:

- `NEXT_PUBLIC_ACCOUNTS=supabase`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`)

Do not put a service-role key in the site. This repo does not create a Supabase project or write env vars.

The SQL for `profiles`, `saved_builds`, and `mailing_list_optins` is in `supabase/migrations/20261216031000_accounts_saved_builds_mailing.sql`. Row level security is on. A customer can read and change only their own profile and builds. A shop owner can read mailing opt-ins for one shop after `profiles.shop_slug` is set in the SQL editor to `rowans-rides` or `strong-speed-works`. The client cannot change `shop_slug`. Apply the file with the Supabase CLI after Michael links a project (`supabase db push`). Do not run it against a project from this repo until that choice is made.

Redirect URLs to allow in the Supabase Auth settings: `/account/` on the site origin. The mailing list does not send mail. Unsubscribe is `/unsubscribe/?token=…`. The owner CSV is `/shop/<slug>/contacts/`, unlisted, and in the mock it is labeled test data and limited to that shop.

The privacy page at `/privacy/` is a draft and needs review before launch.
