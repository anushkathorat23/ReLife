import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useToast } from '../components/Toast';
import { api } from '../services/api';
import {
  CONDITION_HONESTY_NOTE,
  PRODUCT_CATEGORIES,
  PRODUCT_CONDITIONS,
  WARRANTY_HONESTY_NOTE,
} from '../utils/constants';
import { formatInputDate } from '../utils/formatters';

function getTodayInputDate() {
  return formatInputDate(new Date());
}

export function ProductFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);

  const navigate = useNavigate();
  const { showToast } = useToast();

  const [loadedProductName, setLoadedProductName] = useState('');
  const [isLoadingProduct, setIsLoadingProduct] = useState(isEditing);
  const [loadError, setLoadError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [formData, setFormData] = useState(() => ({
    productName: '',
    brand: '',
    category: PRODUCT_CATEGORIES[0],
    modelNumber: '',
    serialNumber: '',
    purchaseDate: getTodayInputDate(),
    purchasePrice: '',
    warrantyStart: '',
    warrantyEnd: '',
    condition: 'Good',
    expectedLifespan: '',
    description: '',
  }));

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isEditing) {
      setIsLoadingProduct(false);
      return undefined;
    }

    let isCurrent = true;
    setIsLoadingProduct(true);
    setLoadError('');

    async function fetchProduct() {
      try {
        const data = await api.get(`/products/${id}`);
        if (!isCurrent) return;
        const p = data?.product;
        if (!p) {
          setLoadError('Product not found.');
          return;
        }
        setLoadedProductName(p.productName || '');
        setFormData({
          productName: p.productName || '',
          brand: p.brand || '',
          category: p.category || PRODUCT_CATEGORIES[0],
          modelNumber: p.modelNumber || '',
          serialNumber: p.serialNumber || '',
          purchaseDate: formatInputDate(p.purchaseDate) || getTodayInputDate(),
          purchasePrice:
            p.purchasePrice !== undefined && p.purchasePrice !== null ? String(p.purchasePrice) : '',
          warrantyStart: formatInputDate(p.warrantyStart) || '',
          warrantyEnd: formatInputDate(p.warrantyEnd) || '',
          condition: p.condition || 'Good',
          expectedLifespan:
            p.expectedLifespan !== null && p.expectedLifespan !== undefined
              ? String(p.expectedLifespan)
              : '',
          description: p.description || '',
        });
      } catch (err) {
        if (!isCurrent) return;
        setLoadError(
          err.message || 'The product you are trying to edit may have been deleted or does not exist.'
        );
      } finally {
        if (isCurrent) {
          setIsLoadingProduct(false);
        }
      }
    }

    fetchProduct();

    return () => {
      isCurrent = false;
    };
  }, [id, isEditing]);

  if (isEditing && isLoadingProduct) {
    return (
      <AppShell title="Edit Product" subtitle="Loading product details...">
        <LoadingSkeleton rows={3} variant="cards" />
      </AppShell>
    );
  }

  if (isEditing && loadError) {
    return (
      <AppShell title="Product Not Found" subtitle="Unable to edit product">
        <div className="card-cream">
          <div className="empty-state">
            <h2 className="empty-state-title">Product not found</h2>
            <p className="empty-state-desc">{loadError}</p>
            <Link to="/products" className="btn btn--primary">
              Back to My Products
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  function updateField(name, value) {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function validate() {
    const nextErrors = {};
    const trimmedName = formData.productName.trim();
    const trimmedBrand = formData.brand.trim();
    const todayStr = getTodayInputDate();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      nextErrors.productName = 'Product name must be between 2 and 100 characters.';
    }
    if (!trimmedBrand) {
      nextErrors.brand = 'Brand is required.';
    }
    if (!PRODUCT_CATEGORIES.includes(formData.category)) {
      nextErrors.category = 'Please choose a valid category.';
    }
    if (!formData.purchaseDate) {
      nextErrors.purchaseDate = 'Purchase date is required.';
    } else if (formData.purchaseDate > todayStr) {
      nextErrors.purchaseDate = 'Purchase date cannot be in the future.';
    }

    const priceNum = Number(formData.purchasePrice);
    if (formData.purchasePrice === '' || !Number.isFinite(priceNum) || priceNum < 0) {
      nextErrors.purchasePrice = 'Purchase price must be ₹0 or higher.';
    }

    if (
      formData.warrantyStart &&
      formData.warrantyEnd &&
      formData.warrantyEnd < formData.warrantyStart
    ) {
      nextErrors.warrantyEnd = 'Warranty end date must not be before warranty start date.';
    }

    if (!PRODUCT_CONDITIONS.includes(formData.condition)) {
      nextErrors.condition = 'Select a valid condition.';
    }

    if (formData.expectedLifespan !== '') {
      const lifeNum = Number(formData.expectedLifespan);
      if (!Number.isFinite(lifeNum) || lifeNum <= 0) {
        nextErrors.expectedLifespan = 'Expected lifespan must be greater than 0 years.';
      }
    }

    if (formData.description.length > 500) {
      nextErrors.description = 'Description cannot exceed 500 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    if (!validate() || isSubmitting) return;

    const payload = {
      productName: formData.productName.trim(),
      brand: formData.brand.trim(),
      category: formData.category,
      modelNumber: formData.modelNumber.trim(),
      serialNumber: formData.serialNumber.trim(),
      purchaseDate: formData.purchaseDate,
      purchasePrice: Number(formData.purchasePrice),
      warrantyStart: formData.warrantyStart || null,
      warrantyEnd: formData.warrantyEnd || null,
      condition: formData.condition,
      expectedLifespan:
        formData.expectedLifespan !== '' ? Number(formData.expectedLifespan) : null,
      description: formData.description.trim(),
    };

    setIsSubmitting(true);
    try {
      if (isEditing) {
        const data = await api.put(`/products/${id}`, payload);
        showToast(`Updated "${data?.product?.productName || payload.productName}".`);
        navigate(`/products/${id}`);
      } else {
        const data = await api.post('/products', payload);
        showToast(`Added "${data?.product?.productName || payload.productName}" to your registry.`);
        navigate('/products');
      }
    } catch (err) {
      setSubmitError(
        err.errors?.length ? err.errors.join(' ') : err.message || 'Could not save product.'
      );
      setIsSubmitting(false);
    }
  }

  return (
    <AppShell
      title={isEditing ? 'Edit Product' : 'Add Product'}
      subtitle={
        isEditing
          ? `Updating ${loadedProductName || 'product'}`
          : 'Register a device, appliance, or piece of furniture'
      }
    >
      <div className="page-header">
        <div>
          <div className="page-header-eyebrow">Product Registration</div>
          <h2 className="page-header-title">
            {isEditing ? `Edit ${loadedProductName || 'Product'}` : 'Register a New Product'}
          </h2>
          <p className="page-header-desc">
            {isEditing
              ? 'Update purchase, warranty, or product details.'
              : 'Saving a new product automatically records its initial condition entry.'}
          </p>
        </div>
        <Link to={isEditing ? `/products/${id}` : '/products'} className="btn btn--secondary">
          Cancel
        </Link>
      </div>

      <div className="form-asymmetric-grid">
        <form onSubmit={handleSubmit} noValidate>
          {submitError && (
            <div className="auth-alert-error" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
              {submitError}
            </div>
          )}
          {/* Section 1: Outlined Identification */}
          <section className="panel-outlined form-section-card">
            <h3 className="form-section-title">1. Product Identification</h3>
            <p className="form-section-sub">Core details used across your inventory and reports.</p>

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="prod-name" className="form-label">
                  Product Name *
                </label>
                <input
                  id="prod-name"
                  type="text"
                  maxLength={100}
                  placeholder="e.g. MacBook Air M2 13-inch"
                  className="form-input"
                  value={formData.productName}
                  onChange={(e) => updateField('productName', e.target.value)}
                  aria-invalid={Boolean(errors.productName)}
                />
                {errors.productName && <span className="form-error">{errors.productName}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="prod-brand" className="form-label">
                  Brand *
                </label>
                <input
                  id="prod-brand"
                  type="text"
                  placeholder="e.g. Apple, Whirlpool, LG"
                  className="form-input"
                  value={formData.brand}
                  onChange={(e) => updateField('brand', e.target.value)}
                  aria-invalid={Boolean(errors.brand)}
                />
                {errors.brand && <span className="form-error">{errors.brand}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="prod-category" className="form-label">
                  Category *
                </label>
                <select
                  id="prod-category"
                  className="form-select"
                  value={formData.category}
                  onChange={(e) => updateField('category', e.target.value)}
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                {errors.category && <span className="form-error">{errors.category}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="prod-model" className="form-label">
                  Model Number
                </label>
                <input
                  id="prod-model"
                  type="text"
                  placeholder="Optional"
                  className="form-input"
                  value={formData.modelNumber}
                  onChange={(e) => updateField('modelNumber', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="prod-serial" className="form-label">
                  Serial Number
                </label>
                <input
                  id="prod-serial"
                  type="text"
                  placeholder="Optional"
                  className="form-input"
                  value={formData.serialNumber}
                  onChange={(e) => updateField('serialNumber', e.target.value)}
                />
              </div>

              <div className="form-field form-field--full">
                <label htmlFor="prod-desc" className="form-label">
                  Notes / Description
                </label>
                <textarea
                  id="prod-desc"
                  rows={3}
                  maxLength={500}
                  placeholder="Optional notes about configuration, usage, or placement"
                  className="form-textarea"
                  value={formData.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  aria-invalid={Boolean(errors.description)}
                />
                <span className="form-hint">{formData.description.length}/500 characters</span>
                {errors.description && <span className="form-error">{errors.description}</span>}
              </div>
            </div>
          </section>

          {/* Section 2: Warm Cream Purchase & Condition */}
          <section className="card-cream form-section-card">
            <h3 className="form-section-title">2. Purchase &amp; Condition</h3>
            <p className="form-section-sub">{CONDITION_HONESTY_NOTE}</p>

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="prod-purchase-date" className="form-label">
                  Purchase Date *
                </label>
                <input
                  id="prod-purchase-date"
                  type="date"
                  max={getTodayInputDate()}
                  className="form-input"
                  value={formData.purchaseDate}
                  onChange={(e) => updateField('purchaseDate', e.target.value)}
                  aria-invalid={Boolean(errors.purchaseDate)}
                />
                {errors.purchaseDate && <span className="form-error">{errors.purchaseDate}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="prod-price" className="form-label">
                  Purchase Price (₹) *
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="e.g. 45000"
                  className="form-input tabular-nums"
                  value={formData.purchasePrice}
                  onChange={(e) => updateField('purchasePrice', e.target.value)}
                  aria-invalid={Boolean(errors.purchasePrice)}
                />
                {errors.purchasePrice && (
                  <span className="form-error">{errors.purchasePrice}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="prod-condition" className="form-label">
                  Current Condition *
                </label>
                <select
                  id="prod-condition"
                  className="form-select"
                  value={formData.condition}
                  onChange={(e) => updateField('condition', e.target.value)}
                >
                  {PRODUCT_CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond}
                    </option>
                  ))}
                </select>
                {errors.condition && <span className="form-error">{errors.condition}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="prod-lifespan" className="form-label">
                  Expected Lifespan (Years)
                </label>
                <input
                  id="prod-lifespan"
                  type="number"
                  min="0.5"
                  step="0.5"
                  placeholder="Optional user estimate (e.g. 5)"
                  className="form-input tabular-nums"
                  value={formData.expectedLifespan}
                  onChange={(e) => updateField('expectedLifespan', e.target.value)}
                  aria-invalid={Boolean(errors.expectedLifespan)}
                />
                {errors.expectedLifespan && (
                  <span className="form-error">{errors.expectedLifespan}</span>
                )}
              </div>
            </div>
          </section>

          {/* Section 3: Outlined Warranty Dates */}
          <section className="panel-outlined form-section-card">
            <h3 className="form-section-title">3. Warranty Coverage (Optional)</h3>
            <p className="form-section-sub">{WARRANTY_HONESTY_NOTE}</p>

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="prod-warranty-start" className="form-label">
                  Warranty Start Date
                </label>
                <input
                  id="prod-warranty-start"
                  type="date"
                  className="form-input"
                  value={formData.warrantyStart}
                  onChange={(e) => updateField('warrantyStart', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="prod-warranty-end" className="form-label">
                  Warranty End Date
                </label>
                <input
                  id="prod-warranty-end"
                  type="date"
                  className="form-input"
                  value={formData.warrantyEnd}
                  onChange={(e) => updateField('warrantyEnd', e.target.value)}
                  aria-invalid={Boolean(errors.warrantyEnd)}
                />
                {errors.warrantyEnd && <span className="form-error">{errors.warrantyEnd}</span>}
              </div>
            </div>
          </section>

          <div className="form-actions-bar">
            <Link to={isEditing ? `/products/${id}` : '/products'} className="btn btn--secondary">
              Cancel
            </Link>
            <button type="submit" className="btn btn--primary btn--lg" disabled={isSubmitting}>
              {isSubmitting
                ? isEditing
                  ? 'Saving Changes...'
                  : 'Registering...'
                : isEditing
                  ? 'Save Changes'
                  : 'Register Product'}
            </button>
          </div>
        </form>

        {/* Right Sticky Editorial Guidance */}
        <aside className="card-dark-gradient">
          <div className="hero-eyebrow" style={{ marginBottom: '6px' }}>
            How These Fields Work
          </div>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '12px' }}>
            Every number serves a transparent rule
          </h3>
          <div className="list-stack" style={{ fontSize: '0.875rem', color: 'var(--color-text-sidebar)' }}>
            <div>
              <strong style={{ color: 'var(--color-text-peach)' }}>Purchase Price:</strong> Flags
              when completed repairs cross 50% of original cost.
            </div>
            <div>
              <strong style={{ color: 'var(--color-text-peach)' }}>Condition:</strong> Self-reported
              by you and weighed in Decision Rules R2 and R3.
            </div>
            <div>
              <strong style={{ color: 'var(--color-text-peach)' }}>Warranty Dates:</strong>{' '}
              Computed dynamically against today&apos;s date for 30-day expiry alerts.
            </div>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
