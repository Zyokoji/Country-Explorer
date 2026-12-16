// Talks to our own /api/countries endpoint (a server-side proxy that adds the
// API key). The browser never sees the key.
const ENDPOINT = '/api/countries'
export const PAGE_SIZE = 100 // free plan max per request

export class CountriesError extends Error {}

const MESSAGES = {
  network: "We couldn't reach the server. Check your internet connection and try again.",
  auth: "The country service didn't accept our request. This is a problem on our side, so please try again later.",
  notFound: "The country service couldn't be found. Please try again later.",
  rateLimit: 'Too many requests right now. Please wait a moment and try again.',
  server: 'The country service is having trouble right now. Please try again in a moment.',
  invalid: 'We received an unexpected response from the server. Please try again.',
}

function messageForStatus(status) {
  if (status === 401 || status === 403) return MESSAGES.auth
  if (status === 404) return MESSAGES.notFound
  if (status === 429) return MESSAGES.rateLimit
  if (status >= 500) return MESSAGES.server
  return MESSAGES.invalid
}

export function toFriendlyMessage(err) {
  return err instanceof CountriesError ? err.message : MESSAGES.invalid
}

// ---------- Testing aid: simulate loading and error states ----------
// Add ?simulate=<mode> to the page URL (see README):
//   slow    - every page takes ~2.5 s, to see the loading skeleton
//   error   - the first page fails, so nothing loads
//   partial - the first page loads, later pages fail
//   flaky   - each page fails once, then succeeds when you retry
//   empty   - the API returns no countries
const simulate = new URLSearchParams(window.location.search).get('simulate')
const flakyFailed = new Set()

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }, { once: true })
  })
}

async function simulated(offset, signal) {
  await sleep(simulate === 'slow' ? 2500 : 600, signal)
  if (simulate === 'error' && offset === 0) throw new CountriesError(MESSAGES.network)
  if (simulate === 'partial' && offset > 0) throw new CountriesError(MESSAGES.server)
  if (simulate === 'flaky' && !flakyFailed.has(offset)) {
    flakyFailed.add(offset)
    throw new CountriesError(MESSAGES.server)
  }
  if (simulate === 'empty') return { objects: [], more: false }
  return null // continue with the real request
}

// Fetches one page. Resolves to { objects, more }; rejects with a
// CountriesError carrying a user-friendly message (or an AbortError).
export async function fetchCountriesPage(offset, signal) {
  if (simulate) {
    const fake = await simulated(offset, signal)
    if (fake) return fake
  }

  let res
  try {
    res = await fetch(`${ENDPOINT}?limit=${PAGE_SIZE}&offset=${offset}`, { signal })
  } catch (err) {
    if (signal.aborted) throw err
    throw new CountriesError(MESSAGES.network)
  }

  let json = null
  try {
    json = await res.json()
  } catch (err) {
    if (signal.aborted) throw err
  }

  if (!res.ok) throw new CountriesError(messageForStatus(res.status))
  const objects = json?.data?.objects
  if (!Array.isArray(objects)) throw new CountriesError(MESSAGES.invalid)

  return { objects, more: Boolean(json.data.meta?.more) }
}
