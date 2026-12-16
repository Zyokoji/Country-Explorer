// Netlify Function: server-side proxy for the REST Countries API.
//
// The browser calls /api/countries?limit=..&offset=.. on our own domain.
// This function adds the secret API key and forwards the request, so the
// key only ever lives in Netlify's environment variables and never reaches
// the frontend bundle or the user's browser.

const MAX_LIMIT = 100 // free plan max per request

// Public endpoint (not a secret), so it lives in code rather than config.
const API_URL = 'https://api.restcountries.com/countries/v5'

function jsonError(status, message) {
  return Response.json({ errors: [{ message }] }, { status })
}

function toInt(value, fallback, min, max) {
  const n = Number.parseInt(value ?? '', 10)
  if (Number.isNaN(n)) return fallback
  return Math.min(Math.max(n, min), max)
}

export default async (req) => {
  if (req.method !== 'GET') return jsonError(405, 'Method not allowed')

  const apiKey = process.env.API_KEY
  if (!apiKey) {
    return jsonError(500, 'The server is missing API_KEY.')
  }

  const params = new URL(req.url).searchParams
  const upstream = new URL(API_URL)
  upstream.searchParams.set('limit', String(toInt(params.get('limit'), MAX_LIMIT, 1, MAX_LIMIT)))
  upstream.searchParams.set('offset', String(toInt(params.get('offset'), 0, 0, 100_000)))

  let res
  try {
    res = await fetch(upstream, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
    })
  } catch {
    return jsonError(502, 'Could not reach the countries service.')
  }

  const headers = { 'Content-Type': res.headers.get('content-type') ?? 'application/json' }
  if (res.ok) {
    // Country data rarely changes: cache successful pages for an hour in the
    // browser and in Netlify's durable CDN cache, one entry per limit/offset.
    headers['Cache-Control'] = 'public, max-age=3600'
    headers['Netlify-CDN-Cache-Control'] = 'public, durable, max-age=3600'
    headers['Netlify-Vary'] = 'query=limit|offset'
  } else {
    headers['Cache-Control'] = 'no-store'
  }

  return new Response(await res.text(), { status: res.status, headers })
}

export const config = { path: '/api/countries' }
