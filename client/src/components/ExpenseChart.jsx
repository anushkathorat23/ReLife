import { formatINR } from '../utils/formatters';

export function ExpenseChart({ data = [] }) {
  if (data.length === 0) {
    return (
      <p className="card-subtitle">
        No completed repair expenses recorded yet. Completed repairs will appear here by category.
      </p>
    );
  }

  const maxAmount = Math.max(...data.map((d) => d.amount), 1);

  return (
    <div className="expense-chart" aria-label="Repair expense by category">
      {data.map((item) => {
        const widthPct = Math.max(6, Math.round((item.amount / maxAmount) * 100));
        return (
          <div key={item.category} className="expense-bar-row">
            <div className="expense-bar-meta">
              <span className="expense-bar-label">{item.category}</span>
              <span className="expense-bar-value tabular-nums">{formatINR(item.amount)}</span>
            </div>
            <div className="expense-bar-track">
              <div className="expense-bar-fill" style={{ width: `${widthPct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
