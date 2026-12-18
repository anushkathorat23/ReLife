import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  CategoryIcon,
  CloseIcon,
  EditIcon,
  EyeIcon,
  PlusIcon,
  ProductsIcon,
  SearchIcon,
  TrashIcon,
} from '../components/Icons';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { ProductTable } from '../components/ProductTable';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/Toast';
import { api } from '../services/api';
import {
  DECISION_THRESHOLDS,
  PRODUCT_CATEGORIES,
  PRODUCT_CONDITIONS,
  WARRANTY_STATUS,
} from '../utils/constants';
import { formatDate, formatINR, formatProductAge } from '../utils/formatters';

const SORT_OPTIONS = [
  { value: 'newest-desc', label: 'Newest Added', sort: 'newest', order: 'desc' },
  { value: 'repairCost-desc', label: 'Repair Expense (High to Low)', sort: 'repairCost', order: 'desc' },
  { value: 'repairCost-asc', label: 'Repair Expense (Low to High)', sort: 'repairCost', order: 'asc' },
  { value: 'purchaseDate-desc', label: 'Purchase Date (Newest)', sort: 'purchaseDate', order: 'desc' },
  { value: 'purchaseDate-asc', label: 'Purchase Date (Oldest)', sort: 'purchaseDate', order: 'asc' },
  { value: 'name-asc', label: 'Name (A to Z)', sort: 'name', order: 'asc' },
];

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('search') || '');
  const [category, setCategory] = useState('All');

  useEffect(() => {
    const paramSearch = searchParams.get('search') || '';
    setSearch(paramSearch);
  }, [searchParams]);

  useEffect(() => {
    if (!search.trim()) {
      setDebouncedSearch('');
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [search]);

  const [condition, setCondition] = useState('All');
  const [warranty, setWarranty] = useState('All');
  const [sortOption, setSortOption] = useState('newest-desc');
  const [viewMode, setViewMode] = useState('table');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const [allProducts, setAllProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const selectedSort = SORT_OPTIONS.find((opt) => opt.value === sortOption) || SORT_OPTIONS[0];

  const hasQueryFilters =
    debouncedSearch.trim() !== '' ||
    category !== 'All' ||
    condition !== 'All' ||
    warranty !== 'All' ||
    sortOption !== 'newest-desc';

  useEffect(() => {
    let isCurrent = true;

    async function loadProducts() {
      setLoadError('');
      try {
        const params = new URLSearchParams();
        if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
        if (category !== 'All') params.set('category', category);
        if (condition !== 'All') params.set('condition', condition);
        if (warranty !== 'All') params.set('warranty', warranty);
        params.set('sort', selectedSort.sort);
        params.set('order', selectedSort.order);

        if (!hasQueryFilters) {
          const data = await api.get(`/products?${params.toString()}`);
          if (!isCurrent) return;
          const items = data?.products || [];
          setAllProducts(items);
          setFilteredProducts(items);
        } else {
          const [allData, filteredData] = await Promise.all([
            api.get('/products'),
            api.get(`/products?${params.toString()}`),
          ]);
          if (!isCurrent) return;
          setAllProducts(allData?.products || []);
          setFilteredProducts(filteredData?.products || []);
        }
      } catch (err) {
        if (!isCurrent) return;
        setLoadError(err.message || 'Unable to load products right now.');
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
  }, [debouncedSearch, category, condition, warranty, selectedSort, hasQueryFilters, refreshTick]);

  const totalPurchaseValue = allProducts.reduce((s, p) => s + Number(p.purchasePrice || 0), 0);
  const totalRepairSpend = allProducts.reduce((s, p) => s + Number(p.totalRepairCost || 0), 0);
  const activeWarranties = allProducts.filter(
    (p) =>
      p.warrantyStatus === WARRANTY_STATUS.ACTIVE ||
      p.warrantyStatus === WARRANTY_STATUS.EXPIRING_SOON
  ).length;

  const hasActiveFilters =
    search.trim() !== '' ||
    category !== 'All' ||
    condition !== 'All' ||
    warranty !== 'All' ||
    sortOption !== 'newest-desc';

  function handleSearchChange(value) {
    setSearch(value);
    if (value.trim()) {
      setSearchParams({ search: value }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  }

  function handleResetFilters() {
    setSearch('');
    setCategory('All');
    setCondition('All');
    setWarranty('All');
    setSortOption('newest-desc');
    setSearchParams({}, { replace: true });
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      showToast(`Deleted "${deleteTarget.productName}" and its linked records.`);
      setDeleteTarget(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      showToast(err.message || 'Could not delete product.', 'error');
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AppShell
      title="My Products"
      subtitle="Personal registry of devices, appliances, warranties, and repair totals"
    >
      <div className="page-header">
        <div>
          <div className="page-header-eyebrow">Asset Inventory</div>
          <h2 className="page-header-title">Owned Products &amp; Coverage</h2>
          <p className="page-header-desc">
            Search, filter, and sort your owned products or open any item to log repairs and run
            decisions.
          </p>
        </div>
        <div className="page-header-actions">
          <Link to="/products/new" className="btn btn--primary">
            <PlusIcon size={16} />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {/* Visually Separated Horizontal Metric Strip */}
      <section className="metric-strip" aria-label="Inventory summary strip">
        <div className="metric-strip-cell">
          <div className="metric-strip-label">Registered Items</div>
          <div className="metric-strip-value tabular-nums">{allProducts.length}</div>
          <div className="metric-strip-meta">Showing {filteredProducts.length} matching</div>
        </div>
        <div className="metric-strip-cell">
          <div className="metric-strip-label">Original Value</div>
          <div className="metric-strip-value tabular-nums">{formatINR(totalPurchaseValue)}</div>
          <div className="metric-strip-meta">Combined purchase prices</div>
        </div>
        <div className="metric-strip-cell">
          <div className="metric-strip-label">Completed Repairs</div>
          <div className="metric-strip-value tabular-nums">{formatINR(totalRepairSpend)}</div>
          <div className="metric-strip-meta">Lifetime completed spend</div>
        </div>
        <div className="metric-strip-cell">
          <div className="metric-strip-label">Active Coverage</div>
          <div className="metric-strip-value tabular-nums">{activeWarranties}</div>
          <div className="metric-strip-meta">Active or expiring soon</div>
        </div>
      </section>

      {/* Filter Toolbar */}
      <section className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="filter-toolbar">
          <div className="form-field">
            <label htmlFor="products-search" className="form-label">
              Search
            </label>
            <div style={{ position: 'relative' }}>
              <span className="topbar-search-icon" aria-hidden="true">
                <SearchIcon size={15} />
              </span>
              <input
                id="products-search"
                type="search"
                className="form-input"
                style={{
                  paddingLeft: '34px',
                  borderColor: search.trim() ? 'var(--color-plum-soft)' : undefined,
                  backgroundColor: search.trim() ? 'var(--color-bg-lavender-soft)' : undefined,
                }}
                placeholder="Name, brand, or model..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="filter-category" className="form-label">
              Category
            </label>
            <select
              id="filter-category"
              className="form-select"
              style={{
                borderColor: category !== 'All' ? 'var(--color-plum-soft)' : undefined,
                backgroundColor: category !== 'All' ? 'var(--color-bg-lavender-soft)' : undefined,
              }}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="All">All Categories</option>
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="filter-condition" className="form-label">
              Condition
            </label>
            <select
              id="filter-condition"
              className="form-select"
              style={{
                borderColor: condition !== 'All' ? 'var(--color-plum-soft)' : undefined,
                backgroundColor: condition !== 'All' ? 'var(--color-bg-lavender-soft)' : undefined,
              }}
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
            >
              <option value="All">All Conditions</option>
              {PRODUCT_CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {cond}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="filter-warranty" className="form-label">
              Warranty
            </label>
            <select
              id="filter-warranty"
              className="form-select"
              style={{
                borderColor: warranty !== 'All' ? 'var(--color-plum-soft)' : undefined,
                backgroundColor: warranty !== 'All' ? 'var(--color-bg-lavender-soft)' : undefined,
              }}
              value={warranty}
              onChange={(e) => setWarranty(e.target.value)}
            >
              <option value="All">All Warranties</option>
              {Object.values(WARRANTY_STATUS).map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="sort-products" className="form-label">
              Sort By
            </label>
            <select
              id="sort-products"
              className="form-select"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button type="button" className="btn btn--secondary" onClick={handleResetFilters}>
              Clear
            </button>
          )}
        </div>

        <div className="toolbar-meta-row" style={{ marginBottom: 0 }}>
          <span className="card-subtitle">
            Showing {filteredProducts.length} of {allProducts.length} products
          </span>

          <div className="view-toggle" role="group" aria-label="Product display layout">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'table' ? 'is-active' : ''}`}
              onClick={() => setViewMode('table')}
            >
              Table
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'grid' ? 'is-active' : ''}`}
              onClick={() => setViewMode('grid')}
            >
              Cards
            </button>
          </div>
        </div>

        {/* Interactive Active Filter Chips */}
        {(search.trim() !== '' || category !== 'All' || condition !== 'All' || warranty !== 'All') && (
          <div className="filter-chips-row" aria-label="Active filters">
            {search.trim() !== '' && (
              <button
                type="button"
                className="filter-chip"
                onClick={() => handleSearchChange('')}
                aria-label="Clear search filter"
              >
                <span>Search: {search}</span>
                <CloseIcon size={12} />
              </button>
            )}
            {category !== 'All' && (
              <button
                type="button"
                className="filter-chip"
                onClick={() => setCategory('All')}
                aria-label="Clear category filter"
              >
                <span>Category: {category}</span>
                <CloseIcon size={12} />
              </button>
            )}
            {condition !== 'All' && (
              <button
                type="button"
                className="filter-chip"
                onClick={() => setCondition('All')}
                aria-label="Clear condition filter"
              >
                <span>Condition: {condition}</span>
                <CloseIcon size={12} />
              </button>
            )}
            {warranty !== 'All' && (
              <button
                type="button"
                className="filter-chip"
                onClick={() => setWarranty('All')}
                aria-label="Clear warranty filter"
              >
                <span>Warranty: {warranty}</span>
                <CloseIcon size={12} />
              </button>
            )}
          </div>
        )}
      </section>

      {/* Product List */}
      {isLoading ? (
        <section className="card">
          <LoadingSkeleton rows={4} variant={viewMode === 'table' ? 'table' : 'cards'} />
        </section>
      ) : loadError ? (
        <section className="card-cream">
          <div className="empty-state">
            <h3 className="empty-state-title">Unable to load products</h3>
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
      ) : viewMode === 'table' ? (
        <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <ProductTable
            products={filteredProducts}
            onDelete={(product) => setDeleteTarget(product)}
            emptyTitle={
              allProducts.length === 0 ? 'No products registered yet' : 'No matching products'
            }
            emptyMessage={
              allProducts.length === 0
                ? 'Add your first product to track repairs, warranty dates, and replacement decisions.'
                : 'No products match your current search or filters. Try adjusting or clearing them.'
            }
          />
        </section>
      ) : filteredProducts.length === 0 ? (
        <section className="card-cream">
          <div className="empty-state">
            <div className="empty-state-icon">
              <ProductsIcon size={22} />
            </div>
            <h3 className="empty-state-title">
              {allProducts.length === 0 ? 'No products registered yet' : 'No matching products'}
            </h3>
            <p className="empty-state-desc">
              {allProducts.length === 0
                ? 'Add your first product to track repairs, warranty dates, and replacement decisions.'
                : 'No products match your current search or filters.'}
            </p>
            {allProducts.length === 0 ? (
              <Link to="/products/new" className="btn btn--primary">
                <PlusIcon size={16} />
                <span>Add Your First Product</span>
              </Link>
            ) : (
              <button type="button" className="btn btn--secondary" onClick={handleResetFilters}>
                Clear Filters
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="product-card-grid" aria-label="Product cards">
          {filteredProducts.map((product) => {
            const isHighSpend =
              product.purchasePrice > 0 &&
              product.totalRepairCost >=
                product.purchasePrice * DECISION_THRESHOLDS.HIGH_EXPENSE_SHARE;
            const repairSharePct =
              product.purchasePrice > 0
                ? Math.min(100, Math.round((product.totalRepairCost / product.purchasePrice) * 100))
                : 0;

            return (
              <article
                key={product.id}
                className={`product-item-card ${isHighSpend ? 'product-item-card--flagged' : ''}`}
              >
                <div className="product-item-top">
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', minWidth: 0 }}>
                    <div className="category-thumb">
                      <CategoryIcon category={product.category} size={20} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <Link to={`/products/${product.id}`} className="product-item-title">
                        {product.productName}
                      </Link>
                      <div className="product-item-brand">
                        {product.brand} · {formatProductAge(product.purchaseDate)} old
                      </div>
                    </div>
                  </div>
                  <StatusBadge label={product.category} tone="plum" showDot={false} />
                </div>

                <div className="product-item-stats">
                  <div>
                    <div className="product-item-stat-label">Purchase Price</div>
                    <div className="product-item-stat-val tabular-nums">
                      {formatINR(product.purchasePrice)}
                    </div>
                  </div>
                  <div>
                    <div className="product-item-stat-label">Completed Repairs</div>
                    <div className="product-item-stat-val tabular-nums">
                      {formatINR(product.totalRepairCost)} ({product.completedRepairCount})
                    </div>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '11px',
                        color: 'var(--color-text-muted)',
                        marginBottom: '4px',
                      }}
                    >
                      <span>Repair-to-Purchase Spend</span>
                      <span className="tabular-nums">{repairSharePct}%</span>
                    </div>
                    <div className="db-ratio-mini" style={{ marginTop: 0 }}>
                      <div
                        className="db-ratio-mini-fill"
                        style={{ width: `${repairSharePct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="product-item-badges">
                  <StatusBadge label={product.condition} />
                  <StatusBadge label={product.warrantyStatus} />
                  {isHighSpend && (
                    <StatusBadge label=">= 50% Repair Spend" tone="danger" showDot={false} />
                  )}
                </div>

                <div className="product-item-footer">
                  <span className="table-secondary-cell">
                    Purchased {formatDate(product.purchaseDate)}
                  </span>
                  <div className="table-actions">
                    <Link
                      to={`/products/${product.id}`}
                      className="btn-icon"
                      title="View product details"
                      aria-label={`View ${product.productName}`}
                    >
                      <EyeIcon />
                    </Link>
                    <Link
                      to={`/products/${product.id}/edit`}
                      className="btn-icon"
                      title="Edit product"
                      aria-label={`Edit ${product.productName}`}
                    >
                      <EditIcon />
                    </Link>
                    <button
                      type="button"
                      className="btn-icon btn-icon--danger"
                      title="Delete product"
                      aria-label={`Delete ${product.productName}`}
                      onClick={() => setDeleteTarget(product)}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete product?"
        message={
          deleteTarget
            ? `Removing "${deleteTarget.productName}" will permanently delete its repairs, condition history, and saved decisions.`
            : ''
        }
        confirmLabel="Delete Product"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </AppShell>
  );
}
