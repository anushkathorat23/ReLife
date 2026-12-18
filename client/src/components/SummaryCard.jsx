export function SummaryCard({ label, value, meta, icon, tone = 'plum', compact = true }) {
  return (
    <article className={compact ? 'stat-compact' : 'card'}>
      <div className="summary-card-top">
        <span className="summary-card-label">{label}</span>
        {icon && (
          <div className={`summary-icon summary-icon--${tone}`} aria-hidden="true">
            {icon}
          </div>
        )}
      </div>
      <div className="summary-card-value tabular-nums">{value}</div>
      {meta && <p className="summary-card-meta">{meta}</p>}
    </article>
  );
}
