# 🌍 Country Explorer

Browse every country in the world: search by name, filter by region, and see each country's flag, region, capital and population. Built with React and Vite, and deployed on Netlify.

**Live site:** https://willowy-frangipane-f6598f.netlify.app/

## Features

- Loads every country from the REST Countries API, page by page (100 per request)
- Search by country name and filter by region (results sorted A–Z)
- Cards lift on hover; click a card (or Tab to it and press Enter) to open a details window with the flag, description, capital, area, population density, languages, currencies, time zones, memberships (EU, NATO, G20…) and links to Wikipedia and maps
- Neighbouring countries in the details window are buttons: click one to jump to that country. Close with Esc, the ✕ button or a click outside
- Loading skeleton on first load, plus a spinner while later pages load
- User-friendly error messages with a **Try again** button
- If a later page fails, the countries already loaded stay on screen, and **Load the rest** resumes from the page that failed
- Separate messages for "the API returned no countries" and "nothing matches your search"
- Phone-friendly layout; accessible search label and `aria-pressed` region buttons
- Light and dark themes: **☀️ Light / 🌙 Dark** buttons in the header. The first visit follows the device setting; a choice is remembered in the browser

## How the API key stays secret

The browser never talks to the countries API directly and never sees the API key.

```
Browser ──> /api/countries?limit=100&offset=0 ──> Netlify Function ──> REST Countries API
            (same domain, no key)                  (adds "Authorization: Bearer <API_KEY>")
```

- **Production:** [`netlify/functions/countries.mjs`](netlify/functions/countries.mjs) is served at `/api/countries`. It calls `https://api.restcountries.com/countries/v5`, reads `API_KEY` from Netlify's environment variables, and forwards only the `limit` and `offset` parameters.
- **Local development:** [`vite.config.js`](vite.config.js) runs the same function as dev-server middleware, reading the variables from `.env`.
- The variables deliberately have **no `VITE_` prefix**. Vite copies any `VITE_*` variable into the public JavaScript bundle, so a key with that prefix would be visible to anyone.

## API

| | |
|---|---|
| Upstream API | REST Countries API v5 (`https://api.restcountries.com/countries/v5`) |
| Auth | `Authorization: Bearer <API_KEY>`, added server-side only |
| Paging | `limit` (max 100 on the free plan) and `offset`; the response's `data.meta.more` says whether more pages exist |
| Data used | Cards: `uuid`, `names.common`, `flag`, `region`, `capitals`, `population`. Details window also: `names.official`, `descriptions`, `subregion`, `area`, `languages`, `currencies`, `demonyms`, `government_type`, `calling_codes`, `timezones`, `tlds`, `cars`, `landlocked`, `borders` (matched via `codes.alpha_3`), `memberships`, `links` |
| App endpoint | `GET /api/countries?limit=100&offset=0` (proxied; successful responses cached for 1 hour in the browser and Netlify's durable CDN cache) |

## Local setup

Requirements: Node.js 20.19+ or 22.12+ (required by Vite 8).

```bash
git clone https://github.com/Zyokoji/Country-Explorer.git
cd Country-Explorer
npm install
cp .env.example .env    # then put your real API_KEY in .env
npm run dev             # http://localhost:5173
```

`.env` is listed in `.gitignore`, so it is never committed.

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server, including the `/api/countries` proxy |
| `npm run build` | Build the production site into `dist/` |
| `npm run preview` | Serve the built site locally, including the proxy |
| `npm run lint` | Lint with oxlint (including React hooks rules) |

## Deploying to Netlify

1. Connect the GitHub repository in Netlify. Build settings come from [`netlify.toml`](netlify.toml): command `npm run build`, publish directory `dist`, functions in `netlify/functions`.
2. In **Site configuration → Environment variables**, add `API_KEY` (no `VITE_` prefix).
3. Deploy. Check that `https://<your-site>/api/countries?limit=1` returns JSON.

## Testing loading and error states

Add a `simulate` parameter to the URL. This works locally and on the live site, and affects only your own browser tab:

| URL | What you should see |
|---|---|
| `?simulate=slow` | Loading skeleton for about 2.5 s, then countries appear page by page with a "Loading more countries..." spinner |
| `?simulate=error` | "We couldn't load the countries." with a friendly message and a **Try again** button |
| `?simulate=partial` | The first 100 countries stay visible, with a yellow notice and a **Load the rest** button (later pages keep failing) |
| `?simulate=flaky` | Every page fails once. Each **Try again** / **Load the rest** click resumes from the failed page, with no duplicates, until all countries load |
| `?simulate=empty` | "No country data available." (different from the no-match message) |

For example: `http://localhost:5173/?simulate=partial`.

You can also test against the real proxy with browser DevTools (Network tab):

- **Offline:** set throttling to *Offline* and reload. You should see the "Check your internet connection" message.
- **A later page failing:** load the page, right-click the `offset=100` request, choose **Block request URL**, then reload. The first 100 countries stay visible with the notice. Unblock the URL and click **Load the rest**.
- **Slow network:** set throttling to *Slow 4G* to watch the skeleton.
- **No matches:** search for `zzz`. You should see "No countries match your search." and a **Clear filters** button.

## Project structure

```
netlify/functions/countries.mjs   Server-side API proxy (holds the key)
netlify.toml                      Netlify build and functions settings
src/api/countries.js              Fetches one page; maps failures to friendly messages
src/hooks/useCountries.js         Loads all pages, keeps partial results, retry and cancellation
src/components/CountryCard.jsx    One country card (the whole card is clickable)
src/components/CountryDetails.jsx Details window (native <dialog>)
src/components/SkeletonGrid.jsx   Loading placeholder cards
src/components/ThemeToggle.jsx    Light / Dark buttons
src/hooks/useTheme.js             Theme state (device setting + saved choice)
src/index.css                     Theme colour variables for light and dark
src/App.jsx                       Search, region filter and the page states
```
