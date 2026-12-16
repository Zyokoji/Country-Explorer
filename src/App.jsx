import { useMemo, useState } from 'react'
import { useCountries } from './hooks/useCountries'
import CountryCard from './components/CountryCard'
import SkeletonGrid from './components/SkeletonGrid'
import CountryDetails from './components/CountryDetails'
import ThemeToggle from './components/ThemeToggle'
import { useTheme } from './hooks/useTheme'
import './App.css'

const REGIONS = ['All', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania', 'Antarctic']

function App() {
  const { countries, loading, complete, error, retry } = useCountries()
  const [search, setSearch] = useState('')
  const [region, setRegion] = useState('All')
  const [selected, setSelected] = useState(null)
  const [theme, setTheme] = useTheme()

  // Lets the details view turn neighbour codes (e.g. "DEU") into countries.
  const countriesByCode = useMemo(
    () => new Map(countries.filter((c) => c.codes?.alpha_3).map((c) => [c.codes.alpha_3, c])),
    [countries],
  )

  const filtered = countries
    .filter((c) => region === 'All' || c.region === region)
    .filter((c) => c.names.common.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => a.names.common.localeCompare(b.names.common))

  const hasCountries = countries.length > 0
  const clearFilters = () => {
    setSearch('')
    setRegion('All')
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>🌍 Country Explorer</h1>
        <ThemeToggle theme={theme} onChange={setTheme} />
      </header>

      <div className="controls">
        <label htmlFor="country-search" className="sr-only">
          Search country by name
        </label>
        <input
          id="country-search"
          type="search"
          placeholder="Search country by name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="regions" role="group" aria-label="Filter by region">
          {REGIONS.map((r) => (
            <button
              key={r}
              type="button"
              className={r === region ? 'active' : ''}
              aria-pressed={r === region}
              onClick={() => setRegion(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* First load: nothing to show yet */}
      {loading && !hasCountries && <SkeletonGrid />}

      {/* Failed before any country loaded */}
      {error && !hasCountries && (
        <div className="status error" role="alert">
          <p className="status-title">We couldn't load the countries.</p>
          <p>{error}</p>
          <button type="button" onClick={retry}>Try again</button>
        </div>
      )}

      {/* Loaded successfully, but the API returned no countries at all */}
      {complete && !hasCountries && (
        <div className="status" role="status">
          <p className="status-title">No country data available.</p>
          <p>The country service returned an empty list. Please check back later.</p>
          <button type="button" onClick={retry}>Reload</button>
        </div>
      )}

      {hasCountries && (
        <>
          {/* A later page failed: keep what we have and offer to load the rest */}
          {error && (
            <div className="notice" role="alert">
              <p>
                Showing the {countries.length} countries loaded so far. Some couldn't be loaded. {error}
              </p>
              <button type="button" onClick={retry}>Load the rest</button>
            </div>
          )}

          <p className="count" role="status">
            {filtered.length} countries found
            {loading && (
              <span className="loading-more">
                <span className="spinner" aria-hidden="true" /> Loading more countries...
              </span>
            )}
          </p>

          {filtered.length === 0 ? (
            <div className="status">
              <p>No countries match your search.</p>
              <button type="button" onClick={clearFilters}>Clear filters</button>
            </div>
          ) : (
            <div className="grid">
              {filtered.map((country) => (
                <CountryCard key={country.uuid} country={country} onSelect={setSelected} />
              ))}
            </div>
          )}
        </>
      )}

      {selected && (
        <CountryDetails
          country={selected}
          countriesByCode={countriesByCode}
          onSelect={setSelected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}

export default App
