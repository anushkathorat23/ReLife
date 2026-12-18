const Product = require('../models/Product');
const Repair = require('../models/Repair');
const ConditionHistory = require('../models/ConditionHistory');
const DecisionRecord = require('../models/DecisionRecord');
const {
  DECISION_THRESHOLDS,
  RECOMMENDATION_LABELS,
  WARRANTY_STATUS,
} = require('../utils/constants');
const { enrichProducts } = require('./productController');

/**
 * GET /api/dashboard/stats (Private)
 * Aggregates portfolio metrics, alerts, category expenses, and recent activity
 * strictly scoped to req.userId.
 */
async function getDashboardStats(req, res, next) {
  try {
    const rawProducts = await Product.find({ ownerId: req.userId })
      .sort({ createdAt: -1 })
      .lean();

    const enriched = await enrichProducts(rawProducts, req.userId);

    const [allRepairs, recentConditions, recentDecisions] = await Promise.all([
      Repair.find({ ownerId: req.userId }).sort({ repairDate: -1, createdAt: -1 }).lean(),
      ConditionHistory.find({ ownerId: req.userId })
        .sort({ updatedDate: -1, createdAt: -1 })
        .limit(8)
        .lean(),
      DecisionRecord.find({ ownerId: req.userId }).sort({ createdAt: -1 }).limit(8).lean(),
    ]);

    const totalProducts = enriched.length;
    const totalRepairExpense = enriched.reduce((sum, p) => sum + Number(p.totalRepairCost || 0), 0);

    const activeWarranties = enriched.filter(
      (p) =>
        p.warrantyStatus === WARRANTY_STATUS.ACTIVE ||
        p.warrantyStatus === WARRANTY_STATUS.EXPIRING_SOON
    ).length;

    const expiringSoonProducts = enriched
      .filter((p) => p.warrantyStatus === WARRANTY_STATUS.EXPIRING_SOON)
      .sort((a, b) => a.warrantyDaysRemaining - b.warrantyDaysRemaining);

    const expiredWarranties = enriched.filter(
      (p) => p.warrantyStatus === WARRANTY_STATUS.EXPIRED
    ).length;

    const highRepairProducts = enriched.filter(
      (p) =>
        p.purchasePrice > 0 &&
        p.totalRepairCost >= p.purchasePrice * DECISION_THRESHOLDS.HIGH_EXPENSE_SHARE
    );

    const maintenanceProducts = enriched.filter(
      (p) =>
        p.condition === 'Fair' ||
        p.condition === 'Poor' ||
        p.condition === 'Damaged' ||
        p.hasPendingRepair
    );

    const considerReplacement = enriched.filter(
      (p) => p.latestDecision?.decision === RECOMMENDATION_LABELS.REPLACE
    );

    const recentProducts = [...enriched]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    const productMap = new Map(enriched.map((p) => [p.id, p]));

    // Completed repairs grouped by product category
    const categoryStats = new Map();
    for (const r of allRepairs) {
      if (r.repairStatus !== 'Completed') continue;
      const pid = r.productId.toString();
      const prod = productMap.get(pid);
      const category = prod?.category || 'Other';

      const current = categoryStats.get(category) || {
        category,
        amount: 0,
        repairCount: 0,
        productIds: new Set(),
      };
      current.amount += Number(r.repairCost || 0);
      current.repairCount += 1;
      current.productIds.add(pid);
      categoryStats.set(category, current);
    }

    const expenseByCategory = Array.from(categoryStats.values())
      .map((entry) => ({
        category: entry.category,
        amount: entry.amount,
        repairCount: entry.repairCount,
        productCount: entry.productIds.size,
      }))
      .sort((a, b) => b.amount - a.amount);

    const recentActivity = [
      ...allRepairs.slice(0, 8).map((r) => {
        const pid = r.productId.toString();
        const prod = productMap.get(pid);
        return {
          id: r._id.toString(),
          type: 'repair',
          productId: pid,
          date: r.repairDate,
          title: `${prod?.productName || 'Product'} repair (${r.repairStatus})`,
          detail: r.issueDescription,
        };
      }),
      ...recentConditions.map((c) => {
        const pid = c.productId.toString();
        const prod = productMap.get(pid);
        return {
          id: c._id.toString(),
          type: 'condition',
          productId: pid,
          date: c.updatedDate,
          title: `${prod?.productName || 'Product'} marked ${c.condition}`,
          detail: c.notes || 'User-reported condition update',
        };
      }),
      ...recentDecisions.map((d) => {
        const pid = d.productId.toString();
        const prod = productMap.get(pid);
        return {
          id: d._id.toString(),
          type: 'decision',
          productId: pid,
          date: d.createdAt,
          title: `${prod?.productName || 'Product'} evaluated`,
          detail: d.decision,
        };
      }),
    ]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 8);

    return res.status(200).json({
      success: true,
      stats: {
        totalProducts,
        totalRepairExpense,
        activeWarranties,
        expiredWarranties,
        expiringSoonProducts,
        highRepairProducts,
        maintenanceProducts,
        considerReplacement,
        recentProducts,
        recentActivity,
        expenseByCategory,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboardStats,
};
