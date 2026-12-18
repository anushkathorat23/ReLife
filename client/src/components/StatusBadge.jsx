const TONE_MAP = {
  // Warranty statuses
  Active: 'success',
  'Expiring Soon': 'warning',
  Expired: 'danger',
  'Not Recorded': 'neutral',

  // Product conditions
  Excellent: 'success',
  Good: 'success',
  Fair: 'warning',
  Poor: 'danger',
  Damaged: 'danger',

  // Repair statuses
  Completed: 'success',
  'In Progress': 'warning',
  Pending: 'neutral',
};

export function StatusBadge({ label, tone, showDot = true }) {
  const resolvedTone = tone || TONE_MAP[label] || 'neutral';
  return (
    <span className={`status-badge status-badge--${resolvedTone}`}>
      {showDot && <span className="status-dot" aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}
