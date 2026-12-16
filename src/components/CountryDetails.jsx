import { useEffect, useRef } from 'react'

const MEMBERSHIPS = {
  un: 'UN',
  eu: 'EU',
  eurozone: 'Eurozone',
  schengen: 'Schengen',
  nato: 'NATO',
  g7: 'G7',
  g20: 'G20',
  oecd: 'OECD',
  brics: 'BRICS',
  commonwealth: 'Commonwealth',
  african_union: 'African Union',
  arab_league: 'Arab League',
  asean: 'ASEAN',
  opec: 'OPEC',
}

const LINKS = [
  ['wikipedia', 'Wikipedia'],
  ['google_maps', 'Google Maps'],
  ['open_street_maps', 'OpenStreetMap'],
  ['official', 'Official website'],
]

const list = (items) => (items?.length ? items.join(', ') : null)
const yesNo = (value) => (typeof value === 'boolean' ? (value ? 'Yes' : 'No') : null)
const capitalize = (s) => (s ? s[0].toUpperCase() + s.slice(1) : null)

function timezoneText(zones) {
  if (!zones?.length) return null
  if (zones.length <= 3) return zones.join(', ')
  return `${zones[0]} to ${zones.at(-1)} (${zones.length} zones)`
}

function Fact({ label, value }) {
  if (value == null || value === '') return null
  return (
    <div className="fact">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

// Modal with everything the API tells us about one country.
// Uses the native <dialog> element: focus is moved into it and returned to
// the card on close, Esc closes it, and the page behind is inert.
function CountryDetails({ country, countriesByCode, onSelect, onClose }) {
  const dialogRef = useRef(null)
  const titleRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
  }, [])

  // On open, and when jumping to a neighbouring country: start at the top
  // and move focus to the name, so screen readers announce the new country.
  useEffect(() => {
    dialogRef.current.scrollTop = 0
    titleRef.current.focus()
  }, [country.uuid])

  const close = () => dialogRef.current.close()

  const {
    names, flag, region, subregion, capitals, population, area, languages, currencies,
    calling_codes: callingCodes, timezones, tlds, cars, demonyms, government_type: government,
    landlocked, borders, memberships, links, descriptions,
  } = country

  const km = area?.kilometers
  const flagSrc = flag.url_svg || flag.url_png
  const memberOf = Object.entries(MEMBERSHIPS).filter(([key]) => memberships?.[key])
  const outsideLinks = LINKS.filter(([key]) => links?.[key])

  return (
    <dialog
      ref={dialogRef}
      className="details"
      aria-labelledby="details-title"
      onClose={onClose}
      // A click on the dialog element itself is a click on the backdrop.
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="details-inner">
        <button type="button" className="details-close" onClick={close} aria-label="Close details">
          ✕
        </button>

        {/* Flag fills the header; the text sits on a dark gradient at the
            bottom so white text stays readable on any flag colours. */}
        <div className="details-hero">
          {flagSrc ? (
            <img className="details-hero-flag" src={flagSrc} alt={flag.description || `Flag of ${names.common}`} />
          ) : (
            <span className="flag-emoji details-hero-emoji">{flag.emoji || '🏳️'}</span>
          )}

          <div className="details-hero-text">
            <h2 id="details-title" ref={titleRef} tabIndex={-1}>
              {/* Only without an image: Windows shows flag emoji as letters ("JP") */}
              {!flagSrc && flag.emoji && <span aria-hidden="true">{flag.emoji} </span>}
              {names.common}
            </h2>
            {names.official && names.official !== names.common && (
              <p className="details-official">{names.official}</p>
            )}

            {(descriptions?.long || descriptions?.short) && (
              <p className="details-description">{descriptions.long || descriptions.short}</p>
            )}
          </div>
        </div>

        <div className="details-body">
          <dl className="facts">
            <Fact label="Capital" value={list(capitals?.map((c) => c.name))} />
            <Fact label="Region" value={[region, subregion].filter(Boolean).join(' · ')} />
            <Fact label="Population" value={population?.toLocaleString()} />
            <Fact label="Area" value={km ? `${km.toLocaleString()} km²` : null} />
            <Fact
              label="Density"
              value={km && population ? `${Math.round(population / km).toLocaleString()} people / km²` : null}
            />
            <Fact label="Languages" value={list(languages?.map((l) => l.name))} />
            <Fact
              label="Currency"
              value={list(currencies?.map((c) => (c.symbol ? `${c.name} (${c.symbol})` : c.name)))}
            />
            <Fact label="People" value={demonyms?.eng?.m} />
            <Fact label="Government" value={government} />
            <Fact label="Calling code" value={list(callingCodes?.map((c) => `+${c}`))} />
            <Fact label="Time zones" value={timezoneText(timezones)} />
            <Fact label="Internet domain" value={list(tlds)} />
            <Fact label="Drives on the" value={capitalize(cars?.driving_side)} />
            <Fact label="Landlocked" value={yesNo(landlocked)} />
          </dl>

          {memberOf.length > 0 && (
            <section className="details-section">
              <h3>Member of</h3>
              <ul className="chips">
                {memberOf.map(([key, label]) => (
                  <li key={key} className="chip">{label}</li>
                ))}
              </ul>
            </section>
          )}

          {borders?.length > 0 && (
            <section className="details-section">
              <h3>Neighbouring countries</h3>
              <ul className="chips">
                {borders.map((code) => {
                  const neighbour = countriesByCode.get(code)
                  return (
                    <li key={code}>
                      {neighbour ? (
                        <button type="button" className="chip chip-button" onClick={() => onSelect(neighbour)}>
                          {neighbour.flag?.emoji} {neighbour.names.common}
                        </button>
                      ) : (
                        <span className="chip">{code}</span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {outsideLinks.length > 0 && (
            <section className="details-section">
              <h3>Learn more</h3>
              <ul className="details-links">
                {outsideLinks.map(([key, label]) => (
                  <li key={key}>
                    <a href={links[key]} target="_blank" rel="noopener noreferrer">
                      {label} ↗
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </dialog>
  )
}

export default CountryDetails
