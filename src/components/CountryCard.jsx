function CountryCard({ country, onSelect }) {
  const { names, flag, region, capitals, population } = country

  return (
    <article className="card">
      <div className="card-flag">
        {flag.url_png ? (
          <img src={flag.url_png} alt={flag.description || `Flag of ${names.common}`} loading="lazy" />
        ) : (
          <div className="flag-emoji">{flag.emoji || '🏳️'}</div>
        )}
      </div>
      <div className="card-body">
        <h2>
          {/* The button stretches over the whole card (see .card-link::after) */}
          <button type="button" className="card-link" aria-haspopup="dialog" onClick={() => onSelect(country)}>
            {names.common}
          </button>
        </h2>
        <p><strong>Region:</strong> {region}</p>
        <p><strong>Capital:</strong> {capitals[0]?.name ?? 'N/A'}</p>
        <p><strong>Population:</strong> {population.toLocaleString()}</p>
        <span className="card-more" aria-hidden="true">View details →</span>
      </div>
    </article>
  )
}

export default CountryCard
