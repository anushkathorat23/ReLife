import { Link } from 'react-router-dom';
import { formatDate, formatINR } from '../utils/formatters';
import { EditIcon, EyeIcon, PlusIcon, ProductsIcon, TrashIcon } from './Icons';
import { StatusBadge } from './StatusBadge';

export function ProductTable({
  products = [],
  onDelete,
  emptyTitle = 'No products registered yet',
  emptyMessage = 'Add your first product to track repairs, warranty dates, and replacement decisions.',
}) {
  if (products.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">
          <ProductsIcon size={22} />
        </div>
        <h3 className="empty-state-title">{emptyTitle}</h3>
        <p className="empty-state-desc">{emptyMessage}</p>
        <Link to="/products/new" className="btn btn--primary">
          <PlusIcon size={16} />
          <span>Add Your First Product</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Category</th>
            <th>Product &amp; Brand</th>
            <th>Purchase Date</th>
            <th>Purchase Price</th>
            <th>Condition</th>
            <th>Warranty</th>
            <th style={{ textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <td>
                <StatusBadge label={product.category} tone="plum" showDot={false} />
              </td>
              <td>
                <Link to={`/products/${product.id}`} className="table-primary-cell">
                  {product.productName}
                </Link>
                <div className="table-secondary-cell">
                  {product.brand}
                  {product.totalRepairCost > 0
                    ? ` · Repairs: ${formatINR(product.totalRepairCost)}`
                    : ''}
                </div>
              </td>
              <td className="tabular-nums">{formatDate(product.purchaseDate)}</td>
              <td className="tabular-nums">{formatINR(product.purchasePrice)}</td>
              <td>
                <StatusBadge label={product.condition} />
              </td>
              <td>
                <StatusBadge label={product.warrantyStatus} />
              </td>
              <td>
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
                  {onDelete && (
                    <button
                      type="button"
                      className="btn-icon btn-icon--danger"
                      title="Delete product"
                      aria-label={`Delete ${product.productName}`}
                      onClick={() => onDelete(product)}
                    >
                      <TrashIcon />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
