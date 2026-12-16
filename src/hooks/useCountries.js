import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchCountriesPage, toFriendlyMessage, PAGE_SIZE } from '../api/countries'

const freshProgress = () => ({ countries: [], offset: 0, complete: false })

// Fetches every page of countries.
//
// - Countries appear as soon as each page arrives.
// - If a later page fails, the countries already loaded are kept, and
//   retry() resumes from the page that failed instead of starting over.
// - Requests are cancelled with an AbortController when the component
//   unmounts or a new attempt starts.
// - State is only set after awaited responses (never synchronously inside
//   the effect); "loading" is derived during render instead.
export function useCountries() {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({ attempt: 0, countries: [], complete: false, error: null })
  const progress = useRef(freshProgress())

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    // A finished load being retried (e.g. empty data) starts over.
    if (progress.current.complete) progress.current = freshProgress()
    const current = progress.current

    async function loadRemainingPages() {
      try {
        while (!current.complete) {
          const page = await fetchCountriesPage(current.offset, signal)
          if (signal.aborted) return
          current.countries = current.countries.concat(page.objects)
          current.offset += PAGE_SIZE
          current.complete = !page.more
          setResult({ attempt, countries: current.countries, complete: current.complete, error: null })
        }
      } catch (err) {
        if (signal.aborted) return
        setResult({ attempt, countries: current.countries, complete: false, error: toFriendlyMessage(err) })
      }
    }

    loadRemainingPages()
    return () => controller.abort()
  }, [attempt])

  const retry = useCallback(() => setAttempt((a) => a + 1), [])

  // Results from an earlier attempt still show their countries, but their
  // error/complete flags are stale until the new attempt reports back.
  const isCurrent = result.attempt === attempt
  const error = isCurrent ? result.error : null
  const complete = isCurrent && result.complete

  return {
    countries: result.countries,
    loading: !complete && !error,
    complete,
    error,
    retry,
  }
}
