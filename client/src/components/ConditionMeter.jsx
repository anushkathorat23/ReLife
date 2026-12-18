import { CONDITION_HONESTY_NOTE } from '../utils/constants';

const LEVELS = ['Damaged', 'Poor', 'Fair', 'Good', 'Excellent'];

export function ConditionMeter({ condition = 'Good', showNote = false }) {
  const index = Math.max(0, LEVELS.indexOf(condition));
  const activeCount = index + 1;

  const toneClass =
    index >= 3
      ? 'is-active--success'
      : index === 2
        ? 'is-active--warning'
        : 'is-active--danger';

  return (
    <div className="condition-meter" aria-label={`Condition level: ${condition} (${activeCount} of 5)`}>
      <div className="condition-meter-bars">
        {LEVELS.map((level, idx) => (
          <span
            key={level}
            title={level}
            className={`condition-segment ${idx < activeCount ? toneClass : ''}`}
          />
        ))}
      </div>
      <div className="condition-meter-labels">
        <span>Damaged</span>
        <span>
          Current: <strong>{condition}</strong>
        </span>
        <span>Excellent</span>
      </div>
      {showNote && <p className="form-hint">{CONDITION_HONESTY_NOTE}</p>}
    </div>
  );
}
