import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { PlusIcon } from '../components/Icons';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { StatusBadge } from '../components/StatusBadge';
import { Timeline } from '../components/Timeline';
import { api } from '../services/api';
import { formatDate, formatINR, formatProductAge } from '../utils/formatters';

export function LifecyclePage() {
  const [products, setProducts] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [activeProduct, setActiveProduct] = useState(null);
  const [rawTimeline, setRawTimeline] = useState([]);

  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [isLoadingTimeline, setIsLoadingTimeline] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [eventFilter, setEventFilter] = useState('all');
  const [sortAsc, setSortAsc] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    setLoadError('');

    async function loadProducts() {
      try {
        const res = await api.get('/products');
        if (!isCurrent) return;
        const list = res?.products || [];
        setProducts(list);
        if (list.length === 0) {
          setSelectedId('');
          setActiveProduct(null);
          setRawTimeline([]);
        } else {
          setSelectedId((prev) => {
            const target = prev && list.some((p) => p.id === prev) ? prev : list[0].id;
            const matched = list.find((p) => p.id === target) || list[0];
            setActiveProduct(matched);
            return target;
          });
        }
      } catch (err) {
        if (!isCurrent) return;
        setLoadError(err.message || 'Unable to load products for lifecycle timeline.');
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

  useEffect(() => {
    if (!selectedId) return undefined;

    let isCurrent = true;
    setIsLoadingTimeline(true);

    async function loadProductLifecycle() {
      try {
        const res = await api.get(`/products/${selectedId}`);
        if (!isCurrent) return;
        setActiveProduct(res?.product || null);
        setRawTimeline(res?.timeline || []);
      } catch (err) {
        if (!isCurrent) return;
        setLoadError(err.message || 'Unable to load lifecycle timeline.');
      } finally {
        if (isCurrent) {
          setIsLoadingTimeline(false);
        }
      }
    }

    loadProductLifecycle();

    return () => {
      isCurrent = false;
    };
  }, [selectedId]);

  const events = useMemo(() => {
    let list = [...rawTimeline];
    if (eventFilter !== 'all') {
      list = list.filter((e) => e.type === eventFilter);
    }
    if (sortAsc) {
      list.reverse();
    }
    return list;
  }, [rawTimeline, eventFilter, sortAsc]);

  return (
    <AppShell
      title="Lifecycle"
      subtitle="Chronological product summary merging purchase, warranty, repairs, condition, and decisions"
    >
      <div className="page-header">
        <div>
          <div className="page-header-eyebrow">Chronological Ledger</div>
          <h2 className="page-header-title">
            Product Lifecycle Timeline
          </h2>
          <p className="page-header-desc">
            Inspect the complete date-sorted history of any registered product.
          </p>
        </div>
        {activeProduct && (
          <Link to={`/products/${activeProduct.id}`} className="btn btn--secondary">
            Open Product Details
          </Link>
        )}
      </div>

      {isLoadingProducts || (!activeProduct && isLoadingTimeline) ? (
        <LoadingSkeleton rows={3} variant="cards" />
      ) : loadError ? (
        <section className="card-cream">
          <div className="empty-state">
            <h3 className="empty-state-title">Unable to load lifecycle</h3>
            <p className="empty-state-desc">{loadError}</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setIsLoadingProducts(true);
                setRefreshTick((t) => t + 1);
              }}
            >
              Try Again
            </button>
          </div>
        </section>
      ) : !activeProduct ? (
        <section className="card-cream">
          <div className="empty-state">
            <h3 className="empty-state-title">No products registered yet</h3>
            <p className="empty-state-desc">
              Register a product to view its purchase age, repairs, condition updates, and
              decisions on a timeline.
            </p>
            <Link to="/products/new" className="btn btn--primary">
              <PlusIcon size={16} />
              <span>Add Your First Product</span>
            </Link>
          </div>
        </section>
      ) : (
        <>
          <section className="panel-outlined" style={{ marginBottom: 'var(--space-6)' }}>
            <div className="form-grid form-grid--3">
              <div className="form-field">
                <label htmlFor="lifecycle-product-select" className="form-label">
                  Product
                </label>
                <select
                  id="lifecycle-product-select"
                  className="form-select"
                  value={activeProduct.id}
                  onChange={(e) => setSelectedId(e.target.value)}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.productName} ({p.brand})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="lifecycle-event-filter" className="form-label">
                  Event Type
                </label>
                <select
                  id="lifecycle-event-filter"
                  className="form-select"
                  value={eventFilter}
                  onChange={(e) => setEventFilter(e.target.value)}
                >
                  <option value="all">All Events</option>
                  <option value="repair">Repairs</option>
                  <option value="condition">Condition Updates</option>
                  <option value="warranty">Warranty Dates</option>
                  <option value="decision">Saved Decisions</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="lifecycle-sort-order" className="form-label">
                  Sort Order
                </label>
                <select
                  id="lifecycle-sort-order"
                  className="form-select"
                  value={sortAsc ? 'asc' : 'desc'}
                  onChange={(e) => setSortAsc(e.target.value === 'asc')}
                >
                  <option value="desc">Newest First</option>
                  <option value="asc">Chronological (Oldest First)</option>
                </select>
              </div>
            </div>
          </section>

          <section className="metric-strip">
            <div className="metric-strip-cell">
              <div className="metric-strip-label">Product Age</div>
              <div className="metric-strip-value">{formatProductAge(activeProduct.purchaseDate)}</div>
              <div className="metric-strip-meta">
                Purchased {formatDate(activeProduct.purchaseDate)}
              </div>
            </div>
            <div className="metric-strip-cell">
              <div className="metric-strip-label">Purchase Price</div>
              <div className="metric-strip-value tabular-nums">
                {formatINR(activeProduct.purchasePrice)}
              </div>
              <div className="metric-strip-meta">Condition: {activeProduct.condition}</div>
            </div>
            <div className="metric-strip-cell">
              <div className="metric-strip-label">Completed Repairs</div>
              <div className="metric-strip-value tabular-nums">
                {formatINR(activeProduct.totalRepairCost)}
              </div>
              <div className="metric-strip-meta">{activeProduct.repairCount} repairs logged</div>
            </div>
            <div className="metric-strip-cell">
              <div className="metric-strip-label">Latest Replacement Est.</div>
              <div className="metric-strip-value tabular-nums">
                {activeProduct.latestDecision
                  ? formatINR(activeProduct.latestDecision.estimatedReplacementCost)
                  : 'Not set'}
              </div>
              <div className="metric-strip-meta">
                {activeProduct.latestDecision
                  ? activeProduct.latestDecision.decision
                  : 'No saved decision yet'}
              </div>
            </div>
          </section>

          <section className="card-timeline">
            <div className="card-header">
              <div>
                <h3 className="card-title">
                  {activeProduct.productName} — Events ({events.length})
                </h3>
                <p className="card-subtitle">
                  {activeProduct.brand} · Warranty: {activeProduct.warrantyStatus}
                </p>
              </div>
              <StatusBadge label={activeProduct.condition} />
            </div>
            {isLoadingTimeline ? (
              <LoadingSkeleton rows={3} variant="table" />
            ) : (
              <Timeline events={events} productId={activeProduct.id} />
            )}
          </section>
        </>
      )}
    </AppShell>
  );
}
