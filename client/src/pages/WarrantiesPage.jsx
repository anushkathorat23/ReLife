import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { EditIcon, PlusIcon } from '../components/Icons';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { StatusBadge } from '../components/StatusBadge';
import { api } from '../services/api';
import { WARRANTY_HONESTY_NOTE, WARRANTY_STATUS } from '../utils/constants';
import { formatDate } from '../utils/formatters';
import { computeWarrantyInfo } from '../utils/warranty';

function WarrantyGroupSection({
  title,
  subtitle,
  items,
  variantClass = 'panel-outlined',
  emptyText,
}) {
  return (
    <section className={`${variantClass} warranty-group-card`}>
      <div className="card-header">
        <div>
          <h3 className="card-title">
            {title} ({items.length})
          </h3>
          <p className="card-subtitle">{subtitle}</p>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="card-subtitle">{emptyText}</p>
      ) : (
        <div className="list-stack">
          {items.map((p) => (
            <div key={p.id} className="list-row-card">
              <div>
                <Link to={`/products/${p.id}`} className="list-row-title">
                  {p.productName} · {p.brand}
                </Link>
                <div className="list-row-sub">
                  {p.warrantyEnd ? (
                    <>
                      Ends {formatDate(p.warrantyEnd)} ·{' '}
                      {p.warrantyDaysRemaining >= 0
                        ? `${p.warrantyDaysRemaining} days remaining`
                        : `Expired ${Math.abs(p.warrantyDaysRemaining)} days ago`}
                    </>
                  ) : (
                    'No warranty start or end dates recorded'
                  )}
                </div>
              </div>
              <div className="table-actions">
                <StatusBadge label={p.warrantyStatus} />
                <Link
                  to={`/products/${p.id}/edit`}
                  className="btn-icon"
                  title="Edit warranty dates"
                  aria-label={`Edit warranty for ${p.productName}`}
                >
                  <EditIcon />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function WarrantiesPage() {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    setLoadError('');

    async function loadProducts() {
      try {
        const res = await api.get('/products');
        if (!isCurrent) return;
        const items = (res?.products || []).map((p) => {
          const info = computeWarrantyInfo(p.warrantyEnd);
          return {
            ...p,
            warrantyStatus: info.status,
            warrantyDaysRemaining: info.daysRemaining,
          };
        });
        setProducts(items);
      } catch (err) {
        if (!isCurrent) return;
        setLoadError(err.message || 'Unable to load warranty overview.');
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      isCurrent = false;
    };
  }, [refreshTick]);

  const groups = useMemo(() => {
    const expiringSoon = products
      .filter((p) => p.warrantyStatus === WARRANTY_STATUS.EXPIRING_SOON)
      .sort((a, b) => a.warrantyDaysRemaining - b.warrantyDaysRemaining);

    const active = products
      .filter((p) => p.warrantyStatus === WARRANTY_STATUS.ACTIVE)
      .sort((a, b) => a.warrantyDaysRemaining - b.warrantyDaysRemaining);

    const expired = products
      .filter((p) => p.warrantyStatus === WARRANTY_STATUS.EXPIRED)
      .sort((a, b) => b.warrantyDaysRemaining - a.warrantyDaysRemaining);

    const notRecorded = products.filter(
      (p) => p.warrantyStatus === WARRANTY_STATUS.NOT_RECORDED
    );

    return { expiringSoon, active, expired, notRecorded };
  }, [products]);

  return (
    <AppShell title="Warranties" subtitle="Grouped coverage overview computed from today's date">
      <div className="page-header">
        <div>
          <div className="page-header-eyebrow">Coverage Monitor</div>
          <h2 className="page-header-title">
            Warranty Horizon Overview
          </h2>
          <p className="page-header-desc">{WARRANTY_HONESTY_NOTE}</p>
        </div>
        <Link to="/products/new" className="btn btn--primary">
          <PlusIcon size={16} />
          <span>Add Product</span>
        </Link>
      </div>

      {/* Horizontal Metric Strip */}
      <section className="metric-strip">
        <div className="metric-strip-cell">
          <div className="metric-strip-label">Expiring Soon</div>
          <div className="metric-strip-value tabular-nums">{groups.expiringSoon.length}</div>
          <div className="metric-strip-meta">Ending within 30 days</div>
        </div>
        <div className="metric-strip-cell">
          <div className="metric-strip-label">Active Coverage</div>
          <div className="metric-strip-value tabular-nums">{groups.active.length}</div>
          <div className="metric-strip-meta">31+ days remaining</div>
        </div>
        <div className="metric-strip-cell">
          <div className="metric-strip-label">Expired</div>
          <div className="metric-strip-value tabular-nums">{groups.expired.length}</div>
          <div className="metric-strip-meta">End date earlier than today</div>
        </div>
        <div className="metric-strip-cell">
          <div className="metric-strip-label">Not Recorded</div>
          <div className="metric-strip-value tabular-nums">{groups.notRecorded.length}</div>
          <div className="metric-strip-meta">No warranty end date entered</div>
        </div>
      </section>

      {isLoading ? (
        <LoadingSkeleton rows={3} variant="cards" />
      ) : loadError ? (
        <section className="card-cream">
          <div className="empty-state">
            <h3 className="empty-state-title">Unable to load warranties</h3>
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
            <h3 className="empty-state-title">No products to monitor yet</h3>
            <p className="empty-state-desc">
              Add a product with warranty dates to track active and expiring coverage here.
            </p>
            <Link to="/products/new" className="btn btn--primary">
              <PlusIcon size={16} />
              <span>Add Your First Product</span>
            </Link>
          </div>
        </section>
      ) : (
        <>
          <WarrantyGroupSection
            title="Expiring Soon"
            subtitle="Active coverage ending within the next 30 days"
            items={groups.expiringSoon}
            variantClass="card-cream card-cream--warm"
            emptyText="No warranties expiring in the next 30 days."
          />

          <div className="two-col-grid">
            <WarrantyGroupSection
              title="Active"
              subtitle="Warranties with more than 30 days remaining"
              items={groups.active}
              variantClass="card-insight"
              emptyText="No active warranties beyond 30 days."
            />
            <WarrantyGroupSection
              title="Expired"
              subtitle="Warranties whose entered end date has passed"
              items={groups.expired}
              variantClass="panel-outlined"
              emptyText="No expired warranties recorded."
            />
          </div>

          <WarrantyGroupSection
            title="Not Recorded"
            subtitle="Products without entered warranty dates — click edit to add dates"
            items={groups.notRecorded}
            variantClass="panel-outlined"
            emptyText="All products have warranty dates recorded."
          />
        </>
      )}
    </AppShell>
  );
}
