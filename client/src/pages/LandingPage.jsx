import { Link, useNavigate } from 'react-router-dom';
import { ExpenseChart } from '../components/ExpenseChart';
import {
  ArrowRightIcon,
  BrandLogoIcon,
  DecisionIcon,
  LifecycleIcon,
  ProductsIcon,
  RepairsIcon,
  WarrantyIcon,
} from '../components/Icons';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { SAMPLE_PRODUCTS, SAMPLE_REPAIRS } from '../data/sampleData';
import '../styles/landing.css';
import { DECISION_DISCLAIMER } from '../utils/constants';
import { evaluateRepairVsReplace } from '../utils/decisionRules';
import { formatDate, formatINR } from '../utils/formatters';
import { computeWarrantyInfo } from '../utils/warranty';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Purchase',
    desc: 'Register your product with purchase date, price in ₹, and optional expected lifespan.',
    icon: <ProductsIcon size={16} />,
  },
  {
    step: '02',
    title: 'Track',
    desc: 'Monitor Active, Expiring Soon (30 days), and Expired warranties in one registry.',
    icon: <WarrantyIcon size={16} />,
  },
  {
    step: '03',
    title: 'Maintain',
    desc: 'Record user-reported condition updates from Excellent down to Fair, Poor, or Damaged.',
    icon: <LifecycleIcon size={16} />,
  },
  {
    step: '04',
    title: 'Repair',
    desc: 'Log completed repairs separately from Pending or In Progress technician quotes.',
    icon: <RepairsIcon size={16} />,
  },
  {
    step: '05',
    title: 'Decide',
    desc: 'Compare next repair estimate against replacement cost using transparent rules R1–R6.',
    icon: <DecisionIcon size={16} />,
  },
];

const PROBLEM_POINTS = [
  {
    num: '01',
    title: 'Scattered receipts & dates',
    desc: 'Purchase invoices, serial numbers, and warranty end dates sit across old emails and drawers.',
  },
  {
    num: '02',
    title: 'Silent repair accumulation',
    desc: 'Small technician bills add up quietly until cumulative repairs exceed half the original price.',
  },
  {
    num: '03',
    title: 'Sunk-cost confusion',
    desc: 'Past spending clouds judgment—making people overpay to fix failing items or discard healthy ones.',
  },
  {
    num: '04',
    title: 'No clear threshold',
    desc: 'Without comparing repair cost against replacement cost side by side, every breakdown feels like guesswork.',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Compute realistic dashboard mockup figures directly from sampleData
  const completedRepairs = SAMPLE_REPAIRS.filter((r) => r.repairStatus === 'Completed');
  const totalRepairExpense = completedRepairs.reduce((sum, r) => sum + r.repairCost, 0);

  const enrichedProducts = SAMPLE_PRODUCTS.map((p) => {
    const warranty = computeWarrantyInfo(p.warrantyEnd);
    const spent = completedRepairs
      .filter((r) => r.productId === p.id)
      .reduce((sum, r) => sum + r.repairCost, 0);
    return { ...p, warrantyStatus: warranty.status, daysRemaining: warranty.daysRemaining, spent };
  });

  const activeWarrantyCount = enrichedProducts.filter(
    (p) => p.warrantyStatus === 'Active' || p.warrantyStatus === 'Expiring Soon'
  ).length;
  const expiredWarrantyCount = enrichedProducts.filter(
    (p) => p.warrantyStatus === 'Expired'
  ).length;
  const expiringSoonProducts = enrichedProducts.filter(
    (p) => p.warrantyStatus === 'Expiring Soon'
  );

  const categoryTotals = new Map();
  completedRepairs.forEach((r) => {
    const prod = SAMPLE_PRODUCTS.find((p) => p.id === r.productId);
    const cat = prod?.category || 'Other';
    categoryTotals.set(cat, (categoryTotals.get(cat) || 0) + r.repairCost);
  });
  const expenseByCategory = Array.from(categoryTotals.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  // Worked Repair vs Replace example (₹8,000 repair vs ₹35,000 replacement)
  const workedExample = evaluateRepairVsReplace({
    nextRepairCost: 8000,
    replacementCost: 35000,
    condition: 'Good',
    repairCount: 2,
    historicalRepairTotal: 15000,
  });

  // Mockup comparison highlight
  const mockupInsight = evaluateRepairVsReplace({
    nextRepairCost: 18500,
    replacementCost: 39000,
    condition: 'Poor',
    repairCount: 3,
    historicalRepairTotal: 21700,
  });

  function handleExploreDashboard() {
    navigate(isAuthenticated ? '/dashboard' : '/login');
  }

  return (
    <div className="landing-page">
      {/* Minimal Navigation Bar */}
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <Link to="/" className="brand-link">
            <div className="brand-mark">
              <BrandLogoIcon size={18} />
            </div>
            <div className="brand-text">
              <span className="brand-name">ReLife</span>
            </div>
          </Link>

          <nav className="lp-nav-links" aria-label="Primary sections">
            <a href="#product">Product</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#features">Features</a>
          </nav>

          <div className="lp-nav-actions">
            {isAuthenticated ? (
              <Link to="/dashboard" className="lp-nav-cta">
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="lp-nav-signin">
                  Sign In
                </Link>
                <Link to="/register" className="lp-nav-cta">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* 1. Immersive Dark Hero + 3. Product Dashboard Showcase */}
        <section className="lp-hero-stage">
          {/* Vertical Architectural Illuminated Background Panels */}
          <div className="lp-architectural-panels" aria-hidden="true">
            <div className="lp-arch-panel" />
            <div className="lp-arch-panel" />
            <div className="lp-arch-panel lp-arch-panel--lit" />
            <div className="lp-arch-panel lp-arch-panel--lit" />
            <div className="lp-arch-panel lp-arch-panel--lit" />
            <div className="lp-arch-panel" />
            <div className="lp-arch-panel" />
          </div>
          <div className="lp-hero-lighting" aria-hidden="true" />

          <div className="landing-container lp-hero-wrap">
            <div className="lp-hero-header">
              {/* Subtle Floating Lifecycle Elements (CSS-only, desktop) */}
              <div className="lp-float-tag lp-float-tag--left" aria-hidden="true">
                <WarrantyIcon size={14} />
                <span>Warranty Horizon · 30d Alert</span>
              </div>
              <div className="lp-float-tag lp-float-tag--right" aria-hidden="true">
                <DecisionIcon size={14} />
                <span>Rule R3 · 22.9% Ratio</span>
              </div>

              <div className="lp-hero-pill">
                <span>Transparent Product Lifecycle Platform</span>
              </div>

              <h1 className="lp-hero-title">
                Repair Smart.
                <br />
                <span className="lp-hero-title-accent">Replace Wisely.</span>
              </h1>

              <p className="lp-hero-subtitle">
                Take control of everything you own. Track repairs, monitor warranties and make
                smarter decisions about what is worth fixing.
              </p>

              <div className="lp-hero-actions">
                <button
                  type="button"
                  className="lp-btn-primary"
                  onClick={handleExploreDashboard}
                >
                  <span>Explore Dashboard</span>
                  <ArrowRightIcon size={16} />
                </button>
                <a href="#how-it-works" className="lp-btn-secondary">
                  See How It Works
                </a>
              </div>
            </div>

            {/* Product Dashboard Showcase Mockup (Non-interactive preview + Explore CTA) */}
            <div id="product" className="lp-showcase-shell">
              <div
                className="lp-mockup-window"
                role="region"
                aria-label="ReLife dashboard preview"
              >
                <div className="lp-mockup-chrome">
                  <div className="lp-chrome-dots" aria-hidden="true">
                    <span className="lp-chrome-dot lp-chrome-dot--coral" />
                    <span className="lp-chrome-dot lp-chrome-dot--amber" />
                    <span className="lp-chrome-dot" />
                  </div>
                  <div className="lp-chrome-url">app.relife / dashboard</div>
                  <span style={{ fontSize: '11px', color: '#a896a3' }}>Sample Workspace</span>
                </div>

                <div className="lp-mockup-body">
                  <aside className="lp-mockup-sidebar" aria-hidden="true">
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          paddingBottom: '12px',
                          marginBottom: '10px',
                          borderBottom: '1px solid rgba(255,255,255,0.08)',
                        }}
                      >
                        <div className="brand-mark" style={{ width: 26, height: 26 }}>
                          <BrandLogoIcon size={14} />
                        </div>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#faf6f0' }}>
                          ReLife
                        </span>
                      </div>
                      <div className="lp-mockup-nav-item is-active">Overview</div>
                      <div className="lp-mockup-nav-item">My Products</div>
                      <div className="lp-mockup-nav-item">Repairs</div>
                      <div className="lp-mockup-nav-item">Warranties</div>
                      <div className="lp-mockup-nav-item">Decision Tool</div>
                      <div className="lp-mockup-nav-item">Lifecycle</div>
                    </div>
                    <div style={{ fontSize: '11px', color: '#bfaebb' }}>
                      Rule-based · Zero AI
                    </div>
                  </aside>

                  <div className="lp-mockup-content">
                    <div className="lp-mockup-header">
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                          Asset Lifecycle Overview
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                          Visual preview using sample household &amp; student product records
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        onClick={handleExploreDashboard}
                      >
                        Explore Dashboard
                      </button>
                    </div>

                    {/* Registered Products, Repair Expenses, Warranties */}
                    <div className="lp-mockup-kpis">
                      <div className="lp-mockup-kpi">
                        <div className="lp-mockup-kpi-label">Registered Products</div>
                        <div className="lp-mockup-kpi-val tabular-nums">
                          {SAMPLE_PRODUCTS.length}
                        </div>
                      </div>
                      <div className="lp-mockup-kpi">
                        <div className="lp-mockup-kpi-label">Completed Repairs</div>
                        <div className="lp-mockup-kpi-val tabular-nums">
                          {formatINR(totalRepairExpense)}
                        </div>
                      </div>
                      <div className="lp-mockup-kpi">
                        <div className="lp-mockup-kpi-label">Active Warranties</div>
                        <div className="lp-mockup-kpi-val tabular-nums">{activeWarrantyCount}</div>
                      </div>
                      <div className="lp-mockup-kpi">
                        <div className="lp-mockup-kpi-label">Expired Coverage</div>
                        <div className="lp-mockup-kpi-val tabular-nums">
                          {expiredWarrantyCount}
                        </div>
                      </div>
                    </div>

                    {/* Expense Overview & Warranty Status */}
                    <div className="lp-mockup-grid">
                      <div className="lp-mockup-panel">
                        <div className="lp-mockup-panel-head">
                          <span>Repair Expenses by Category</span>
                          <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                            Completed only
                          </span>
                        </div>
                        <ExpenseChart data={expenseByCategory} />
                      </div>

                      <div className="lp-mockup-panel lp-mockup-panel--warm">
                        <div className="lp-mockup-panel-head">
                          <span>Warranty Status Alerts</span>
                          <StatusBadge
                            label={`${expiringSoonProducts.length} Expiring Soon`}
                            tone="warning"
                            showDot={false}
                          />
                        </div>
                        <div className="lp-preview-mini-list">
                          {expiringSoonProducts.map((item) => (
                            <div key={item.id} className="lp-mockup-row">
                              <div>
                                <div style={{ fontWeight: 600 }}>{item.productName}</div>
                                <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                                  {item.brand} · {item.daysRemaining} days remaining
                                </div>
                              </div>
                              <StatusBadge label={item.warrantyStatus} />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Repair vs Replace Comparison & Recent Product Activity */}
                    <div className="lp-mockup-grid">
                      <div className="lp-mockup-panel lp-mockup-panel--accent">
                        <div className="lp-mockup-panel-head">
                          <span>Repair vs Replace Comparison</span>
                          <StatusBadge
                            label={`Rule ${mockupInsight.ruleCode}`}
                            tone="warning"
                            showDot={false}
                          />
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '13px', marginBottom: '4px' }}>
                          LG 1.5 Ton Split AC — {mockupInsight.recommendation}
                        </div>
                        <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                          Quote {formatINR(mockupInsight.nextRepairCost)} vs Replacement{' '}
                          {formatINR(mockupInsight.replacementCost)} ({mockupInsight.ratioPercent}%
                          ratio, Poor condition, 3 repairs).
                        </p>
                      </div>

                      <div className="lp-mockup-panel">
                        <div className="lp-mockup-panel-head">
                          <span>Recent Product Activity</span>
                        </div>
                        <div className="lp-preview-mini-list">
                          {SAMPLE_REPAIRS.slice(0, 2).map((rep) => {
                            const prod = SAMPLE_PRODUCTS.find((p) => p.id === rep.productId);
                            return (
                              <div key={rep.id} className="lp-mockup-row">
                                <div>
                                  <div style={{ fontWeight: 600 }}>
                                    {prod?.productName || 'Product'}
                                  </div>
                                  <div
                                    style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}
                                  >
                                    {rep.issueDescription}
                                  </div>
                                </div>
                                <span
                                  className="tabular-nums"
                                  style={{ fontSize: '11px', fontWeight: 600 }}
                                >
                                  {formatDate(rep.repairDate)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* A. The Problem (Warm Cream) */}
        <section id="problem" className="lp-band-cream lp-band-cream--offset">
          <div className="landing-container">
            <div className="lp-section-head">
              <div className="lp-eyebrow">The Problem</div>
              <h2 className="lp-section-title">
                Why repair-or-replace decisions turn into costly guesswork
              </h2>
              <p className="lp-section-lead">
                When a laptop, phone, or home appliance breaks, most people decide without knowing
                how much they have already spent or whether coverage is still active.
              </p>
            </div>

            <div className="lp-problem-grid">
              <div className="lp-problem-dark">
                <div>
                  <StatusBadge label="Why It Happens" tone="warning" showDot={false} />
                  <h3 style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: '14px', marginBottom: '10px' }}>
                    Existing organizers only file receipts—they never help you decide.
                  </h3>
                  <p style={{ color: '#d7c6d1', fontSize: '0.925rem', lineHeight: 1.65 }}>
                    ReLife turns scattered purchase dates, service bills, and warranty windows into
                    a single transparent comparison before you pay at the repair counter.
                  </p>
                </div>
                <div style={{ fontSize: '13px', color: 'var(--lp-amber)', fontWeight: 600 }}>
                  Clear arithmetic · Past spending separated · No AI guesswork
                </div>
              </div>

              <div className="lp-problem-points">
                {PROBLEM_POINTS.map((item) => (
                  <article key={item.num} className="lp-problem-item">
                    <div className="lp-problem-num">{item.num}</div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '6px' }}>
                      {item.title}
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                      {item.desc}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* B. How ReLife Works: Purchase -> Track -> Maintain -> Repair -> Decide */}
        <section id="how-it-works" className="lp-band-charcoal">
          <div className="landing-container">
            <div className="lp-section-head">
              <div className="lp-eyebrow">How ReLife Works</div>
              <h2 className="lp-section-title">
                Purchase → Track → Maintain → Repair → Decide
              </h2>
              <p className="lp-section-lead">
                Five clear lifecycle stages connecting day-one ownership to confident replacement
                timing.
              </p>
            </div>

            <div className="lp-flow-track">
              {WORKFLOW_STEPS.map((item) => (
                <article key={item.step} className="lp-flow-step">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div className="lp-flow-icon" aria-hidden="true">
                      {item.icon}
                    </div>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--lp-amber)' }}>
                      {item.step}
                    </span>
                  </div>
                  <h3 className="lp-flow-title">{item.title}</h3>
                  <p className="lp-flow-desc">{item.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* C. Repair vs Replace Example (₹8,000 vs ₹35,000) */}
        <section className="lp-band-cream">
          <div className="landing-container">
            <div className="lp-section-head">
              <div className="lp-eyebrow">Repair vs Replace Example</div>
              <h2 className="lp-section-title">
                Transparent math before you approve the repair
              </h2>
              <p className="lp-section-lead">
                Past repair spending is shown separately so sunk costs never distort your next
                decision.
              </p>
            </div>

            <div className="lp-compare-panel">
              <div className="lp-compare-costs">
                <div>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      color: 'var(--lp-amber)',
                    }}
                  >
                    Worked Example · Condition: Good
                  </span>
                  <h3 style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: '8px' }}>
                    ₹8,000 repair vs ₹35,000 replacement
                  </h3>
                </div>

                <div className="already-spent-box" style={{ marginBottom: 0 }}>
                  <div>
                    <div className="already-spent-label">Already Spent (Historical)</div>
                    <div className="already-spent-note">
                      Displayed for context, not used to justify replacement
                    </div>
                  </div>
                  <div className="already-spent-amount tabular-nums">
                    {formatINR(workedExample.historicalRepairTotal)}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span>Repair-to-Replacement Ratio</span>
                  <strong className="tabular-nums">{workedExample.ratioPercent}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                  <span>Cost Difference (Replace − Repair)</span>
                  <strong className="tabular-nums">{formatINR(workedExample.difference)}</strong>
                </div>
              </div>

              <div className="lp-compare-card">
                <div className="card-header">
                  <div>
                    <h3 className="card-title">Cost Comparison &amp; Rule Output</h3>
                    <p className="card-subtitle">Evaluated using rules R1–R6 in strict order</p>
                  </div>
                  <Link to="/decision-tool" className="btn btn--secondary btn--sm">
                    Try Decision Tool
                  </Link>
                </div>

                <div className="comparison-visual">
                  <div className="comparison-bar-group">
                    <div className="comparison-bar-head">
                      <span>Next Repair Estimate</span>
                      <span className="tabular-nums">
                        {formatINR(workedExample.nextRepairCost)} ({workedExample.ratioPercent}%)
                      </span>
                    </div>
                    <div className="comparison-track">
                      <div
                        className="comparison-fill--repair"
                        style={{ width: `${Math.round(workedExample.ratio * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="comparison-bar-group">
                    <div className="comparison-bar-head">
                      <span>Replacement Estimate</span>
                      <span className="tabular-nums">{formatINR(workedExample.replacementCost)}</span>
                    </div>
                    <div className="comparison-track">
                      <div className="comparison-fill--replace" style={{ width: '100%' }} />
                    </div>
                  </div>
                </div>

                <div className="decision-result-banner decision-result-banner--repair">
                  <span className="decision-rule-tag">Rule {workedExample.ruleCode} matched</span>
                  <div className="decision-recommendation">{workedExample.recommendation}</div>
                  <p className="decision-reason">{workedExample.reason}</p>
                </div>

                <div className="disclaimer-box">{DECISION_DISCLAIMER}</div>
              </div>
            </div>
          </div>
        </section>

        {/* D. Product Features (Varied Dark, Cream & Compact Panels) */}
        <section id="features" className="lp-band-charcoal">
          <div className="landing-container">
            <div className="lp-section-head">
              <div className="lp-eyebrow">Product Features</div>
              <h2 className="lp-section-title">Everything needed to manage what you own</h2>
            </div>

            <div className="lp-features-bento">
              <article className="lp-feature-gradient">
                <span className="lp-eyebrow" style={{ color: 'var(--lp-amber)' }}>
                  Decision Support
                </span>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '10px' }}>
                  Transparent rules R1–R6 with optional cost-per-year comparison
                </h3>
                <p style={{ color: '#e6d7df', fontSize: '0.925rem', lineHeight: 1.65 }}>
                  Compare repair quotes against replacement cost, inspect optional remaining
                  lifespan vs new replacement lifespan, and save evaluations only when you choose.
                </p>
              </article>

              <article className="lp-feature-cream">
                <div className="card-header">
                  <h3 className="card-title">Dynamic Warranty Grouping</h3>
                  <div className="summary-icon summary-icon--success">
                    <WarrantyIcon />
                  </div>
                </div>
                <p className="page-header-desc">
                  Automatically separates Expiring Soon (within 30 days), Active, Expired, and Not
                  Recorded warranties relative to today&apos;s date.
                </p>
              </article>
            </div>

            <div className="lp-features-row">
              <article className="lp-feature-compact">
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '6px' }}>
                  Completed vs Pending Repairs
                </h3>
                <p className="lp-flow-desc">
                  Total Repair Expense sums Completed repairs only; Pending and In Progress estimates
                  stay cleanly separated.
                </p>
              </article>

              <article className="lp-feature-compact">
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '6px' }}>
                  50% High-Spend Alerts
                </h3>
                <p className="lp-flow-desc">
                  Spots products whose cumulative completed repairs reach 50% or more of original
                  purchase price.
                </p>
              </article>

              <article className="lp-feature-compact">
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '6px' }}>
                  Chronological Lifecycle Feed
                </h3>
                <p className="lp-flow-desc">
                  Merges purchase registration, warranty milestones, repairs, condition logs, and
                  saved decisions in one date-sorted timeline.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* E. Final CTA */}
        <section className="lp-final-cta">
          <div className="landing-container lp-cta-inner">
            <div>
              <h2 className="lp-section-title" style={{ color: 'var(--lp-cream)', marginBottom: '6px' }}>
                Start managing your products with clarity.
              </h2>
              <p style={{ color: '#f1dfe5', maxWidth: 540, fontSize: '0.95rem' }}>
                Create a free personal registry or open the preloaded sample workspace to explore
                every workflow.
              </p>
            </div>
            <div className="page-header-actions">
              <Link to="/register" className="btn btn--secondary btn--lg">
                Get Started
              </Link>
              <button
                type="button"
                className="lp-btn-primary"
                onClick={handleExploreDashboard}
              >
                <span>Explore Dashboard</span>
                <ArrowRightIcon size={16} />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <span style={{ fontWeight: 700, color: '#faf6f0' }}>
            ReLife — Repair Smart. Replace Wisely.
          </span>
          <span>Rule-based lifecycle &amp; decision platform · Transparent math · MERN Stack</span>
        </div>
      </footer>
    </div>
  );
}
