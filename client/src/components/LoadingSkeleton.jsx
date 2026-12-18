export function LoadingSkeleton({ rows = 3, variant = 'cards' }) {
  if (variant === 'table') {
    return (
      <div className="skeleton-stack" aria-busy="true" aria-label="Loading content">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="skeleton-row">
            <div className="skeleton-line skeleton-line--sm" />
            <div className="skeleton-line skeleton-line--lg" />
            <div className="skeleton-line skeleton-line--md" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="skeleton-grid" aria-busy="true" aria-label="Loading cards">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton-card">
          <div className="skeleton-line skeleton-line--sm" />
          <div className="skeleton-line skeleton-line--lg" />
          <div className="skeleton-line skeleton-line--md" />
        </div>
      ))}
    </div>
  );
}
