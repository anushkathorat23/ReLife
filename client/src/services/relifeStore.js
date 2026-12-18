import {
  SAMPLE_CONDITION_HISTORIES,
  SAMPLE_DECISIONS,
  SAMPLE_PRODUCTS,
  SAMPLE_REPAIRS,
  SAMPLE_USER,
} from '../data/sampleData';
import { DECISION_THRESHOLDS, RECOMMENDATION_LABELS, WARRANTY_STATUS } from '../utils/constants';
import { computeWarrantyInfo } from '../utils/warranty';

const STORAGE_KEY = 'relife_demo_store_v1';
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function getInitialState() {
  return {
    user: clone(SAMPLE_USER),
    products: clone(SAMPLE_PRODUCTS),
    repairs: clone(SAMPLE_REPAIRS),
    conditionHistories: clone(SAMPLE_CONDITION_HISTORIES),
    decisions: clone(SAMPLE_DECISIONS),
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getInitialState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return getInitialState();
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
  notifyListeners();
}

function generateId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function enrichProduct(product, state) {
  const productRepairs = state.repairs.filter((r) => r.productId === product.id);
  const completedRepairs = productRepairs.filter((r) => r.repairStatus === 'Completed');
  const pendingRepairs = productRepairs.filter((r) => r.repairStatus !== 'Completed');

  const totalRepairCost = completedRepairs.reduce((sum, r) => sum + Number(r.repairCost || 0), 0);
  const pendingRepairCost = pendingRepairs.reduce((sum, r) => sum + Number(r.repairCost || 0), 0);
  const warrantyInfo = computeWarrantyInfo(product.warrantyEnd);

  const productDecisions = state.decisions
    .filter((d) => d.productId === product.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return {
    ...product,
    totalRepairCost,
    pendingRepairCost,
    repairCount: productRepairs.length,
    completedRepairCount: completedRepairs.length,
    hasPendingRepair: pendingRepairs.length > 0,
    warrantyStatus: warrantyInfo.status,
    warrantyDaysRemaining: warrantyInfo.daysRemaining,
    latestDecision: productDecisions[0] || null,
  };
}

/**
 * Clean client-side data service layer.
 * Every method mirrors the future Express REST API so UI components remain decoupled.
 */
export const relifeStore = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  getUser() {
    return loadState().user;
  },

  updateUser(updates) {
    const state = loadState();
    state.user = { ...state.user, ...updates };
    saveState(state);
    return state.user;
  },

  getProducts(filters = {}) {
    const state = loadState();
    let list = state.products.map((p) => enrichProduct(p, state));

    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.productName.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.modelNumber && p.modelNumber.toLowerCase().includes(q))
      );
    }

    if (filters.category && filters.category !== 'All') {
      list = list.filter((p) => p.category === filters.category);
    }

    if (filters.condition && filters.condition !== 'All') {
      list = list.filter((p) => p.condition === filters.condition);
    }

    if (filters.warranty && filters.warranty !== 'All') {
      list = list.filter((p) => p.warrantyStatus === filters.warranty);
    }

    const sortBy = filters.sort || 'newest';
    const order = filters.order === 'asc' ? 1 : -1;

    list.sort((a, b) => {
      if (sortBy === 'repairCost') {
        return (a.totalRepairCost - b.totalRepairCost) * order;
      }
      if (sortBy === 'purchaseDate') {
        return (new Date(a.purchaseDate) - new Date(b.purchaseDate)) * order;
      }
      if (sortBy === 'name') {
        return a.productName.localeCompare(b.productName) * order;
      }
      return (new Date(b.createdAt) - new Date(a.createdAt));
    });

    return list;
  },

  getProductById(id) {
    const state = loadState();
    const product = state.products.find((p) => p.id === id);
    if (!product) return null;
    return enrichProduct(product, state);
  },

  createProduct(payload) {
    const state = loadState();
    const now = new Date().toISOString().slice(0, 10);
    const newProduct = {
      id: generateId('prod'),
      ownerId: state.user.id,
      ...payload,
      purchasePrice: Number(payload.purchasePrice) || 0,
      expectedLifespan: payload.expectedLifespan ? Number(payload.expectedLifespan) : null,
      createdAt: now,
    };

    state.products.unshift(newProduct);
    // PRD Module 3: Saving a new product creates the first condition-history entry automatically
    state.conditionHistories.unshift({
      id: generateId('cond'),
      ownerId: state.user.id,
      productId: newProduct.id,
      condition: newProduct.condition,
      updatedDate: now,
      notes: 'Initial condition recorded at registration.',
    });

    saveState(state);
    return enrichProduct(newProduct, state);
  },

  updateProduct(id, updates) {
    const state = loadState();
    const index = state.products.findIndex((p) => p.id === id);
    if (index === -1) return null;

    state.products[index] = {
      ...state.products[index],
      ...updates,
      purchasePrice:
        updates.purchasePrice !== undefined
          ? Number(updates.purchasePrice)
          : state.products[index].purchasePrice,
    };

    saveState(state);
    return enrichProduct(state.products[index], state);
  },

  deleteProduct(id) {
    const state = loadState();
    state.products = state.products.filter((p) => p.id !== id);
    state.repairs = state.repairs.filter((r) => r.productId !== id);
    state.conditionHistories = state.conditionHistories.filter((c) => c.productId !== id);
    state.decisions = state.decisions.filter((d) => d.productId !== id);
    saveState(state);
  },

  getAllRepairs() {
    const state = loadState();
    const productMap = new Map(state.products.map((p) => [p.id, p]));
    return state.repairs
      .map((r) => ({
        ...r,
        productName: productMap.get(r.productId)?.productName || 'Unknown Product',
        brand: productMap.get(r.productId)?.brand || '',
      }))
      .sort((a, b) => new Date(b.repairDate) - new Date(a.repairDate));
  },

  getProductRepairs(productId) {
    const state = loadState();
    return state.repairs
      .filter((r) => r.productId === productId)
      .sort((a, b) => new Date(b.repairDate) - new Date(a.repairDate));
  },

  createRepair(productId, payload) {
    const state = loadState();
    const repair = {
      id: generateId('rep'),
      ownerId: state.user.id,
      productId,
      ...payload,
      repairCost: Number(payload.repairCost) || 0,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    state.repairs.unshift(repair);
    saveState(state);
    return repair;
  },

  updateRepair(repairId, updates) {
    const state = loadState();
    const index = state.repairs.findIndex((r) => r.id === repairId);
    if (index === -1) return null;
    state.repairs[index] = {
      ...state.repairs[index],
      ...updates,
      repairCost:
        updates.repairCost !== undefined
          ? Number(updates.repairCost) || 0
          : state.repairs[index].repairCost,
    };
    saveState(state);
    return state.repairs[index];
  },

  deleteRepair(repairId) {
    const state = loadState();
    state.repairs = state.repairs.filter((r) => r.id !== repairId);
    saveState(state);
  },

  getConditionHistory(productId) {
    const state = loadState();
    return state.conditionHistories
      .filter((c) => c.productId === productId)
      .sort((a, b) => new Date(b.updatedDate) - new Date(a.updatedDate));
  },

  addConditionUpdate(productId, { condition, notes, updatedDate }) {
    const state = loadState();
    const prodIndex = state.products.findIndex((p) => p.id === productId);
    if (prodIndex === -1) return null;

    const entry = {
      id: generateId('cond'),
      ownerId: state.user.id,
      productId,
      condition,
      updatedDate: updatedDate || new Date().toISOString().slice(0, 10),
      notes: notes || '',
    };

    state.conditionHistories.unshift(entry);
    state.products[prodIndex].condition = condition;
    saveState(state);
    return entry;
  },

  getDecisionHistory(productId) {
    const state = loadState();
    return state.decisions
      .filter((d) => d.productId === productId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  saveDecision(productId, { estimatedRepairCost, estimatedReplacementCost, decision, decisionReason }) {
    const state = loadState();
    const record = {
      id: generateId('dec'),
      ownerId: state.user.id,
      productId,
      estimatedRepairCost: Number(estimatedRepairCost),
      estimatedReplacementCost: Number(estimatedReplacementCost),
      decision,
      decisionReason,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    state.decisions.unshift(record);
    saveState(state);
    return record;
  },

  getProductTimeline(productId) {
    const state = loadState();
    const product = state.products.find((p) => p.id === productId);
    if (!product) return [];

    const events = [
      {
        id: `reg-${product.id}`,
        type: 'registration',
        title: `Registered ${product.productName}`,
        date: product.purchaseDate,
        description: `Purchased from ${product.brand} for ₹${Number(product.purchasePrice).toLocaleString('en-IN')}.`,
      },
    ];

    if (product.warrantyStart) {
      events.push({
        id: `wstart-${product.id}`,
        type: 'warranty',
        title: 'Warranty coverage started',
        date: product.warrantyStart,
        description: 'User-recorded manufacturer or extended warranty start date.',
      });
    }

    if (product.warrantyEnd) {
      events.push({
        id: `wend-${product.id}`,
        type: 'warranty',
        title: 'Warranty end date',
        date: product.warrantyEnd,
        description: 'User-recorded warranty expiration date.',
      });
    }

    state.repairs
      .filter((r) => r.productId === productId)
      .forEach((r) => {
        events.push({
          id: r.id,
          type: 'repair',
          title: `Repair (${r.repairStatus}): ${r.issueDescription}`,
          date: r.repairDate,
          description: `Cost ₹${Number(r.repairCost).toLocaleString('en-IN')}${
            r.serviceCenter ? ` · ${r.serviceCenter}` : ''
          }`,
        });
      });

    state.conditionHistories
      .filter((c) => c.productId === productId)
      .forEach((c) => {
        events.push({
          id: c.id,
          type: 'condition',
          title: `Condition updated to ${c.condition}`,
          date: c.updatedDate,
          description: c.notes || 'Condition recorded by user.',
        });
      });

    state.decisions
      .filter((d) => d.productId === productId)
      .forEach((d) => {
        events.push({
          id: d.id,
          type: 'decision',
          title: `Decision saved: ${d.decision}`,
          date: d.createdAt,
          description: d.decisionReason,
        });
      });

    return events.sort((a, b) => new Date(b.date) - new Date(a.date));
  },

  getDashboardStats() {
    const state = loadState();
    const enriched = state.products.map((p) => enrichProduct(p, state));

    const totalProducts = enriched.length;
    const totalRepairExpense = enriched.reduce((sum, p) => sum + p.totalRepairCost, 0);
    const activeWarranties = enriched.filter(
      (p) =>
        p.warrantyStatus === WARRANTY_STATUS.ACTIVE ||
        p.warrantyStatus === WARRANTY_STATUS.EXPIRING_SOON
    ).length;
    const expiringSoonProducts = enriched.filter(
      (p) => p.warrantyStatus === WARRANTY_STATUS.EXPIRING_SOON
    );
    const expiredWarranties = enriched.filter(
      (p) => p.warrantyStatus === WARRANTY_STATUS.EXPIRED
    ).length;

    const highRepairProducts = enriched.filter(
      (p) => p.purchasePrice > 0 && p.totalRepairCost >= p.purchasePrice * DECISION_THRESHOLDS.HIGH_EXPENSE_SHARE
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
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);

    const categoryTotals = new Map();
    state.repairs
      .filter((r) => r.repairStatus === 'Completed')
      .forEach((r) => {
        const prod = state.products.find((p) => p.id === r.productId);
        const cat = prod?.category || 'Other';
        categoryTotals.set(cat, (categoryTotals.get(cat) || 0) + Number(r.repairCost || 0));
      });

    const expenseByCategory = Array.from(categoryTotals.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    const productMap = new Map(state.products.map((p) => [p.id, p]));
    const recentActivity = [
      ...state.repairs.map((r) => ({
        id: r.id,
        type: 'repair',
        date: r.repairDate,
        title: `${productMap.get(r.productId)?.productName || 'Product'} repair (${r.repairStatus})`,
        detail: r.issueDescription,
      })),
      ...state.conditionHistories.map((c) => ({
        id: c.id,
        type: 'condition',
        date: c.updatedDate,
        title: `${productMap.get(c.productId)?.productName || 'Product'} marked ${c.condition}`,
        detail: c.notes || 'User-reported condition update',
      })),
      ...state.decisions.map((d) => ({
        id: d.id,
        type: 'decision',
        date: d.createdAt,
        title: `${productMap.get(d.productId)?.productName || 'Product'} evaluated`,
        detail: d.decision,
      })),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 8);

    return {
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
    };
  },

  resetDemoData() {
    const initial = getInitialState();
    saveState(initial);
    return initial;
  },

  startEmptyAccount(userUpdates = {}) {
    const current = loadState();
    const emptyState = {
      user: {
        ...current.user,
        ...userUpdates,
        createdAt: new Date().toISOString().slice(0, 10),
      },
      products: [],
      repairs: [],
      conditionHistories: [],
      decisions: [],
    };
    saveState(emptyState);
    return emptyState;
  },
};
