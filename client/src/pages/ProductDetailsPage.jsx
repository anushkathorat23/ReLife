import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { ConditionMeter } from '../components/ConditionMeter';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DecisionPanel } from '../components/DecisionPanel';
import { CategoryIcon, EditIcon, PlusIcon, TrashIcon } from '../components/Icons';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { RepairForm } from '../components/RepairForm';
import { StatusBadge } from '../components/StatusBadge';
import { Timeline } from '../components/Timeline';
import { useToast } from '../components/Toast';
import { api } from '../services/api';
import {
  CONDITION_HONESTY_NOTE,
  PRODUCT_CONDITIONS,
  WARRANTY_HONESTY_NOTE,
} from '../utils/constants';
import {
  formatDate,
  formatINR,
  formatInputDate,
  formatProductAge,
} from '../utils/formatters';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'repairs', label: 'Repairs' },
  { id: 'condition', label: 'Condition' },
  { id: 'decision', label: 'Decision Tool' },
  { id: 'lifecycle', label: 'Lifecycle' },
];

export function ProductDetailsPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const initialTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.id === initialTab) ? initialTab : 'overview';

  const [product, setProduct] = useState(null);
  const [rawRepairs, setRawRepairs] = useState([]);
  const [conditionHistory, setConditionHistory] = useState([]);
  const [decisionHistory, setDecisionHistory] = useState([]);
  const [timelineEvents, setTimelineEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const [showDeleteProduct, setShowDeleteProduct] = useState(false);

  const [repairSortAsc, setRepairSortAsc] = useState(false);
  const [showRepairForm, setShowRepairForm] = useState(false);
  const [editingRepair, setEditingRepair] = useState(null);
  const [deleteRepairTarget, setDeleteRepairTarget] = useState(null);
  const [isSavingRepair, setIsSavingRepair] = useState(false);
  const [isDeletingRepair, setIsDeletingRepair] = useState(false);
  const [repairFormError, setRepairFormError] = useState('');

  const [nextCondition, setNextCondition] = useState('Good');
  const [conditionDate, setConditionDate] = useState(() => formatInputDate(new Date()));
  const [conditionNotes, setConditionNotes] = useState('');
  const [isSavingCondition, setIsSavingCondition] = useState(false);
  const [conditionFormError, setConditionFormError] = useState('');

  const [decisionInputs, setDecisionInputs] = useState(null);
  const [decisionEvaluation, setDecisionEvaluation] = useState(null);
  const [isEvaluatingDecision, setIsEvaluatingDecision] = useState(false);
  const [isSavingDecision, setIsSavingDecision] = useState(false);
  const [decisionError, setDecisionError] = useState('');

  useEffect(() => {
    setIsLoading(true);
    setDecisionEvaluation(null);
    setDecisionError('');
  }, [id]);

  useEffect(() => {
    let isCurrent = true;
    setLoadError('');
    setShowRepairForm(false);
    setEditingRepair(null);
    setRepairFormError('');
    setConditionFormError('');

    async function loadProductData() {
      try {
        const [productRes, repairsRes, conditionRes, decisionRes] = await Promise.all([
          api.get(`/products/${id}`),
          api.get(`/products/${id}/repairs`),
          api.get(`/products/${id}/condition-history`),
          api.get(`/products/${id}/decision-history`),
        ]);
        if (!isCurrent) return;
        const loaded = productRes?.product || null;
        setProduct(loaded);
        setRawRepairs(repairsRes?.repairs || []);
        setConditionHistory(conditionRes?.conditionHistory || []);
        setDecisionHistory(decisionRes?.decisionHistory || []);
        setTimelineEvents(productRes?.timeline || []);
        if (loaded?.condition) {
          setNextCondition(loaded.condition);
        }
      } catch (err) {
        if (!isCurrent) return;
        setProduct(null);
        setRawRepairs([]);
        setConditionHistory([]);
        setDecisionHistory([]);
        setTimelineEvents([]);
        setLoadError(err.message || 'This product may have been removed or the link is incorrect.');
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    loadProductData();

    return () => {
      isCurrent = false;
    };
  }, [id, refreshTick]);

  const handleEvaluateInputsChange = useCallback((inputs) => {
    setDecisionInputs(inputs);
  }, []);

  useEffect(() => {
    if (activeTab !== 'decision' || !product || !decisionInputs) return undefined;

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
        const res = await api.post(`/products/${product.id}/decision`, {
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
        setDecisionError(err.errors?.length ? err.errors.join(' ') : err.message || 'Unable to calculate decision.');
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
  }, [activeTab, product, decisionInputs]);

  if (isLoading) {
    return (
      <AppShell title="Product Details" subtitle="Loading product details...">
        <LoadingSkeleton rows={4} variant="cards" />
      </AppShell>
    );
  }

  if (!product) {
    return (
      <AppShell title="Product Not Found" subtitle="Unable to locate product">
        <div className="card-cream">
          <div className="empty-state">
            <h2 className="empty-state-title">Product not found</h2>
            <p className="empty-state-desc">
              {loadError || 'This product may have been removed or the link is incorrect.'}
            </p>
            <Link to="/products" className="btn btn--primary">
              Back to My Products
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const repairs = repairSortAsc ? [...rawRepairs].reverse() : rawRepairs;

  function setTab(tabId) {
    setSearchParams({ tab: tabId }, { replace: true });
  }

  async function handleDeleteProduct() {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await api.delete(`/products/${product.id}`);
      showToast(`Deleted "${product.productName}" and its related records.`);
      navigate('/products');
    } catch (err) {
      showToast(err.message || 'Could not delete product.', 'error');
      setIsDeleting(false);
    }
  }

  async function handleSaveRepair(payload) {
    if (isSavingRepair) return;
    setIsSavingRepair(true);
    setRepairFormError('');

    try {
      if (editingRepair) {
        await api.put(`/repairs/${editingRepair.id}`, payload);
        showToast('Repair record updated.');
      } else {
        await api.post(`/products/${product.id}/repairs`, payload);
        showToast('Repair record added.');
      }
      setShowRepairForm(false);
      setEditingRepair(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      const msg = err.errors?.length ? err.errors.join(' ') : err.message || 'Could not save repair.';
      setRepairFormError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSavingRepair(false);
    }
  }

  async function handleDeleteRepair() {
    if (!deleteRepairTarget || isDeletingRepair) return;
    setIsDeletingRepair(true);

    try {
      await api.delete(`/repairs/${deleteRepairTarget.id}`);
      showToast('Repair record deleted.');
      setDeleteRepairTarget(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      showToast(err.message || 'Could not delete repair.', 'error');
    } finally {
      setIsDeletingRepair(false);
    }
  }

  async function handleConditionSubmit(e) {
    e.preventDefault();
    if (isSavingCondition) return;
    setConditionFormError('');

    if (!PRODUCT_CONDITIONS.includes(nextCondition)) {
      setConditionFormError('Select a valid condition.');
      return;
    }

    setIsSavingCondition(true);
    try {
      await api.post(`/products/${product.id}/condition-history`, {
        condition: nextCondition,
        updateDate: conditionDate || undefined,
        notes: conditionNotes.trim(),
      });
      setConditionNotes('');
      showToast(`Condition updated to ${nextCondition}.`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      const msg = err.errors?.length ? err.errors.join(' ') : err.message || 'Could not update condition.';
      setConditionFormError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSavingCondition(false);
    }
  }

  async function handleSaveDecision(_result, inputs) {
    if (!product || isSavingDecision) return;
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
      const res = await api.post(`/products/${product.id}/decision`, payload);
      if (res?.evaluation) {
        setDecisionEvaluation(res.evaluation);
      }
      showToast('Decision saved to product history.');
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
      title={product.productName}
      subtitle={`${product.brand} · ${product.category} · Age: ${formatProductAge(product.purchaseDate)}`}
    >
      {/* Editorial Plum-to-Ember Product Hero */}
      <section className="product-hero-banner">
        <div>
          <div className="product-item-badges" style={{ marginBottom: 'var(--space-3)' }}>
            <span
              className="status-badge status-badge--plum"
              style={{ gap: '6px' }}
            >
              <CategoryIcon category={product.category} size={13} />
              <span>{product.category}</span>
            </span>
            <StatusBadge label={product.condition} />
            <StatusBadge label={product.warrantyStatus} />
          </div>
          <h2 className="product-hero-title">{product.productName}</h2>
          <p className="product-hero-sub">
            {product.brand}
            {product.modelNumber ? ` · Model ${product.modelNumber}` : ''} · Purchased{' '}
            {formatDate(product.purchaseDate)}
          </p>
        </div>

        <div className="page-header-actions">
          <Link to={`/products/${product.id}/edit`} className="btn btn--secondary">
            <EditIcon size={15} />
            <span>Edit Product</span>
          </Link>
          <button
            type="button"
            className="btn btn--danger"
            onClick={() => setShowDeleteProduct(true)}
          >
            <TrashIcon size={15} />
            <span>Delete</span>
          </button>
        </div>
      </section>

      {/* Tab Navigation */}
      <nav className="tabs-bar" aria-label="Product sections">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tab-btn ${activeTab === tab.id ? 'is-active' : ''}`}
            onClick={() => setTab(tab.id)}
          >
            {tab.label}
            {tab.id === 'repairs' ? ` (${repairs.length})` : ''}
          </button>
        ))}
      </nav>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <>
          <section className="metric-strip">
            <div className="metric-strip-cell">
              <div className="metric-strip-label">Purchase Price</div>
              <div className="metric-strip-value tabular-nums">
                {formatINR(product.purchasePrice)}
              </div>
              <div className="metric-strip-meta">Purchased {formatDate(product.purchaseDate)}</div>
            </div>
            <div className="metric-strip-cell">
              <div className="metric-strip-label">Product Age</div>
              <div className="metric-strip-value">{formatProductAge(product.purchaseDate)}</div>
              <div className="metric-strip-meta">
                {product.expectedLifespan
                  ? `Expected: ${product.expectedLifespan} yrs`
                  : 'No lifespan entered'}
              </div>
            </div>
            <div className="metric-strip-cell">
              <div className="metric-strip-label">Completed Repairs</div>
              <div className="metric-strip-value tabular-nums">
                {formatINR(product.totalRepairCost)}
              </div>
              <div className="metric-strip-meta">
                {product.completedRepairCount} completed ({product.repairCount} total)
              </div>
            </div>
            <div className="metric-strip-cell">
              <div className="metric-strip-label">Upcoming / Pending</div>
              <div className="metric-strip-value tabular-nums">
                {formatINR(product.pendingRepairCost)}
              </div>
              <div className="metric-strip-meta">Pending or In Progress</div>
            </div>
          </section>

          <div className="dashboard-columns">
            <section className="panel-outlined">
              <div className="card-header">
                <h3 className="card-title">Purchase &amp; Specifications</h3>
              </div>
              <div className="detail-info-grid">
                <div className="detail-kv">
                  <span className="detail-kv-label">Brand</span>
                  <span className="detail-kv-value">{product.brand}</span>
                </div>
                <div className="detail-kv">
                  <span className="detail-kv-label">Category</span>
                  <span className="detail-kv-value">{product.category}</span>
                </div>
                <div className="detail-kv">
                  <span className="detail-kv-label">Model Number</span>
                  <span className="detail-kv-value">{product.modelNumber || '—'}</span>
                </div>
                <div className="detail-kv">
                  <span className="detail-kv-label">Serial Number</span>
                  <span className="detail-kv-value">{product.serialNumber || '—'}</span>
                </div>
                <div className="detail-kv">
                  <span className="detail-kv-label">Current Condition</span>
                  <span className="detail-kv-value">
                    <StatusBadge label={product.condition} />
                  </span>
                </div>
                <div className="detail-kv">
                  <span className="detail-kv-label">Expected Lifespan</span>
                  <span className="detail-kv-value">
                    {product.expectedLifespan ? `${product.expectedLifespan} years` : 'Not set'}
                  </span>
                </div>
              </div>
              {product.description && (
                <p className="page-header-desc" style={{ marginTop: 'var(--space-4)' }}>
                  {product.description}
                </p>
              )}

              <div
                style={{
                  marginTop: 'var(--space-5)',
                  paddingTop: 'var(--space-4)',
                  borderTop: '1px solid var(--color-border)',
                }}
              >
                <div className="detail-kv-label" style={{ marginBottom: '8px' }}>
                  Visual Condition Indicator
                </div>
                <ConditionMeter condition={product.condition} showNote />
              </div>
            </section>

            <div className="dashboard-stack">
              <section className="card-cream">
                <div className="card-header">
                  <div>
                    <h3 className="card-title">Warranty Coverage</h3>
                    <p className="card-subtitle">{WARRANTY_HONESTY_NOTE}</p>
                  </div>
                  <StatusBadge label={product.warrantyStatus} />
                </div>

                <div className="detail-info-grid">
                  <div className="detail-kv">
                    <span className="detail-kv-label">Warranty Start</span>
                    <span className="detail-kv-value">
                      {product.warrantyStart ? formatDate(product.warrantyStart) : 'Not recorded'}
                    </span>
                  </div>
                  <div className="detail-kv">
                    <span className="detail-kv-label">Warranty End</span>
                    <span className="detail-kv-value">
                      {product.warrantyEnd ? formatDate(product.warrantyEnd) : 'Not recorded'}
                    </span>
                  </div>
                </div>

                {product.warrantyDaysRemaining !== null && (
                  <p className="card-subtitle" style={{ marginTop: 'var(--space-3)' }}>
                    {product.warrantyDaysRemaining >= 0
                      ? `${product.warrantyDaysRemaining} days remaining on your entered coverage.`
                      : `Expired ${Math.abs(product.warrantyDaysRemaining)} days ago.`}
                  </p>
                )}
              </section>

              <section className="card-insight">
                <div className="card-header">
                  <div>
                    <h3 className="card-title">Next Lifecycle Actions</h3>
                    <p className="card-subtitle">{CONDITION_HONESTY_NOTE}</p>
                  </div>
                </div>
                <div className="quick-actions-row">
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => {
                      setTab('repairs');
                      setShowRepairForm(true);
                    }}
                  >
                    <PlusIcon size={14} />
                    <span>Log Repair</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => setTab('condition')}
                  >
                    Update Condition
                  </button>
                  <button
                    type="button"
                    className="btn btn--plum btn--sm"
                    onClick={() => setTab('decision')}
                  >
                    Run Decision Tool
                  </button>
                </div>
              </section>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: REPAIRS */}
      {activeTab === 'repairs' && (
        <>
          <section className="metric-strip metric-strip--3">
            <div className="metric-strip-cell">
              <div className="metric-strip-label">Completed Repair Spend</div>
              <div className="metric-strip-value tabular-nums">
                {formatINR(product.totalRepairCost)}
              </div>
              <div className="metric-strip-meta">{product.completedRepairCount} completed</div>
            </div>
            <div className="metric-strip-cell">
              <div className="metric-strip-label">Upcoming / Pending Cost</div>
              <div className="metric-strip-value tabular-nums">
                {formatINR(product.pendingRepairCost)}
              </div>
              <div className="metric-strip-meta">Excluded from total repair expense</div>
            </div>
            <div className="metric-strip-cell">
              <div className="metric-strip-label">Total Repair Records</div>
              <div className="metric-strip-value tabular-nums">{product.repairCount}</div>
              <div className="metric-strip-meta">All statuses combined</div>
            </div>
          </section>

          <div className="toolbar-meta-row">
            <div className="quick-actions-row">
              {!showRepairForm && (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => {
                    setEditingRepair(null);
                    setRepairFormError('');
                    setShowRepairForm(true);
                  }}
                >
                  <PlusIcon size={16} />
                  <span>Add Repair</span>
                </button>
              )}
            </div>

            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setRepairSortAsc((prev) => !prev)}
            >
              Order: {repairSortAsc ? 'Chronological (Oldest First)' : 'Newest First'}
            </button>
          </div>

          {showRepairForm && (
            <RepairForm
              key={editingRepair?.id || 'new-repair'}
              lockedProductId={product.id}
              initialRepair={editingRepair}
              isSubmitting={isSavingRepair}
              submitError={repairFormError}
              onSave={handleSaveRepair}
              onCancel={() => {
                setShowRepairForm(false);
                setEditingRepair(null);
                setRepairFormError('');
              }}
            />
          )}

          <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
            {repairs.length === 0 ? (
              <div className="empty-state">
                <h3 className="empty-state-title">No repairs logged yet</h3>
                <p className="empty-state-desc">
                  Record completed or upcoming repairs to track true maintenance expenses.
                </p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Issue &amp; Notes</th>
                      <th>Date</th>
                      <th>Service Center</th>
                      <th>Parts Replaced</th>
                      <th>Cost</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {repairs.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <div className="table-primary-cell">{r.issueDescription}</div>
                          {r.notes && <div className="table-secondary-cell">{r.notes}</div>}
                        </td>
                        <td className="tabular-nums">{formatDate(r.repairDate)}</td>
                        <td>{r.serviceCenter || '—'}</td>
                        <td>{r.partsReplaced || '—'}</td>
                        <td className="tabular-nums">{formatINR(r.repairCost)}</td>
                        <td>
                          <StatusBadge label={r.repairStatus} />
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn-icon"
                              aria-label="Edit repair"
                              onClick={() => {
                                setEditingRepair(r);
                                setRepairFormError('');
                                setShowRepairForm(true);
                              }}
                            >
                              <EditIcon />
                            </button>
                            <button
                              type="button"
                              className="btn-icon btn-icon--danger"
                              aria-label="Delete repair"
                              onClick={() => setDeleteRepairTarget(r)}
                            >
                              <TrashIcon />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* TAB 3: CONDITION */}
      {activeTab === 'condition' && (
        <div className="two-col-grid">
          <section className="card-cream">
            <div className="card-header">
              <div>
                <h3 className="card-title">Update Product Condition</h3>
                <p className="card-subtitle">{CONDITION_HONESTY_NOTE}</p>
              </div>
              <StatusBadge label={product.condition} />
            </div>

            <div style={{ marginBottom: 'var(--space-4)' }}>
              <ConditionMeter condition={product.condition} />
            </div>

            {conditionFormError && (
              <div className="auth-alert-error" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
                {conditionFormError}
              </div>
            )}

            <form onSubmit={handleConditionSubmit} className="list-stack">
              <div className="form-field">
                <label htmlFor="cond-select" className="form-label">
                  New Condition
                </label>
                <select
                  id="cond-select"
                  className="form-select"
                  value={nextCondition}
                  onChange={(e) => setNextCondition(e.target.value)}
                >
                  {PRODUCT_CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="cond-date" className="form-label">
                  Update Date
                </label>
                <input
                  id="cond-date"
                  type="date"
                  className="form-input"
                  value={conditionDate}
                  onChange={(e) => setConditionDate(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="cond-notes" className="form-label">
                  Observations / Notes (Optional)
                </label>
                <textarea
                  id="cond-notes"
                  rows={3}
                  placeholder="e.g. Battery drains faster, or screen scratch noticed"
                  className="form-textarea"
                  value={conditionNotes}
                  onChange={(e) => setConditionNotes(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn--primary" disabled={isSavingCondition}>
                {isSavingCondition ? 'Saving...' : 'Save Condition Update'}
              </button>
            </form>
          </section>

          <section className="card-timeline">
            <div className="card-header">
              <div>
                <h3 className="card-title">Condition History</h3>
                <p className="card-subtitle">Newest user-reported entries first</p>
              </div>
            </div>

            {conditionHistory.length === 0 ? (
              <p className="card-subtitle">No condition entries recorded yet.</p>
            ) : (
              <div className="list-stack">
                {conditionHistory.map((entry) => (
                  <div key={entry.id} className="list-row-card">
                    <div>
                      <div className="list-row-title">{formatDate(entry.updatedDate)}</div>
                      <div className="list-row-sub">
                        {entry.notes || 'No additional notes entered.'}
                      </div>
                    </div>
                    <StatusBadge label={entry.condition} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: DECISION TOOL */}
      {activeTab === 'decision' && (
        <div className="dashboard-stack">
          <DecisionPanel
            key={`dec-${product.id}-${product.condition}-${product.repairCount}`}
            initialHistoricalSpend={product.totalRepairCost}
            initialCondition={product.condition}
            initialRepairCount={product.repairCount}
            initialNextRepair={8000}
            initialReplacement={Math.max(1000, Math.round(product.purchasePrice || 35000))}
            initialRemainingLifespan={product.expectedLifespan || ''}
            useRemoteEvaluation
            remoteResult={decisionEvaluation}
            isEvaluating={isEvaluatingDecision}
            isSaving={isSavingDecision}
            evaluationError={decisionError}
            lockProductContext
            onEvaluateChange={handleEvaluateInputsChange}
            onSaveDecision={handleSaveDecision}
          />

          <section className="panel-outlined">
            <div className="card-header">
              <div>
                <h3 className="card-title">Saved Decision History</h3>
                <p className="card-subtitle">
                  Evaluations are only saved when you click Save to History.
                </p>
              </div>
            </div>

            {decisionHistory.length === 0 ? (
              <p className="card-subtitle">No saved decisions for this product yet.</p>
            ) : (
              <div className="list-stack">
                {decisionHistory.map((d) => (
                  <div key={d.id} className="list-row-card">
                    <div>
                      <div className="list-row-title">
                        {d.decision} · {formatDate(d.createdAt)}
                      </div>
                      <div className="list-row-sub">
                        Repair {formatINR(d.estimatedRepairCost)} vs Replacement{' '}
                        {formatINR(d.estimatedReplacementCost)} — {d.decisionReason}
                      </div>
                    </div>
                    <StatusBadge
                      label={
                        d.decision.includes('Replacement')
                          ? 'Consider Replace'
                          : d.decision.includes('Repair')
                            ? 'Repair Favoured'
                            : 'Evaluate Both'
                      }
                      tone={
                        d.decision.includes('Replacement')
                          ? 'warning'
                          : d.decision.includes('Repair')
                            ? 'success'
                            : 'neutral'
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 5: LIFECYCLE */}
      {activeTab === 'lifecycle' && (
        <div className="dashboard-stack">
          <section className="card-dark-gradient">
            <div className="card-header">
              <div>
                <h3 className="card-title">Product Lifecycle Summary</h3>
                <p className="card-subtitle">
                  Aggregated from stored purchase, repair, warranty, and decision records
                </p>
              </div>
              <StatusBadge label={product.warrantyStatus} />
            </div>

            <div className="detail-info-grid">
              <div className="detail-kv" style={{ borderColor: 'var(--color-border-plum)' }}>
                <span className="detail-kv-label" style={{ color: 'var(--color-text-peach)' }}>
                  Purchase Date &amp; Age
                </span>
                <span className="detail-kv-value" style={{ color: 'var(--color-text-inverse)' }}>
                  {formatDate(product.purchaseDate)} ({formatProductAge(product.purchaseDate)})
                </span>
              </div>
              <div className="detail-kv" style={{ borderColor: 'var(--color-border-plum)' }}>
                <span className="detail-kv-label" style={{ color: 'var(--color-text-peach)' }}>
                  Purchase Price
                </span>
                <span
                  className="detail-kv-value tabular-nums"
                  style={{ color: 'var(--color-text-inverse)' }}
                >
                  {formatINR(product.purchasePrice)}
                </span>
              </div>
              <div className="detail-kv" style={{ borderColor: 'var(--color-border-plum)' }}>
                <span className="detail-kv-label" style={{ color: 'var(--color-text-peach)' }}>
                  Completed Repair Spend
                </span>
                <span
                  className="detail-kv-value tabular-nums"
                  style={{ color: 'var(--color-text-inverse)' }}
                >
                  {formatINR(product.totalRepairCost)} ({product.repairCount} repairs logged)
                </span>
              </div>
              <div className="detail-kv" style={{ borderColor: 'var(--color-border-plum)' }}>
                <span className="detail-kv-label" style={{ color: 'var(--color-text-peach)' }}>
                  Latest Replacement Est.
                </span>
                <span
                  className="detail-kv-value tabular-nums"
                  style={{ color: 'var(--color-text-inverse)' }}
                >
                  {product.latestDecision
                    ? formatINR(product.latestDecision.estimatedReplacementCost)
                    : 'Not evaluated yet'}
                </span>
              </div>
            </div>
          </section>

          <section className="card-timeline">
            <div className="card-header">
              <div>
                <h3 className="card-title">Merged Lifecycle Timeline</h3>
                <p className="card-subtitle">
                  Registration, warranty dates, repairs, condition updates, and saved decisions
                  sorted by date
                </p>
              </div>
            </div>
            <Timeline events={timelineEvents} productId={product.id} />
          </section>
        </div>
      )}

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        isOpen={showDeleteProduct}
        title="Delete product?"
        message={`Deleting "${product.productName}" will permanently remove all of its repair logs, condition updates, and saved decisions.`}
        confirmLabel="Delete Product"
        destructive
        onCancel={() => setShowDeleteProduct(false)}
        onConfirm={handleDeleteProduct}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteRepairTarget)}
        title="Delete repair record?"
        message={
          deleteRepairTarget
            ? `Remove "${deleteRepairTarget.issueDescription}" (${formatINR(deleteRepairTarget.repairCost)}) from repair history?`
            : ''
        }
        confirmLabel="Delete Repair"
        destructive
        onCancel={() => setDeleteRepairTarget(null)}
        onConfirm={handleDeleteRepair}
      />
    </AppShell>
  );
}
