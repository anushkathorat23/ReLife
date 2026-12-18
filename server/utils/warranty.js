const { DECISION_THRESHOLDS, WARRANTY_STATUS } = require('./constants');

function toStartOfDay(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Computes warranty status dynamically from the user-entered warranty end date.
 * Never stored in MongoDB so status stays accurate for today's date.
 */
function computeWarrantyInfo(warrantyEnd, referenceDate = new Date()) {
  if (!warrantyEnd) {
    return {
      status: WARRANTY_STATUS.NOT_RECORDED,
      daysRemaining: null,
    };
  }

  const end = toStartOfDay(warrantyEnd);
  const today = toStartOfDay(referenceDate);

  if (!end || !today) {
    return {
      status: WARRANTY_STATUS.NOT_RECORDED,
      daysRemaining: null,
    };
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysRemaining = Math.round((end.getTime() - today.getTime()) / msPerDay);

  if (daysRemaining < 0) {
    return {
      status: WARRANTY_STATUS.EXPIRED,
      daysRemaining,
    };
  }

  if (daysRemaining <= DECISION_THRESHOLDS.EXPIRING_SOON_DAYS) {
    return {
      status: WARRANTY_STATUS.EXPIRING_SOON,
      daysRemaining,
    };
  }

  return {
    status: WARRANTY_STATUS.ACTIVE,
    daysRemaining,
  };
}

module.exports = {
  computeWarrantyInfo,
};
