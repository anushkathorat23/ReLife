import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import {
  AlertIcon,
  ArrowRightIcon,
  CategoryIcon,
  DecisionIcon,
  PlusIcon,
  ProductsIcon,
  RepairsIcon,
  WarrantyIcon,
} from '../components/Icons';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import '../styles/dashboard.css';
import { formatDate, formatINR } from '../utils/formatters';

const EMPTY_STATS = {
  totalProducts: 0,
  totalRepairExpense: 0,
  activeWarranties: 0,
  expiredWarranties: 0,
  expiringSoonProducts: [],
  highRepairProducts: [],
  maintenanceProducts: [],
  considerReplacement: [],
  recentProducts: [],
  recentActivity: [],
  expenseByCategory: [],
};

export function DashboardPage() {
  const { user } = useAuth();
  const [refreshTick, setRefreshTick] = useState(0);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);

  useEffect(() => {
    let isCurrent = true;
    setLoadError('');

    async function loadDashboardStats() {
      try {
        const res = await api.get('/dashboard/stats');
        if (!isCurrent) return;
        setStats(res?.stats || EMPTY_STATS);
      } catch (err) {
        if (!isCurrent) return;
        setLoadError(err.message || 'Unable to load dashboard statistics.');
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    loadDashboardStats();

    return () => {
      isCurrent = false;
    };
  }, [refreshTick]);

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';
  const maxCategoryAmount =
    stats.expenseByCategory.length > 0
      ? Math.max(...stats.expenseByCategory.map((c) => c.amount), 1)
      : 1;

  const activeCategoryName =
    selectedCategory && stats.expenseByCategory.some((c) => c.category === selectedCategory)
      ? selectedCategory
      : stats.expenseByCategory[0]?.category || null;

  const activeCategoryInfo = activeCategoryName
    ? (() => {
        const entry = stats.expenseByCategory.find((c) => c.category === activeCategoryName);
        const sharePct =
          stats.totalRepairExpense > 0
            ? Math.round(((entry?.amount || 0) / stats.totalRepairExpense) * 100)
            : 0;
        return {
          category: activeCategoryName,
          amount: entry?.amount || 0,
          productCount: entry?.productCount || 0,
          repairCount: entry?.repairCount || 0,
          sharePct,
        };
      })()
    : null;

  const primaryFlaggedProduct = stats.considerReplacement[0] || null;

  return (
    <AppShell
      title="Overview"
      subtitle={`Lifecycle & maintenance workspace · ${user?.name || 'User'}`}
      dashboardStats={stats}
    >
      <div className="db-workspace">
        {/* Top Section: Welcome + 4 Clickable Varied KPI Cards + Lifecycle Pulse */}
        <section className="db-top-grid" aria-label="Welcome summary and portfolio insight">
          <div className="db-welcome-card">
            <div className="db-welcome-top">
              <div>
                <div className="db-welcome-eyebrow">Asset Overview</div>
                <h2 className="db-welcome-title">Welcome back, {firstName}</h2>
                <p className="db-welcome-desc">
                  Track owned products, completed repair spending, and upcoming warranty deadlines
                  from one workspace.
                </p>
              </div>

              <div className="db-welcome-actions">
                <Link to="/products/new" className="btn btn--primary btn--sm">
                  <PlusIcon size={15} />
                  <span>Add Product</span>
                </Link>
                <Link to="/repairs" className="btn btn--secondary btn--sm">
                  <RepairsIcon size={14} />
                  <span>Add Repair</span>
                </Link>
                <Link to="/decision-tool" className="btn btn--ghost btn--sm">
                  <DecisionIcon size={14} />
                  <span>Decision Tool</span>
                </Link>
              </div>
            </div>

            {/* 4 Clickable, Visually Distinct KPI Cards */}
            <div className="db-stats-row" aria-label="Key asset statistics">
              <Link to="/products" className="db-stat db-stat--products">
                <div className="db-stat-head">
                  <span className="db-stat-label">Registered</span>
                  <ProductsIcon size={15} />
                </div>
                <div className="db-stat-val tabular-nums">{stats.totalProducts}</div>
                <div className="db-stat-meta">View all products</div>
              </Link>

              <Link to="/repairs" className="db-stat db-stat--expense">
                <div className="db-stat-head">
                  <span className="db-stat-label">Repair Expense</span>
                  <RepairsIcon size={15} />
                </div>
                <div className="db-stat-val tabular-nums">
                  {formatINR(stats.totalRepairExpense)}
                </div>
                <div className="db-stat-meta">Completed repairs</div>
              </Link>

              <Link to="/warranties" className="db-stat db-stat--active">
                <div className="db-stat-head">
                  <span className="db-stat-label">Active Warranties</span>
                  <WarrantyIcon size={15} />
                </div>
                <div className="db-stat-val tabular-nums">{stats.activeWarranties}</div>
                <div className="db-stat-meta">
                  {stats.expiringSoonProducts.length} expiring &le; 30d
                </div>
              </Link>

              <Link to="/warranties" className="db-stat db-stat--expired">
                <div className="db-stat-head">
                  <span className="db-stat-label">Expired</span>
                  <AlertIcon size={15} />
                </div>
                <div className="db-stat-val tabular-nums">{stats.expiredWarranties}</div>
                <div className="db-stat-meta">Out of coverage</div>
              </Link>
            </div>
          </div>

          {/* Clickable Plum-to-Coral Gradient Insight Panel */}
          <aside className="db-insight-panel" aria-label="Portfolio insight">
            <div className="db-insight-body">
              <span className="db-insight-tag">Lifecycle Pulse</span>
              <h3 className="db-insight-heading">
                {stats.totalProducts === 0
                  ? 'Ready when you register your first item.'
                  : stats.considerReplacement.length > 0
                    ? `${stats.considerReplacement.length} ${
                        stats.considerReplacement.length === 1 ? 'product has' : 'products have'
                      } replacement flagged for review.`
                    : 'Your owned products are within normal repair bounds.'}
              </h3>
              <p className="db-insight-sub">
                {stats.totalProducts === 0
                  ? 'Add a laptop, phone, or appliance to monitor warranty dates and calculate repair-vs-replace ratios.'
                  : `${stats.expiringSoonProducts.length} ${
                      stats.expiringSoonProducts.length === 1 ? 'warranty ends' : 'warranties end'
                    } within 30 days, ${stats.highRepairProducts.length} ${
                      stats.highRepairProducts.length === 1 ? 'item has' : 'items have'
                    } crossed 50% repair spend, and ${stats.maintenanceProducts.length} ${
                      stats.maintenanceProducts.length === 1 ? 'needs' : 'need'
                    } attention.`}
              </p>
            </div>

            <div className="db-insight-footer">
              <span className="db-insight-pill">Rule-based metrics · Zero AI guesses</span>
              <Link
                to={
                  primaryFlaggedProduct
                    ? `/products/${primaryFlaggedProduct.id}?tab=decision`
                    : '/decision-tool'
                }
                className="db-insight-link"
              >
                <span>
                  {primaryFlaggedProduct
                    ? `Review ${primaryFlaggedProduct.brand}`
                    : 'Check a Decision'}
                </span>
                <ArrowRightIcon size={14} />
              </Link>
            </div>
          </aside>
        </section>

        {isLoading ? (
          <LoadingSkeleton rows={3} variant="cards" />
        ) : loadError ? (
          <section className="db-panel-lavender">
            <div className="empty-state">
              <h3 className="empty-state-title">Unable to load dashboard</h3>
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
        ) : stats.totalProducts === 0 ? (
          <section className="db-panel-lavender">
            <div className="empty-state">
              <div className="empty-state-icon">
                <ProductsIcon size={22} />
              </div>
              <h3 className="empty-state-title">Your product registry is empty</h3>
              <p className="empty-state-desc">
                Register your first laptop, smartphone, or appliance to track repairs, warranty
                deadlines, and repair-vs-replace decisions.
              </p>
              <div className="quick-actions-row">
                <Link to="/products/new" className="btn btn--primary">
                  <PlusIcon size={16} />
                  <span>Add Your First Product</span>
                </Link>
              </div>
            </div>
          </section>
        ) : (
          <>
            {/* Row 1: Interactive Repair Expense Overview + Lavender Warranty Alerts */}
            <div className="db-row-expense-warranty">
              <section className="db-panel-white">
                <div className="db-panel-head">
                  <div>
                    <h3 className="db-panel-title">Repair Expense Overview</h3>
                    <p className="db-panel-sub">
                      Click any category bar to inspect repair count and product share
                    </p>
                  </div>
                  <Link to="/repairs" className="db-link-subtle">
                    <span>Repair History</span>
                    <ArrowRightIcon size={13} />
                  </Link>
                </div>

                {stats.expenseByCategory.length === 0 ? (
                  <p className="db-panel-sub">
                    No completed repair expenses recorded yet. Completed repairs will appear here by
                    category.
                  </p>
                ) : (
                  <>
                    <div className="db-expense-total-bar">
                      <span className="db-stat-label">Total Completed Spend</span>
                      <span className="db-stat-val tabular-nums" style={{ fontSize: '1.05rem' }}>
                        {formatINR(stats.totalRepairExpense)}
                      </span>
                    </div>

                    <div className="db-expense-bars" aria-label="Repair expense by category">
                      {stats.expenseByCategory.map((item) => {
                        const widthPct = Math.max(
                          6,
                          Math.round((item.amount / maxCategoryAmount) * 100)
                        );
                        const sharePct =
                          stats.totalRepairExpense > 0
                            ? Math.round((item.amount / stats.totalRepairExpense) * 100)
                            : 0;
                        const isSelected = activeCategoryInfo?.category === item.category;

                        return (
                          <button
                            key={item.category}
                            type="button"
                            className={`db-expense-row ${isSelected ? 'is-selected' : ''}`}
                            onClick={() => setSelectedCategory(item.category)}
                            aria-pressed={isSelected}
                          >
                            <div className="db-expense-meta">
                              <span className="db-expense-cat">{item.category}</span>
                              <span className="db-expense-amt tabular-nums">
                                {formatINR(item.amount)}
                                <span className="db-expense-pct">{sharePct}%</span>
                              </span>
                            </div>
                            <div className="db-expense-track">
                              <div className="db-expense-fill" style={{ width: `${widthPct}%` }} />
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {activeCategoryInfo && (
                      <div className="db-expense-detail-box">
                        <span>
                          <strong>{activeCategoryInfo.category}:</strong>{' '}
                          {activeCategoryInfo.repairCount} completed{' '}
                          {activeCategoryInfo.repairCount === 1 ? 'repair' : 'repairs'} across{' '}
                          {activeCategoryInfo.productCount}{' '}
                          {activeCategoryInfo.productCount === 1 ? 'product' : 'products'} (
                          {activeCategoryInfo.sharePct}% of total spend)
                        </span>
                        <Link to="/repairs" className="db-link-subtle">
                          Inspect Repairs <ArrowRightIcon size={12} />
                        </Link>
                      </div>
                    )}
                  </>
                )}
              </section>

              <section className="db-panel-lavender">
                <div className="db-panel-head">
                  <div>
                    <h3 className="db-panel-title">Warranty Alerts</h3>
                    <p className="db-panel-sub">
                      Expiring within 30 days · Based on entered dates
                    </p>
                  </div>
                  <Link to="/warranties" className="db-link-subtle">
                    <span>All Warranties</span>
                    <ArrowRightIcon size={13} />
                  </Link>
                </div>

                {stats.expiringSoonProducts.length === 0 ? (
                  <p className="db-panel-sub">No warranties expiring in the next 30 days.</p>
                ) : (
                  <div className="db-list">
                    {stats.expiringSoonProducts.map((p) => (
                      <Link key={p.id} to={`/products/${p.id}`} className="db-row-item">
                        <div>
                          <div className="db-row-title">{p.productName}</div>
                          <div className="db-row-sub">
                            {p.brand} · {p.warrantyDaysRemaining} days left (
                            {formatDate(p.warrantyEnd)})
                          </div>
                        </div>
                        <StatusBadge label={p.warrantyStatus} />
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Row 2: Replacement + High Repair + Maintenance | Recent Activity */}
            <div className="db-row-alerts-activity">
              <div className="db-stack">
                <section className="db-panel-decision">
                  <div className="db-panel-head">
                    <div>
                      <h3 className="db-panel-title">Replacement Worth Considering</h3>
                      <p className="db-panel-sub">
                        Latest saved decisions recommending replacement evaluation
                      </p>
                    </div>
                    <Link to="/decision-tool" className="db-link-subtle">
                      <span>Decision Tool</span>
                      <ArrowRightIcon size={13} />
                    </Link>
                  </div>

                  {stats.considerReplacement.length === 0 ? (
                    <p className="db-panel-sub">
                      No products currently flagged for potential replacement.
                    </p>
                  ) : (
                    <div className="db-list">
                      {stats.considerReplacement.map((p) => {
                        const dec = p.latestDecision;
                        const ratioPct =
                          dec && dec.estimatedReplacementCost > 0
                            ? (
                                (dec.estimatedRepairCost / dec.estimatedReplacementCost) *
                                100
                              ).toFixed(1)
                            : null;
                        return (
                          <Link
                            key={p.id}
                            to={`/products/${p.id}?tab=decision`}
                            className="db-row-item"
                          >
                            <div>
                              <div className="db-row-title">{p.productName}</div>
                              <div className="db-row-sub">
                                {dec
                                  ? `Repair ${formatINR(dec.estimatedRepairCost)} vs Replace ${formatINR(
                                      dec.estimatedReplacementCost
                                    )}${ratioPct ? ` (${ratioPct}%)` : ''}`
                                  : `Condition: ${p.condition}`}
                              </div>
                            </div>
                            <StatusBadge label="Consider Replace" tone="warning" />
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="db-panel-outlined">
                  <div className="db-panel-head">
                    <div>
                      <h3 className="db-panel-title">High Repair Expense Products</h3>
                      <p className="db-panel-sub">
                        Completed repairs reaching &ge; 50% of purchase price
                      </p>
                    </div>
                  </div>

                  {stats.highRepairProducts.length === 0 ? (
                    <p className="db-panel-sub">
                      None of your products have crossed 50% of their purchase price in repairs.
                    </p>
                  ) : (
                    <div className="db-list">
                      {stats.highRepairProducts.map((p) => {
                        const share = Math.round((p.totalRepairCost / p.purchasePrice) * 100);
                        return (
                          <Link key={p.id} to={`/products/${p.id}`} className="db-row-item">
                            <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                              <div className="db-row-title">{p.productName}</div>
                              <div className="db-row-sub">
                                {formatINR(p.totalRepairCost)} spent of {formatINR(p.purchasePrice)}
                              </div>
                              <div className="db-ratio-mini" aria-hidden="true">
                                <div
                                  className="db-ratio-mini-fill"
                                  style={{ width: `${Math.min(100, share)}%` }}
                                />
                              </div>
                            </div>
                            <StatusBadge label={`${share}% of Price`} tone="danger" />
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="db-panel-white">
                  <div className="db-panel-head">
                    <div>
                      <h3 className="db-panel-title">Products Needing Maintenance</h3>
                      <p className="db-panel-sub">
                        Fair, Poor, or Damaged condition, or active Pending / In Progress repairs
                      </p>
                    </div>
                  </div>

                  {stats.maintenanceProducts.length === 0 ? (
                    <p className="db-panel-sub">
                      All registered products are in Good or Excellent shape.
                    </p>
                  ) : (
                    <div className="db-list">
                      {stats.maintenanceProducts.map((p) => (
                        <Link key={p.id} to={`/products/${p.id}`} className="db-row-item">
                          <div>
                            <div className="db-row-title">{p.productName}</div>
                            <div className="db-row-sub">
                              {p.brand}
                              {p.hasPendingRepair ? ' · Active repair in progress' : ''}
                            </div>
                          </div>
                          <StatusBadge label={p.condition} />
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <section className="db-panel-timeline">
                <div className="db-panel-head">
                  <div>
                    <h3 className="db-panel-title">Recent Activity</h3>
                    <p className="db-panel-sub">
                      Latest repairs, condition logs, and saved evaluations
                    </p>
                  </div>
                  <Link to="/lifecycle" className="db-link-subtle">
                    <span>Lifecycle</span>
                    <ArrowRightIcon size={13} />
                  </Link>
                </div>

                {stats.recentActivity.length === 0 ? (
                  <p className="db-panel-sub">
                    No recent repairs, condition updates, or decisions yet.
                  </p>
                ) : (
                  <div>
                    {stats.recentActivity.map((item) => (
                      <div key={item.id} className="activity-feed-item">
                        <span
                          className={`activity-dot ${
                            item.type === 'repair'
                              ? 'activity-dot--repair'
                              : item.type === 'decision'
                                ? 'activity-dot--decision'
                                : ''
                          }`}
                          aria-hidden="true"
                        />
                        <div className="activity-feed-body">
                          <div className="activity-feed-head">
                            <span className="db-row-title">{item.title}</span>
                            <span className="activity-feed-date tabular-nums">
                              {formatDate(item.date)}
                            </span>
                          </div>
                          <p className="db-row-sub">{item.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Recently Added Products — Cards with Category Thumbnails & Hierarchy */}
            <section className="db-panel-white">
              <div className="db-panel-head">
                <div>
                  <h3 className="db-panel-title">Recently Added Products</h3>
                  <p className="db-panel-sub">Latest 5 items registered in your inventory</p>
                </div>
                <Link to="/products" className="db-link-subtle">
                  <span>View All Products</span>
                  <ArrowRightIcon size={13} />
                </Link>
              </div>

              <div className="db-recent-grid">
                {stats.recentProducts.map((p) => (
                  <Link key={p.id} to={`/products/${p.id}`} className="db-product-mini-card">
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          marginBottom: '8px',
                        }}
                      >
                        <div className="category-thumb" style={{ width: 34, height: 34 }}>
                          <CategoryIcon category={p.category} size={17} />
                        </div>
                        <span className="db-product-mini-cat">{p.category}</span>
                      </div>
                      <div className="db-product-mini-name">{p.productName}</div>
                      <div className="db-product-mini-brand">
                        {p.brand} · {formatDate(p.purchaseDate)}
                      </div>
                    </div>

                    <div>
                      <div className="product-item-badges" style={{ marginBottom: '8px' }}>
                        <StatusBadge label={p.condition} />
                        <StatusBadge label={p.warrantyStatus} />
                      </div>
                      <div className="db-product-mini-foot">
                        <span className="tabular-nums">{formatINR(p.purchasePrice)}</span>
                        <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                          Repairs {formatINR(p.totalRepairCost)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
