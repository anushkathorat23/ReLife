import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EditIcon, PlusIcon, TrashIcon } from '../components/Icons';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { RepairForm } from '../components/RepairForm';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/Toast';
import { api } from '../services/api';
import { REPAIR_STATUSES } from '../utils/constants';
import { formatDate, formatINR } from '../utils/formatters';

export function RepairsPage() {
  const { showToast } = useToast();
  const [refreshTick, setRefreshTick] = useState(0);
  const [productFilter, setProductFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortAsc, setSortAsc] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingRepair, setEditingRepair] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formError, setFormError] = useState('');

  const [products, setProducts] = useState([]);
  const [allRepairs, setAllRepairs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let isCurrent = true;
    setLoadError('');

    async function loadRepairsData() {
      try {
        const productsRes = await api.get('/products');
        if (!isCurrent) return;
        const ownedProducts = productsRes?.products || [];
        setProducts(ownedProducts);

        if (ownedProducts.length === 0) {
          setAllRepairs([]);
          return;
        }

        const repairResponses = await Promise.all(
          ownedProducts.map((p) => api.get(`/products/${p.id}/repairs`))
        );
        if (!isCurrent) return;

        const combined = repairResponses.flatMap((res, index) => {
          const product = ownedProducts[index];
          return (res?.repairs || []).map((repair) => ({
            ...repair,
            productName: product.productName,
            brand: product.brand,
          }));
        });

        combined.sort((a, b) => new Date(b.repairDate) - new Date(a.repairDate));
        setAllRepairs(combined);
      } catch (err) {
        if (!isCurrent) return;
        setLoadError(err.message || 'Unable to load repair records right now.');
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    loadRepairsData();

    return () => {
      isCurrent = false;
    };
  }, [refreshTick]);

  const filteredRepairs = useMemo(() => {
    let list = [...allRepairs];
    if (productFilter !== 'All') {
      list = list.filter((r) => r.productId === productFilter);
    }
    if (statusFilter !== 'All') {
      list = list.filter((r) => r.repairStatus === statusFilter);
    }
    if (sortAsc) {
      list.reverse();
    }
    return list;
  }, [allRepairs, productFilter, statusFilter, sortAsc]);

  const completedTotal = filteredRepairs
    .filter((r) => r.repairStatus === 'Completed')
    .reduce((sum, r) => sum + Number(r.repairCost || 0), 0);

  const pendingTotal = filteredRepairs
    .filter((r) => r.repairStatus !== 'Completed')
    .reduce((sum, r) => sum + Number(r.repairCost || 0), 0);

  async function handleSaveRepair(payload) {
    if (isSaving) return;
    setIsSaving(true);
    setFormError('');

    try {
      if (editingRepair) {
        await api.put(`/repairs/${editingRepair.id}`, payload);
        showToast('Repair record updated.');
      } else {
        await api.post(`/products/${payload.productId}/repairs`, payload);
        showToast('Repair record added.');
      }
      setShowForm(false);
      setEditingRepair(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      const msg = err.errors?.length ? err.errors.join(' ') : err.message || 'Could not save repair.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);

    try {
      await api.delete(`/repairs/${deleteTarget.id}`);
      showToast('Repair record deleted.');
      setDeleteTarget(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      showToast(err.message || 'Could not delete repair.', 'error');
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AppShell
      title="Repairs"
      subtitle="Log, edit, and review maintenance and repair expenses across all products"
    >
      <div className="page-header">
        <div>
          <div className="page-header-eyebrow">Service Ledger</div>
          <h2 className="page-header-title">
            Repair History &amp; Maintenance
          </h2>
          <p className="page-header-desc">
            Completed repairs count toward total repair expense; Pending and In Progress estimates
            are shown separately.
          </p>
        </div>
        {products.length > 0 && !showForm && (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              setEditingRepair(null);
              setFormError('');
              setShowForm(true);
            }}
          >
            <PlusIcon size={16} />
            <span>Add Repair</span>
          </button>
        )}
      </div>

      {/* Horizontal Metric Strip */}
      <section className="metric-strip metric-strip--3">
        <div className="metric-strip-cell">
          <div className="metric-strip-label">Completed Repair Expense</div>
          <div className="metric-strip-value tabular-nums">{formatINR(completedTotal)}</div>
          <div className="metric-strip-meta">Filtered completed repairs</div>
        </div>
        <div className="metric-strip-cell">
          <div className="metric-strip-label">Upcoming / Pending Cost</div>
          <div className="metric-strip-value tabular-nums">{formatINR(pendingTotal)}</div>
          <div className="metric-strip-meta">Pending or In Progress</div>
        </div>
        <div className="metric-strip-cell">
          <div className="metric-strip-label">Recorded Repairs</div>
          <div className="metric-strip-value tabular-nums">{filteredRepairs.length}</div>
          <div className="metric-strip-meta">Out of {allRepairs.length} total records</div>
        </div>
      </section>

      {isLoading ? (
        <section className="card">
          <LoadingSkeleton rows={4} variant="table" />
        </section>
      ) : loadError ? (
        <section className="card-cream">
          <div className="empty-state">
            <h3 className="empty-state-title">Unable to load repairs</h3>
            <p className="empty-state-desc">{loadError}</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setIsLoading(true);
                setRefreshTick((t) => t + 1);
              }}
            >
              Try Again
            </button>
          </div>
        </section>
      ) : products.length === 0 ? (
        <section className="card-cream">
          <div className="empty-state">
            <h3 className="empty-state-title">Register a product before logging repairs</h3>
            <p className="empty-state-desc">
              Every repair record is linked to an owned product in your registry.
            </p>
            <Link to="/products/new" className="btn btn--primary">
              <PlusIcon size={16} />
              <span>Add Product</span>
            </Link>
          </div>
        </section>
      ) : (
        <>
          {showForm && (
            <RepairForm
              key={editingRepair?.id || 'new-repair'}
              products={products}
              initialRepair={editingRepair}
              isSubmitting={isSaving}
              submitError={formError}
              onSave={handleSaveRepair}
              onCancel={() => {
                setShowForm(false);
                setEditingRepair(null);
                setFormError('');
              }}
            />
          )}

          {/* Outlined Filter Bar */}
          <section className="panel-outlined" style={{ marginBottom: 'var(--space-6)' }}>
            <div className="form-grid form-grid--3">
              <div className="form-field">
                <label htmlFor="repair-filter-product" className="form-label">
                  Product
                </label>
                <select
                  id="repair-filter-product"
                  className="form-select"
                  value={productFilter}
                  onChange={(e) => setProductFilter(e.target.value)}
                >
                  <option value="All">All Products</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.productName} ({p.brand})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="repair-filter-status" className="form-label">
                  Status
                </label>
                <select
                  id="repair-filter-status"
                  className="form-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  {REPAIR_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="repair-sort-order" className="form-label">
                  Sort Order
                </label>
                <select
                  id="repair-sort-order"
                  className="form-select"
                  value={sortAsc ? 'asc' : 'desc'}
                  onChange={(e) => setSortAsc(e.target.value === 'asc')}
                >
                  <option value="desc">Newest First (History)</option>
                  <option value="asc">Chronological (Oldest First)</option>
                </select>
              </div>
            </div>
          </section>

          {/* Clean White Table Card */}
          <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
            {filteredRepairs.length === 0 ? (
              <div className="empty-state">
                <h3 className="empty-state-title">No repair records match your filters</h3>
                <p className="empty-state-desc">
                  Add a new repair or clear the product/status filters above.
                </p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Issue &amp; Parts</th>
                      <th>Date</th>
                      <th>Service Center</th>
                      <th>Cost</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRepairs.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <Link
                            to={`/products/${r.productId}?tab=repairs`}
                            className="table-primary-cell"
                          >
                            {r.productName}
                          </Link>
                          <div className="table-secondary-cell">{r.brand}</div>
                        </td>
                        <td>
                          <div className="table-primary-cell">{r.issueDescription}</div>
                          {r.partsReplaced && (
                            <div className="table-secondary-cell">Parts: {r.partsReplaced}</div>
                          )}
                        </td>
                        <td className="tabular-nums">{formatDate(r.repairDate)}</td>
                        <td>{r.serviceCenter || '—'}</td>
                        <td className="tabular-nums">{formatINR(r.repairCost)}</td>
                        <td>
                          <StatusBadge label={r.repairStatus} />
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn-icon"
                              aria-label={`Edit repair for ${r.productName}`}
                              onClick={() => {
                                setEditingRepair(r);
                                setFormError('');
                                setShowForm(true);
                              }}
                            >
                              <EditIcon />
                            </button>
                            <button
                              type="button"
                              className="btn-icon btn-icon--danger"
                              aria-label={`Delete repair for ${r.productName}`}
                              onClick={() => setDeleteTarget(r)}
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

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete repair record?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.issueDescription}" (${formatINR(deleteTarget.repairCost)})?`
            : ''
        }
        confirmLabel="Delete Repair"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AppShell>
  );
}
