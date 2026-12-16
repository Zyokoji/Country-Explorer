// Placeholder cards shown while the first page of countries is loading.
function SkeletonGrid({ count = 12 }) {
  return (
    <div role="status">
      <span className="sr-only">Loading countries...</span>
      <div className="grid" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <div className="card skeleton" key={i}>
            <div className="skeleton-flag" />
            <div className="card-body">
              <div className="skeleton-line title" />
              <div className="skeleton-line" />
              <div className="skeleton-line" />
              <div className="skeleton-line short" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default SkeletonGrid
