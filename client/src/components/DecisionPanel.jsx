import { useEffect, useState } from 'react';
import { PRODUCT_CONDITIONS } from '../utils/constants';
import { evaluateRepairVsReplace } from '../utils/decisionRules';
import { formatINR } from '../utils/formatters';

export function DecisionPanel({
  initialHistoricalSpend = 0,
  initialCondition = 'Good',
  initialRepairCount = 0,
  initialNextRepair = 8000,
  initialReplacement = 35000,
  initialRemainingLifespan = '',
  useRemoteEvaluation = false,
  remoteResult = null,
  isEvaluating = false,
  isSaving = false,
  evaluationError = '',
  lockProductContext = false,
  onEvaluateChange,
  onSaveDecision,
}) {
  const [nextRepairCost, setNextRepairCost] = useState(String(initialNextRepair));
  const [replacementCost, setReplacementCost] = useState(String(initialReplacement));
  const [condition, setCondition] = useState(initialCondition);
  const [repairCount, setRepairCount] = useState(String(initialRepairCount));
  const [remainingLifespan, setRemainingLifespan] = useState(
    initialRemainingLifespan ? String(initialRemainingLifespan) : ''
  );
  const [replacementLifespan, setReplacementLifespan] = useState('');

  useEffect(() => {
    setCondition(initialCondition);
    setRepairCount(String(initialRepairCount));
    setRemainingLifespan(initialRemainingLifespan ? String(initialRemainingLifespan) : '');
  }, [initialCondition, initialRepairCount, initialRemainingLifespan]);

  useEffect(() => {
    if (!useRemoteEvaluation || !onEvaluateChange) return;
    onEvaluateChange({
      estimatedRepairCost: nextRepairCost,
      estimatedReplacementCost: replacementCost,
      remainingLifespan,
      replacementLifespan,
    });
  }, [
    useRemoteEvaluation,
    onEvaluateChange,
    nextRepairCost,
    replacementCost,
    remainingLifespan,
    replacementLifespan,
  ]);

  const result = useRemoteEvaluation
    ? remoteResult
    : evaluateRepairVsReplace({
        nextRepairCost,
        replacementCost,
        condition,
        repairCount,
        historicalRepairTotal: initialHistoricalSpend,
        remainingLifespanYears: remainingLifespan,
        replacementLifespanYears: replacementLifespan,
      });

  const maxCost = result
    ? Math.max(result.nextRepairCost, result.replacementCost, 1)
    : 1;

  const sliderMax = Math.max(50000, Number(replacementCost) || 50000);
  const sliderVal = Math.min(sliderMax, Math.max(0, Number(nextRepairCost) || 0));

  return (
    <div className="decision-grid">
      {/* Left: Warm Cream Input Card */}
      <div className="card-cream">
        <div className="card-header">
          <div>
            <h2 className="card-title">Cost &amp; Condition Inputs</h2>
            <p className="card-subtitle">
              Enter quotes below to inspect transparent rule-based guidance.
            </p>
          </div>
        </div>

        <div className="already-spent-box">
          <div>
            <div className="already-spent-label">Already Spent · Historical Repairs</div>
            <p className="already-spent-note">
              Kept separate so sunk costs never bias your next choice.
            </p>
          </div>
          <div className="already-spent-amount tabular-nums">
            {formatINR(initialHistoricalSpend)}
          </div>
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="decision-next-repair" className="form-label">
              Next Repair Estimate (₹)
            </label>
            <input
              id="decision-next-repair"
              type="number"
              min="0"
              className="form-input tabular-nums"
              value={nextRepairCost}
              onChange={(e) => setNextRepairCost(e.target.value)}
            />
            <input
              type="range"
              aria-label="Adjust next repair estimate"
              min="0"
              max={sliderMax}
              step="500"
              className="decision-range-slider"
              value={sliderVal}
              onChange={(e) => setNextRepairCost(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="decision-replacement" className="form-label">
              Replacement Estimate (₹)
            </label>
            <input
              id="decision-replacement"
              type="number"
              min="1"
              className="form-input tabular-nums"
              value={replacementCost}
              onChange={(e) => setReplacementCost(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="decision-condition" className="form-label">
              Current Condition
            </label>
            <select
              id="decision-condition"
              className="form-select"
              value={condition}
              disabled={lockProductContext}
              onChange={(e) => setCondition(e.target.value)}
            >
              {PRODUCT_CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="decision-repair-count" className="form-label">
              Recorded Repair Count
            </label>
            <input
              id="decision-repair-count"
              type="number"
              min="0"
              className="form-input tabular-nums"
              value={repairCount}
              disabled={lockProductContext}
              onChange={(e) => setRepairCount(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="decision-remaining-life" className="form-label">
              Est. Remaining Lifespan (Years)
            </label>
            <input
              id="decision-remaining-life"
              type="number"
              min="0.5"
              step="0.5"
              placeholder="Optional"
              className="form-input tabular-nums"
              value={remainingLifespan}
              onChange={(e) => setRemainingLifespan(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="decision-replace-life" className="form-label">
              Replacement Lifespan (Years)
            </label>
            <input
              id="decision-replace-life"
              type="number"
              min="0.5"
              step="0.5"
              placeholder="Optional"
              className="form-input tabular-nums"
              value={replacementLifespan}
              onChange={(e) => setReplacementLifespan(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Right: Highlighted Decision Card */}
      <div className="card-decision-highlight">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              Repair vs Replace Comparison
            </h2>
            <p className="card-subtitle">
              Evaluated in strict order (R1–R6) with visible arithmetic.
            </p>
          </div>
          {onSaveDecision && result && (
            <button
              type="button"
              className="btn btn--plum btn--sm"
              disabled={isSaving || isEvaluating}
              onClick={() =>
                onSaveDecision(result, {
                  estimatedRepairCost: nextRepairCost,
                  estimatedReplacementCost: replacementCost,
                  remainingLifespan,
                  replacementLifespan,
                })
              }
            >
              {isSaving ? 'Saving...' : 'Save to History'}
            </button>
          )}
        </div>

        {evaluationError && (
          <div className="auth-alert-error" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
            {evaluationError}
          </div>
        )}

        {isEvaluating && !result ? (
          <div className="empty-state">
            <p className="empty-state-desc">Calculating comparison...</p>
          </div>
        ) : !result ? (
          <div className="empty-state">
            <p className="empty-state-desc">
              Enter a valid repair estimate (₹0 or above) and replacement estimate (greater than ₹0)
              to compare both options.
            </p>
          </div>
        ) : (
          <>
            <div className="comparison-visual">
              <div className="comparison-bar-group">
                <div className="comparison-bar-head">
                  <span>Next Repair Quote</span>
                  <span className="tabular-nums">{formatINR(result.nextRepairCost)}</span>
                </div>
                <div className="comparison-track">
                  <div
                    className="comparison-fill--repair"
                    style={{
                      width: `${Math.max(4, Math.round((result.nextRepairCost / maxCost) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <div className="comparison-bar-group">
                <div className="comparison-bar-head">
                  <span>Replacement Estimate</span>
                  <span className="tabular-nums">{formatINR(result.replacementCost)}</span>
                </div>
                <div className="comparison-track">
                  <div
                    className="comparison-fill--replace"
                    style={{
                      width: `${Math.max(4, Math.round((result.replacementCost / maxCost) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <div className="ratio-meter">
                <div className="ratio-meter-head">
                  <span>Repair-to-Replacement Threshold Gauge</span>
                  <span className="tabular-nums">
                    <strong>{result.ratioPercent}%</strong> (30% low · 75% high)
                  </span>
                </div>
                <div className="ratio-meter-track">
                  <div
                    className="ratio-meter-fill"
                    style={{ width: `${Math.min(100, Math.max(2, result.ratioPercent))}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="decision-metrics-grid">
              <div className="decision-metric-box">
                <div className="decision-metric-label">Cost Ratio</div>
                <div className="decision-metric-value tabular-nums">{result.ratioPercent}%</div>
              </div>
              <div className="decision-metric-box">
                <div className="decision-metric-label">Cost Difference</div>
                <div className="decision-metric-value tabular-nums">
                  {formatINR(result.difference)}
                </div>
              </div>
              {result.bothLifespansEntered && (
                <>
                  <div className="decision-metric-box">
                    <div className="decision-metric-label">Repair Cost / Year</div>
                    <div className="decision-metric-value tabular-nums">
                      {formatINR(Math.round(result.repairCostPerYear))}
                    </div>
                  </div>
                  <div className="decision-metric-box">
                    <div className="decision-metric-label">Replacement Cost / Year</div>
                    <div className="decision-metric-value tabular-nums">
                      {formatINR(Math.round(result.replaceCostPerYear))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className={`decision-result-banner decision-result-banner--${result.outcomeTone}`}>
              <span className="decision-rule-tag">Rule {result.ruleCode} matched</span>
              <h3 className="decision-recommendation">{result.recommendation}</h3>
              <p className="decision-reason">{result.reason}</p>
            </div>

            <div className="disclaimer-box">{result.disclaimer}</div>
          </>
        )}
      </div>
    </div>
  );
}
