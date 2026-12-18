import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { DecisionPanel } from '../components/DecisionPanel';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useToast } from '../components/Toast';
import { api } from '../services/api';
import { formatINR } from '../utils/formatters';

const RULES_REFERENCE = [
  {
    code: 'R1',
    condition: 'Repair-to-replacement ratio >= 75%',
    outcome: 'Replacement May Be Worth Considering',
  },
  {
    code: 'R2',
    condition: 'Condition is Poor or Damaged AND repair count >= 3 AND ratio >= 40%',
    outcome: 'Replacement May Be Worth Considering',
  },
  {
    code: 'R3',
    condition: 'Ratio <= 30% AND condition is Excellent or Good',
    outcome: 'Repair May Be More Economical',
  },
  {
    code: 'R4',
    condition: 'Both lifespans entered AND repair cost/year <= replacement cost/year AND ratio < 75%',
    outcome: 'Repair May Be More Economical',
  },
  {
    code: 'R5',
    condition: 'Both lifespans entered AND repair cost/year > replacement cost/year',
    outcome: 'Replacement May Be Worth Considering',
  },
  {
    code: 'R6',
    condition: 'No earlier rule matched',
    outcome: 'Both Options Should Be Evaluated',
  },
];

export function DecisionToolPage() {
  const { showToast } = useToast();
  const [refreshTick, setRefreshTick] = useState(0);
  const [products, setProducts] = useState([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [selectedId, setSelectedId] = useState('custom');
  const [decisionInputs, setDecisionInputs] = useState(null);
  const [decisionEvaluation, setDecisionEvaluation] = useState(null);
  const [isEvaluatingDecision, setIsEvaluatingDecision] = useState(false);
  const [isSavingDecision, setIsSavingDecision] = useState(false);
  const [decisionError, setDecisionError] = useState('');

  useEffect(() => {
    let isCurrent = true;
    setLoadError('');

    async function loadProducts() {
      try {
        const res = await api.get('/products');
        if (!isCurrent) return;
        setProducts(res?.products || []);
      } catch (err) {
        if (!isCurrent) return;
        setLoadError(err.message || 'Unable to load your products.');
      } finally {
        if (isCurrent) {
          setIsLoadingProducts(false);
        }
      }
    }

    loadProducts();

    return () => {
      isCurrent = false;
    };
  }, [refreshTick]);

  const selectedProduct = useMemo(
    () => (selectedId !== 'custom' ? products.find((p) => p.id === selectedId) || null : null),
    [products, selectedId]
  );

  useEffect(() => {
    setDecisionEvaluation(null);
    setDecisionError('');
  }, [selectedId]);

  const handleEvaluateInputsChange = useCallback((inputs) => {
    setDecisionInputs(inputs);
  }, []);

  useEffect(() => {
    if (!selectedProduct || !decisionInputs) {
      setDecisionEvaluation(null);
      setDecisionError('');
      setIsEvaluatingDecision(false);
      return undefined;
    }

    const repairNum = Number(decisionInputs.estimatedRepairCost);
    const replaceNum = Number(decisionInputs.estimatedReplacementCost);

    if (
      decisionInputs.estimatedRepairCost === '' ||
      decisionInputs.estimatedReplacementCost === '' ||
      !Number.isFinite(repairNum) ||
      repairNum < 0 ||
      !Number.isFinite(replaceNum) ||
      replaceNum <= 0
    ) {
      setDecisionEvaluation(null);
      setDecisionError('');
      setIsEvaluatingDecision(false);
      return undefined;
    }

    let isCurrent = true;
    setIsEvaluatingDecision(true);
    setDecisionError('');

    const timer = window.setTimeout(async () => {
      try {
        const res = await api.post(`/products/${selectedProduct.id}/decision`, {
          estimatedRepairCost: repairNum,
          estimatedReplacementCost: replaceNum,
          remainingLifespan:
            decisionInputs.remainingLifespan !== '' ? Number(decisionInputs.remainingLifespan) : null,
          replacementLifespan:
            decisionInputs.replacementLifespan !== ''
              ? Number(decisionInputs.replacementLifespan)
              : null,
          save: false,
        });
        if (!isCurrent) return;
        setDecisionEvaluation(res?.evaluation || null);
      } catch (err) {
        if (!isCurrent) return;
        setDecisionEvaluation(null);
        setDecisionError(
          err.errors?.length ? err.errors.join(' ') : err.message || 'Unable to calculate decision.'
        );
      } finally {
        if (isCurrent) {
          setIsEvaluatingDecision(false);
        }
      }
    }, 180);

    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [selectedProduct, decisionInputs]);

  async function handleSaveDecision(_result, inputs) {
    if (!selectedProduct || isSavingDecision) return;
    setIsSavingDecision(true);
    setDecisionError('');

    try {
      const payload = {
        estimatedRepairCost: Number(inputs.estimatedRepairCost),
        estimatedReplacementCost: Number(inputs.estimatedReplacementCost),
        remainingLifespan: inputs.remainingLifespan !== '' ? Number(inputs.remainingLifespan) : null,
        replacementLifespan:
          inputs.replacementLifespan !== '' ? Number(inputs.replacementLifespan) : null,
        save: true,
      };
      const res = await api.post(`/products/${selectedProduct.id}/decision`, payload);
      if (res?.evaluation) {
        setDecisionEvaluation(res.evaluation);
      }
      showToast(`Saved evaluation to ${selectedProduct.productName} history.`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      const msg = err.errors?.length ? err.errors.join(' ') : err.message || 'Could not save decision.';
      setDecisionError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSavingDecision(false);
    }
  }

  return (
    <AppShell
      title="Decision Tool"
      subtitle="Transparent, rule-based Repair vs Replace comparison"
    >
      <div className="page-header">
        <div>
          <div className="page-header-eyebrow">Decision Support Engine</div>
          <h2 className="page-header-title">
            Repair vs Replace Decision Tool
          </h2>
          <p className="page-header-desc">
            Compare a next repair quote against replacement cost. Prefill from a registered
            product or run a custom scenario.
          </p>
        </div>
        {selectedProduct && (
          <Link to={`/products/${selectedProduct.id}?tab=decision`} className="btn btn--secondary">
            View Product Decision History
          </Link>
        )}
      </div>

      {/* Outlined Context Selector */}
      {isLoadingProducts ? (
        <LoadingSkeleton rows={2} variant="cards" />
      ) : (
        <>
          {loadError && (
            <div className="auth-alert-error" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
              {loadError}
            </div>
          )}
          <section className="panel-outlined" style={{ marginBottom: 'var(--space-6)' }}>
            <div className="form-grid" style={{ alignItems: 'end' }}>
              <div className="form-field">
                <label htmlFor="decision-product-select" className="form-label">
                  Evaluate For
                </label>
                <select
                  id="decision-product-select"
                  className="form-select"
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                >
                  <option value="custom">Custom / Standalone Scenario (Worked Example)</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.productName} ({p.brand}) · Past repairs {formatINR(p.totalRepairCost)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <p className="form-hint" style={{ marginBottom: '8px' }}>
                  {selectedProduct
                    ? `Prefilled from ${selectedProduct.productName}: ${formatINR(
                        selectedProduct.totalRepairCost
                      )} already spent across ${selectedProduct.repairCount} repairs, condition ${
                        selectedProduct.condition
                      }.`
                    : 'Default worked example matches PRD Section 15 (₹15,000 historical, ₹8,000 repair, ₹35,000 replacement).'}
                </p>
              </div>
            </div>
          </section>

          <DecisionPanel
            key={selectedProduct ? selectedProduct.id : 'custom-worked-example'}
            initialHistoricalSpend={selectedProduct ? selectedProduct.totalRepairCost : 15000}
            initialCondition={selectedProduct ? selectedProduct.condition : 'Good'}
            initialRepairCount={selectedProduct ? selectedProduct.repairCount : 2}
            initialNextRepair={8000}
            initialReplacement={selectedProduct ? selectedProduct.purchasePrice || 35000 : 35000}
            initialRemainingLifespan={selectedProduct?.expectedLifespan || ''}
            useRemoteEvaluation={Boolean(selectedProduct)}
            remoteResult={decisionEvaluation}
            isEvaluating={isEvaluatingDecision}
            isSaving={isSavingDecision}
            evaluationError={decisionError}
            lockProductContext={Boolean(selectedProduct)}
            onEvaluateChange={selectedProduct ? handleEvaluateInputsChange : undefined}
            onSaveDecision={selectedProduct ? handleSaveDecision : undefined}
          />
        </>
      )}

      {/* Clean White Rules Reference Table */}
      <section className="card" style={{ marginTop: 'var(--space-8)', padding: 0, overflow: 'hidden' }}>
        <div className="card-header" style={{ padding: 'var(--space-5) var(--space-5) 0' }}>
          <div>
            <h3 className="card-title">Rule Evaluation Order (R1–R6)</h3>
            <p className="card-subtitle">
              Rules are checked in order from R1 to R6; the first matching rule determines the
              guidance.
            </p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rule</th>
                <th>Condition</th>
                <th>Recommendation Label</th>
              </tr>
            </thead>
            <tbody>
              {RULES_REFERENCE.map((rule) => (
                <tr key={rule.code}>
                  <td className="table-primary-cell">{rule.code}</td>
                  <td>{rule.condition}</td>
                  <td>{rule.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
