// Shared PRD constants and rule thresholds (PRD Section 8 & Section 11)

const PRODUCT_CATEGORIES = [
  'Smartphones',
  'Laptops',
  'Tablets',
  'Home Appliances',
  'Electronics',
  'Furniture',
  'Other',
];

const PRODUCT_CONDITIONS = ['Excellent', 'Good', 'Fair', 'Poor', 'Damaged'];

const REPAIR_STATUSES = ['Pending', 'In Progress', 'Completed'];

const WARRANTY_STATUS = {
  ACTIVE: 'Active',
  EXPIRING_SOON: 'Expiring Soon',
  EXPIRED: 'Expired',
  NOT_RECORDED: 'Not Recorded',
};

const DECISION_THRESHOLDS = {
  HIGH_RATIO: 0.75,
  MODERATE_RATIO: 0.4,
  LOW_RATIO: 0.3,
  HIGH_REPAIR_COUNT: 3,
  HIGH_EXPENSE_SHARE: 0.5,
  EXPIRING_SOON_DAYS: 30,
};

const RECOMMENDATION_LABELS = {
  REPLACE: 'Replacement May Be Worth Considering',
  REPAIR: 'Repair May Be More Economical',
  EVALUATE: 'Both Options Should Be Evaluated',
};

const DECISION_DISCLAIMER =
  'This guidance is based only on the numbers and condition you entered and simple rules. It does not predict how long a product will last and cannot guarantee the best choice.';

module.exports = {
  PRODUCT_CATEGORIES,
  PRODUCT_CONDITIONS,
  REPAIR_STATUSES,
  WARRANTY_STATUS,
  DECISION_THRESHOLDS,
  RECOMMENDATION_LABELS,
  DECISION_DISCLAIMER,
};
