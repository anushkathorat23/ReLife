const {
  DECISION_DISCLAIMER,
  DECISION_THRESHOLDS,
  RECOMMENDATION_LABELS,
} = require('./constants');

function formatINR(value) {
  const amount = Number(value) || 0;
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

/**
 * Pure rule-based Repair vs Replace evaluator (PRD Section 8, Module 7).
 * Rules R1–R6 are evaluated in strict order; the first matching rule wins.
 * Historical repair spending is surfaced separately and never used to justify replacement.
 */
function evaluateRepairVsReplace({
  nextRepairCost,
  replacementCost,
  condition = 'Good',
  repairCount = 0,
  historicalRepairTotal = 0,
  remainingLifespanYears = null,
  replacementLifespanYears = null,
}) {
  if (
    nextRepairCost === '' ||
    nextRepairCost === null ||
    nextRepairCost === undefined ||
    replacementCost === '' ||
    replacementCost === null ||
    replacementCost === undefined
  ) {
    return null;
  }

  const repair = Number(nextRepairCost);
  const replacement = Number(replacementCost);
  const pastTotal = Number(historicalRepairTotal) || 0;
  const count = Number(repairCount) || 0;

  if (!Number.isFinite(repair) || repair < 0 || !Number.isFinite(replacement) || replacement <= 0) {
    return null;
  }

  const ratio = repair / replacement;
  const ratioPercent = Number((ratio * 100).toFixed(1));
  const difference = replacement - repair;

  const hasRemainingLife =
    remainingLifespanYears !== null &&
    remainingLifespanYears !== undefined &&
    remainingLifespanYears !== '' &&
    Number(remainingLifespanYears) > 0;
  const hasReplacementLife =
    replacementLifespanYears !== null &&
    replacementLifespanYears !== undefined &&
    replacementLifespanYears !== '' &&
    Number(replacementLifespanYears) > 0;
  const bothLifespansEntered = hasRemainingLife && hasReplacementLife;

  const repairCostPerYear = bothLifespansEntered
    ? repair / Number(remainingLifespanYears)
    : null;
  const replaceCostPerYear = bothLifespansEntered
    ? replacement / Number(replacementLifespanYears)
    : null;

  const { HIGH_RATIO, MODERATE_RATIO, LOW_RATIO, HIGH_REPAIR_COUNT } = DECISION_THRESHOLDS;

  let ruleCode = 'R6';
  let recommendation = RECOMMENDATION_LABELS.EVALUATE;
  let outcomeTone = 'evaluate';
  let reason = '';

  const pastSpendNote = `Past repairs (${formatINR(pastTotal)}) are already spent and were not used to justify this recommendation.`;

  if (ratio >= HIGH_RATIO) {
    ruleCode = 'R1';
    recommendation = RECOMMENDATION_LABELS.REPLACE;
    outcomeTone = 'replace';
    reason = `The next repair would cost ${ratioPercent}% of a replacement, which reaches the ${HIGH_RATIO * 100}% threshold where replacement may be worth considering. ${pastSpendNote}`;
  } else if (
    (condition === 'Poor' || condition === 'Damaged') &&
    count >= HIGH_REPAIR_COUNT &&
    ratio >= MODERATE_RATIO
  ) {
    ruleCode = 'R2';
    recommendation = RECOMMENDATION_LABELS.REPLACE;
    outcomeTone = 'replace';
    reason = `The product is in ${condition} condition with ${count} recorded repairs, and this repair is ${ratioPercent}% of replacement cost (above ${MODERATE_RATIO * 100}%). ${pastSpendNote}`;
  } else if (ratio <= LOW_RATIO && (condition === 'Excellent' || condition === 'Good')) {
    ruleCode = 'R3';
    recommendation = RECOMMENDATION_LABELS.REPAIR;
    outcomeTone = 'repair';
    reason = `The next repair would cost ${ratioPercent}% of a replacement, and the product is in ${condition} condition, so repair may be financially reasonable. ${pastSpendNote}`;
  } else if (
    bothLifespansEntered &&
    repairCostPerYear <= replaceCostPerYear &&
    ratio < HIGH_RATIO
  ) {
    ruleCode = 'R4';
    recommendation = RECOMMENDATION_LABELS.REPAIR;
    outcomeTone = 'repair';
    reason = `Based on your lifespan estimates, repairing costs ${formatINR(Math.round(repairCostPerYear))}/year compared to ${formatINR(Math.round(replaceCostPerYear))}/year for replacing. ${pastSpendNote}`;
  } else if (bothLifespansEntered && repairCostPerYear > replaceCostPerYear) {
    ruleCode = 'R5';
    recommendation = RECOMMENDATION_LABELS.REPLACE;
    outcomeTone = 'replace';
    reason = `Based on your lifespan estimates, repairing costs ${formatINR(Math.round(repairCostPerYear))}/year compared to ${formatINR(Math.round(replaceCostPerYear))}/year for replacing. ${pastSpendNote}`;
  } else {
    ruleCode = 'R6';
    recommendation = RECOMMENDATION_LABELS.EVALUATE;
    outcomeTone = 'evaluate';
    reason = `The next repair is ${ratioPercent}% of replacement cost with ${condition} condition. Neither option clearly dominates under the standard thresholds, so both options should be weighed carefully. ${pastSpendNote}`;
  }

  return {
    historicalRepairTotal: pastTotal,
    estimatedRepairCost: repair,
    estimatedReplacementCost: replacement,
    nextRepairCost: repair,
    replacementCost: replacement,
    condition,
    repairCount: count,
    ratio,
    ratioPercent,
    difference,
    repairCostPerYear,
    replaceCostPerYear,
    bothLifespansEntered,
    ruleCode,
    recommendation,
    outcomeTone,
    reason,
    disclaimer: DECISION_DISCLAIMER,
  };
}

module.exports = {
  evaluateRepairVsReplace,
};
