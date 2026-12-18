// Shared domain constants and transparent decision thresholds (PRD Section 8)

export const PRODUCT_CATEGORIES = [
  'Smartphones',
  'Laptops',
  'Tablets',
  'Home Appliances',
  'Electronics',
  'Furniture',
  'Other',
];

export const PRODUCT_CONDITIONS = [
  'Excellent',
  'Good',
  'Fair',
  'Poor',
  'Damaged',
];

export const REPAIR_STATUSES = ['Pending', 'In Progress', 'Completed'];

export const WARRANTY_STATUS = {
  ACTIVE: 'Active',
  EXPIRING_SOON: 'Expiring Soon',
  EXPIRED: 'Expired',
  NOT_RECORDED: 'Not Recorded',
};

export const DECISION_THRESHOLDS = {
  HIGH_RATIO: 0.75,
  MODERATE_RATIO: 0.4,
  LOW_RATIO: 0.3,
  HIGH_REPAIR_COUNT: 3,
  HIGH_EXPENSE_SHARE: 0.5,
  EXPIRING_SOON_DAYS: 30,
};

export const RECOMMENDATION_LABELS = {
  REPLACE: 'Replacement May Be Worth Considering',
  REPAIR: 'Repair May Be More Economical',
  EVALUATE: 'Both Options Should Be Evaluated',
};

export const DECISION_DISCLAIMER =
  'This guidance is based only on the numbers and condition you entered and simple rules. It does not predict how long a product will last and cannot guarantee the best choice.';

export const CONDITION_HONESTY_NOTE =
  'Condition is reported by you, not measured by ReLife.';

export const WARRANTY_HONESTY_NOTE =
  'Based on the dates you entered. Not verified with the manufacturer.';
