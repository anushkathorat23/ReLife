import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

const TYPE_META = {
  registration: { label: 'Registration', tone: 'plum' },
  repair: { label: 'Repair', tone: 'warning' },
  condition: { label: 'Condition', tone: 'neutral' },
  warranty: { label: 'Warranty', tone: 'success' },
  decision: { label: 'Decision', tone: 'plum' },
};

export function Timeline({ events = [], productId = null }) {
  const [selectedId, setSelectedId] = useState(null);

  if (events.length === 0) {
    return (
      <p className="card-subtitle">No lifecycle events recorded yet for this product.</p>
    );
  }

  function getEventTabLink(type) {
    if (!productId) return null;
    if (type === 'repair') return `/products/${productId}?tab=repairs`;
    if (type === 'condition') return `/products/${productId}?tab=condition`;
    if (type === 'decision') return `/products/${productId}?tab=decision`;
    return `/products/${productId}?tab=overview`;
  }

  return (
    <ol className="timeline">
      {events.map((event) => {
        const isSelected = selectedId === event.id;
        const meta = TYPE_META[event.type] || { label: 'Event', tone: 'neutral' };
        const actionLink = getEventTabLink(event.type);

        return (
          <li key={event.id} style={{ position: 'relative' }}>
            <span
              className={`timeline-dot ${
                event.type === 'repair'
                  ? 'timeline-dot--repair'
                  : event.type === 'decision'
                    ? 'timeline-dot--decision'
                    : ''
              }`}
              aria-hidden="true"
            />
            <button
              type="button"
              className={`timeline-item timeline-item--interactive ${
                isSelected ? 'timeline-item--selected' : ''
              }`}
              aria-expanded={isSelected}
              onClick={() => setSelectedId((prev) => (prev === event.id ? null : event.id))}
            >
              <div className="timeline-head">
                <span className="timeline-title">{event.title}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <StatusBadge label={meta.label} tone={meta.tone} showDot={false} />
                  <span className="timeline-date tabular-nums">{formatDate(event.date)}</span>
                </div>
              </div>
              {event.description && <p className="timeline-desc">{event.description}</p>}

              {isSelected && (
                <div className="timeline-inspector" onClick={(e) => e.stopPropagation()}>
                  <span className="card-subtitle">
                    Recorded on <strong>{formatDate(event.date)}</strong> · Category:{' '}
                    <strong>{meta.label}</strong>
                  </span>
                  {actionLink && (
                    <Link to={actionLink} className="timeline-action-link">
                      Open in {meta.label} Tab &rarr;
                    </Link>
                  )}
                </div>
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
