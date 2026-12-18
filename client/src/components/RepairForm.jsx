import { useState } from 'react';
import { REPAIR_STATUSES } from '../utils/constants';
import { formatInputDate } from '../utils/formatters';

function getTodayInputDate() {
  return formatInputDate(new Date());
}

/**
 * Reusable Add / Edit Repair form shared by ProductDetailsPage and RepairsPage.
 */
export function RepairForm({
  products = [],
  lockedProductId = null,
  initialRepair = null,
  isSubmitting = false,
  submitError = '',
  onSave,
  onCancel,
}) {
  const isEditing = Boolean(initialRepair);

  const [productId, setProductId] = useState(
    lockedProductId || initialRepair?.productId || (products[0]?.id ?? '')
  );
  const [issueDescription, setIssueDescription] = useState(
    initialRepair?.issueDescription || ''
  );
  const [repairDate, setRepairDate] = useState(
    formatInputDate(initialRepair?.repairDate) || getTodayInputDate()
  );
  const [repairCost, setRepairCost] = useState(
    initialRepair?.repairCost !== undefined ? String(initialRepair.repairCost) : ''
  );
  const [serviceCenter, setServiceCenter] = useState(initialRepair?.serviceCenter || '');
  const [partsReplaced, setPartsReplaced] = useState(initialRepair?.partsReplaced || '');
  const [repairStatus, setRepairStatus] = useState(
    initialRepair?.repairStatus || 'Completed'
  );
  const [notes, setNotes] = useState(initialRepair?.notes || '');
  const [errors, setErrors] = useState({});

  function validate() {
    const next = {};
    if (!lockedProductId && !productId) {
      next.productId = 'Select a product.';
    }
    if (!issueDescription.trim()) {
      next.issueDescription = 'Issue description is required.';
    } else if (issueDescription.trim().length > 300) {
      next.issueDescription = 'Issue description cannot exceed 300 characters.';
    }
    if (!repairDate) {
      next.repairDate = 'Repair date is required.';
    }
    const costNum = Number(repairCost);
    if (repairCost === '' || !Number.isFinite(costNum) || costNum < 0) {
      next.repairCost = 'Repair cost must be ₹0 or higher.';
    }
    if (!REPAIR_STATUSES.includes(repairStatus)) {
      next.repairStatus = 'Select a valid status.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting || !validate()) return;

    onSave({
      productId: lockedProductId || productId,
      issueDescription: issueDescription.trim(),
      repairDate,
      repairCost: Number(repairCost),
      serviceCenter: serviceCenter.trim(),
      partsReplaced: partsReplaced.trim(),
      repairStatus,
      notes: notes.trim(),
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card-cream" style={{ marginBottom: 'var(--space-5)' }}>
      <div className="card-header">
        <div>
          <h3 className="card-title">{isEditing ? 'Edit Repair Record' : 'Log a Repair'}</h3>
          <p className="card-subtitle">
            Only repairs marked Completed count toward Total Repair Expense. Pending and In Progress
            costs appear separately.
          </p>
        </div>
      </div>

      {submitError && (
        <div className="auth-alert-error" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
          {submitError}
        </div>
      )}

      <div className="form-grid">
        {!lockedProductId && (
          <div className="form-field form-field--full">
            <label htmlFor="repair-product" className="form-label">
              Product *
            </label>
            <select
              id="repair-product"
              className="form-select"
              value={productId}
              disabled={isEditing}
              onChange={(e) => setProductId(e.target.value)}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.productName} ({p.brand})
                </option>
              ))}
            </select>
            {errors.productId && <span className="form-error">{errors.productId}</span>}
          </div>
        )}

        <div className="form-field form-field--full">
          <label htmlFor="repair-issue" className="form-label">
            Issue Description *
          </label>
          <input
            id="repair-issue"
            type="text"
            maxLength={300}
            placeholder="e.g. Battery replacement or cooling coil leak fix"
            className="form-input"
            value={issueDescription}
            onChange={(e) => setIssueDescription(e.target.value)}
            aria-invalid={Boolean(errors.issueDescription)}
          />
          {errors.issueDescription && <span className="form-error">{errors.issueDescription}</span>}
        </div>

        <div className="form-field">
          <label htmlFor="repair-date" className="form-label">
            Repair Date *
          </label>
          <input
            id="repair-date"
            type="date"
            className="form-input"
            value={repairDate}
            onChange={(e) => setRepairDate(e.target.value)}
            aria-invalid={Boolean(errors.repairDate)}
          />
          {errors.repairDate && <span className="form-error">{errors.repairDate}</span>}
        </div>

        <div className="form-field">
          <label htmlFor="repair-cost" className="form-label">
            Repair Cost (₹) *
          </label>
          <input
            id="repair-cost"
            type="number"
            min="0"
            step="1"
            placeholder="e.g. 4500"
            className="form-input tabular-nums"
            value={repairCost}
            onChange={(e) => setRepairCost(e.target.value)}
            aria-invalid={Boolean(errors.repairCost)}
          />
          {errors.repairCost && <span className="form-error">{errors.repairCost}</span>}
        </div>

        <div className="form-field">
          <label htmlFor="repair-status" className="form-label">
            Status *
          </label>
          <select
            id="repair-status"
            className="form-select"
            value={repairStatus}
            onChange={(e) => setRepairStatus(e.target.value)}
          >
            {REPAIR_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="repair-center" className="form-label">
            Service Center
          </label>
          <input
            id="repair-center"
            type="text"
            placeholder="Optional"
            className="form-input"
            value={serviceCenter}
            onChange={(e) => setServiceCenter(e.target.value)}
          />
        </div>

        <div className="form-field form-field--full">
          <label htmlFor="repair-parts" className="form-label">
            Parts Replaced
          </label>
          <input
            id="repair-parts"
            type="text"
            placeholder="Optional (e.g. USB-C assembly, compressor relay)"
            className="form-input"
            value={partsReplaced}
            onChange={(e) => setPartsReplaced(e.target.value)}
          />
        </div>

        <div className="form-field form-field--full">
          <label htmlFor="repair-notes" className="form-label">
            Notes
          </label>
          <textarea
            id="repair-notes"
            rows={2}
            placeholder="Optional service notes"
            className="form-textarea"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </div>

      <div className="form-actions-bar" style={{ marginTop: 'var(--space-4)' }}>
        <button type="button" className="btn btn--secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : isEditing ? 'Save Repair Changes' : 'Add Repair'}
        </button>
      </div>
    </form>
  );
}
