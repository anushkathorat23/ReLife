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
import { formatINR } from '../utils/formatters';
import { computeWarrantyInfo } from '../utils/warranty';

const LIFECYCLE_JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Add What You Own',
    desc: 'Register electronics and appliances with purchase and warranty dates.',
    tag: 'Inventory',
    icon: <ProductsIcon size={20} />,
  },
  {
    step: '02',
    title: 'Track Its Journey',
    desc: 'Log repair expenses, maintenance records, and condition updates.',
    tag: 'Tracking',
    icon: <LifecycleIcon size={20} />,
  },
  {
    step: '03',
    title: 'Make a Smarter Choice',
    desc: 'Compare repair vs. replacement estimates using transparent rules.',
    tag: 'Decision',
    icon: <DecisionIcon size={20} />,
  },
];

const PRODUCT_STORY_STAGES = [
  {
    stage: 'Purchase',
    date: 'Mar 2023',
    status: 'Logged',
    detail: 'Registered at ₹28,500 with invoice & serial number.',
    icon: <ProductsIcon size={16} />,
  },
  {
    stage: 'Warranty',
    date: 'Mar 2025',
    status: 'Tracked',
    detail: '2-year coverage monitored through expiry.',
    icon: <WarrantyIcon size={16} />,
  },
  {
    stage: 'Repairs',
    date: 'Aug 2025',
    status: 'Completed',
    detail: '2 completed services logged (₹5,400 total).',
    icon: <RepairsIcon size={16} />,
  },
  {
    stage: 'Condition',
    date: 'Jan 2026',
    status: 'Good',
    detail: 'Verified Good after routine maintenance.',
    icon: <LifecycleIcon size={16} />,
  },
  {
    stage: 'Decision',
    date: 'Next Event',
    status: 'Ready',
    detail: 'Evaluate next repair quote vs. replacement cost.',
    icon: <DecisionIcon size={16} />,
  },
];

const RESPONSIBLE_PILLARS = [
  {
    numeral: 'I',
    title: 'Organize repair history',
    desc: 'Keep service records together to avoid repeat diagnostics and premature write-offs.',
  },
  {
    numeral: 'II',
    title: 'Understand product condition',
    desc: 'Track condition over time to tell a routine fix apart from end-of-life wear.',
  },
  {
    numeral: 'III',
    title: 'Maintain with intention',
    desc: 'Clear cost comparisons encourage repairing what still has value.',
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
                          Household &amp; electronics overview
                        </div>
                      </div>
                    </div>

                    {/* Registered Products, Repair Expenses, Warranties */}
                    <div className="lp-mockup-kpis">
                      <div className="lp-mockup-kpi">
                        <div className="lp-mockup-kpi-label">Products</div>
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
                        <div className="lp-mockup-kpi-label">Expired</div>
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
                        </div>
                        <ExpenseChart data={expenseByCategory} />
                      </div>

                      <div className="lp-mockup-panel lp-mockup-panel--warm">
                        <div className="lp-mockup-panel-head">
                          <span>Warranty Alerts</span>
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
                                  {item.brand} · {item.daysRemaining}d left
                                </div>
                              </div>
                              <StatusBadge label={item.warrantyStatus} />
                            </div>
                          ))}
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

        {/* SECTION 1: PRODUCT LIFECYCLE JOURNEY */}
        <section id="how-it-works" className="lp-band-navy lp-journey-section">
          <div className="lp-navy-glow" aria-hidden="true" />
          <div className="landing-container lp-relative">
            <div className="lp-section-head lp-section-head--center">
              <div className="lp-teal-eyebrow">Product Lifecycle Journey</div>
              <h2 className="lp-section-title lp-section-title--light">
                From day-one ownership to confident decisions
              </h2>
              <p className="lp-section-lead lp-section-lead--light">
                Three connected stages that turn scattered receipts into clear lifecycle decisions.
              </p>
            </div>

            <div className="lp-journey-flow">
              <div className="lp-journey-spine" aria-hidden="true">
                <span className="lp-journey-spine-pulse" />
              </div>

              {LIFECYCLE_JOURNEY_STEPS.map((item, idx) => (
                <article
                  key={item.step}
                  className={`lp-journey-stage lp-journey-stage--${idx + 1}`}
                >
                  <div className="lp-journey-stage-rail">
                    <div className="lp-journey-badge">
                      <span className="lp-journey-icon" aria-hidden="true">
                        {item.icon}
                      </span>
                    </div>
                    <span className="lp-journey-watermark" aria-hidden="true">
                      {item.step}
                    </span>
                  </div>

                  <div className="lp-journey-stage-content">
                    <span className="lp-journey-tag" style={{ display: 'inline-block', marginBottom: '6px' }}>
                      {item.tag}
                    </span>
                    <h3 className="lp-journey-title">
                      {item.step} — {item.title}
                    </h3>
                    <p className="lp-journey-desc">{item.desc}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 2: YOUR PRODUCT'S STORY */}
        <section id="product-story" className="lp-band-offwhite">
          <div className="landing-container">
            <div className="lp-section-head">
              <div className="lp-teal-eyebrow lp-teal-eyebrow--dark">Your Product&apos;s Story</div>
              <h2 className="lp-section-title lp-section-title--navy">
                Every milestone in one product record
              </h2>
              <p className="lp-section-lead lp-section-lead--navy">
                Follow warranty windows, repairs, and condition updates in a single timeline.
              </p>
            </div>

            {/* Digital Product Dossier Window */}
            <div className="lp-dossier-window">
              <div className="lp-dossier-chrome">
                <div className="lp-dossier-chrome-left">
                  <span className="lp-dossier-dot lp-dossier-dot--coral" />
                  <span className="lp-dossier-dot lp-dossier-dot--amber" />
                  <span className="lp-dossier-dot" />
                  <span className="lp-dossier-id">APPL-265L</span>
                </div>
                <span className="lp-dossier-badge">Illustrative Sample</span>
              </div>

              <div className="lp-dossier-body">
                {/* Left Pinned Asset Summary */}
                <aside className="lp-dossier-sidebar">
                  <div className="lp-dossier-asset-head">
                    <div className="lp-story-product-icon" aria-hidden="true">
                      <ProductsIcon size={22} />
                    </div>
                    <div>
                      <div className="lp-story-product-meta">Home Appliance</div>
                      <h3 className="lp-story-product-name">
                        265L Double-Door Refrigerator
                      </h3>
                    </div>
                  </div>

                  <div className="lp-dossier-kv-list">
                    <div className="lp-dossier-kv">
                      <span>Purchased</span>
                      <strong className="tabular-nums">14 Mar 2023</strong>
                    </div>
                    <div className="lp-dossier-kv">
                      <span>Condition</span>
                      <StatusBadge label="Good" tone="success" />
                    </div>
                    <div className="lp-dossier-kv">
                      <span>Warranty</span>
                      <StatusBadge label="Expired" />
                    </div>
                    <div className="lp-dossier-kv">
                      <span>Repairs</span>
                      <strong className="tabular-nums">2 · ₹5,400</strong>
                    </div>
                  </div>
                </aside>

                {/* Right Chronological Event Ledger */}
                <div
                  className="lp-dossier-timeline"
                  role="list"
                  aria-label="Product lifecycle stages"
                >
                  <div className="lp-dossier-timeline-head">
                    <span>Lifecycle Timeline</span>
                    <span>5 Stages</span>
                  </div>

                  <div className="lp-dossier-events">
                    <div className="lp-dossier-spine" aria-hidden="true" />
                    {PRODUCT_STORY_STAGES.map((stage, index) => (
                      <div key={stage.stage} className="lp-dossier-event" role="listitem">
                        <div className="lp-dossier-event-node" aria-hidden="true">
                          {stage.icon}
                        </div>
                        <div className="lp-dossier-event-main">
                          <div className="lp-dossier-event-top">
                            <span className="lp-dossier-event-step">0{index + 1}</span>
                            <h4 className="lp-dossier-event-title">{stage.stage}</h4>
                            <span className="lp-dossier-event-status">{stage.status}</span>
                          </div>
                          <p className="lp-dossier-event-detail">{stage.detail}</p>
                        </div>
                        <div className="lp-dossier-event-date tabular-nums">{stage.date}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: REPAIR VS REPLACE COMPARISON */}
        <section id="features" className="lp-band-white">
          <div className="landing-container">
            <div className="lp-story-header-row">
              <div className="lp-section-head" style={{ marginBottom: 0 }}>
                <div className="lp-teal-eyebrow lp-teal-eyebrow--dark">
                  Repair vs Replace Comparison
                </div>
                <h2 className="lp-section-title lp-section-title--navy">
                  Clear cost math before you approve a repair
                </h2>
                <p className="lp-section-lead lp-section-lead--navy">
                  See repair cost, replacement cost, and the rule-based verdict at a glance.
                </p>
              </div>
              <span className="lp-illustrative-pill">Illustrative Example</span>
            </div>

            {/* Unified Decision Canvas — Main Visual Highlight */}
            <div className="lp-decision-canvas">
              <div className="lp-decision-focal">
                <div className="lp-decision-focal-left">
                  <div className="lp-decision-focal-eyebrow">
                    <span className="lp-decision-pulse-dot" aria-hidden="true" />
                    <span>Verdict · Good Condition</span>
                  </div>
                  <h3 className="lp-decision-focal-title">
                    Repair appears financially reasonable
                  </h3>
                  <p className="lp-decision-focal-desc">
                    Repairing costs under a quarter of a new unit, with past spending kept separate
                    so sunk costs never skew your choice.
                  </p>
                </div>

                <div className="lp-decision-focal-kpis">
                  <div className="lp-decision-kpi">
                    <span>Repair Ratio</span>
                    <strong className="lp-decision-kpi-accent tabular-nums">22.9%</strong>
                  </div>
                  <div className="lp-decision-kpi">
                    <span>Savings</span>
                    <strong className="tabular-nums">₹27,000</strong>
                  </div>
                  <Link to="/decision-tool" className="lp-vs-tool-link">
                    <span>Try Decision Tool</span>
                    <ArrowRightIcon size={14} />
                  </Link>
                </div>
              </div>

              <div className="lp-decision-scale-body">
                <div className="lp-scale-endpoints">
                  <div className="lp-scale-endpoint lp-scale-endpoint--repair">
                    <div className="lp-scale-endpoint-icon" aria-hidden="true">
                      <RepairsIcon size={18} />
                    </div>
                    <div>
                      <div className="lp-scale-endpoint-label">Repair Estimate</div>
                      <div className="lp-scale-endpoint-val tabular-nums">₹8,000</div>
                    </div>
                  </div>

                  <div className="lp-scale-bridge" aria-hidden="true">
                    <span className="lp-scale-bridge-line" />
                    <span className="lp-scale-bridge-pill">vs</span>
                    <span className="lp-scale-bridge-line" />
                  </div>

                  <div className="lp-scale-endpoint lp-scale-endpoint--replace">
                    <div className="lp-scale-endpoint-icon lp-scale-endpoint-icon--plum" aria-hidden="true">
                      <ProductsIcon size={18} />
                    </div>
                    <div>
                      <div className="lp-scale-endpoint-label">Replacement Estimate</div>
                      <div className="lp-scale-endpoint-val tabular-nums">₹35,000</div>
                    </div>
                  </div>
                </div>

                {/* Proportional Cost Bars */}
                <div className="lp-vs-bars">
                  <div className="lp-vs-bar-row">
                    <div className="lp-vs-bar-label">
                      <span>Next Repair</span>
                    </div>
                    <div className="lp-vs-bar-track">
                      <div className="lp-vs-bar-fill lp-vs-bar-fill--teal" style={{ width: '22.9%' }} />
                    </div>
                  </div>

                  <div className="lp-vs-bar-row">
                    <div className="lp-vs-bar-label">
                      <span>New Replacement</span>
                    </div>
                    <div className="lp-vs-bar-track">
                      <div className="lp-vs-bar-fill lp-vs-bar-fill--navy" style={{ width: '100%' }} />
                    </div>
                  </div>
                </div>

                {/* Threshold Spectrum */}
                <div className="lp-vs-ratio-meter">
                  <div className="lp-vs-ratio-meter-head">
                    <span>Decision Threshold Scale</span>
                    <span className="tabular-nums">50% High-Cost Threshold</span>
                  </div>
                  <div className="lp-vs-meter-track">
                    <div className="lp-vs-meter-zone lp-vs-meter-zone--low" />
                    <div className="lp-vs-meter-zone lp-vs-meter-zone--mid" />
                    <div className="lp-vs-meter-zone lp-vs-meter-zone--high" />
                    <div className="lp-vs-meter-pin" style={{ left: '22.9%' }} />
                  </div>
                  <div className="lp-vs-meter-ticks">
                    <span>0% · Repair</span>
                    <span>35%</span>
                    <span>50%</span>
                    <span>100% · Replace</span>
                  </div>
                </div>

                <div className="lp-vs-disclaimer">{DECISION_DISCLAIMER}</div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: RESPONSIBLE PRODUCT LIFECYCLE */}
        <section id="sustainability" className="lp-band-navy lp-sustain-section">
          <div className="lp-navy-glow" aria-hidden="true" />
          <div className="landing-container lp-relative">
            <div className="lp-sustain-spread">
              {/* Left: Sculptural Circular Lifecycle Illustration */}
              <div className="lp-sustain-visual" aria-hidden="true">
                <div className="lp-circular-diagram">
                  <svg
                    className="lp-circular-svg"
                    viewBox="0 0 360 360"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient id="lpLifecycleRing" x1="0" y1="0" x2="360" y2="360" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#ea6f5a" stopOpacity="0.9" />
                        <stop offset="50%" stopColor="#f2a15b" stopOpacity="0.65" />
                        <stop offset="100%" stopColor="#633044" stopOpacity="0.9" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="180"
                      cy="180"
                      r="152"
                      stroke="rgba(255,255,255,0.06)"
                      strokeWidth="1"
                    />
                    <circle
                      cx="180"
                      cy="180"
                      r="122"
                      stroke="url(#lpLifecycleRing)"
                      strokeWidth="2.5"
                      strokeDasharray="10 8"
                    />
                    <circle
                      cx="180"
                      cy="180"
                      r="76"
                      fill="rgba(234, 111, 90, 0.08)"
                      stroke="rgba(242, 161, 91, 0.32)"
                      strokeWidth="1.5"
                    />
                  </svg>

                  <div className="lp-circular-center">
                    <div className="lp-circular-center-icon">
                      <BrandLogoIcon size={26} />
                    </div>
                    <span className="lp-circular-center-title">Circular Care</span>
                    <span className="lp-circular-center-sub">Informed Stewardship</span>
                  </div>

                  <div className="lp-orbit-node lp-orbit-node--top">
                    <span>Own &amp; Register</span>
                  </div>
                  <div className="lp-orbit-node lp-orbit-node--right">
                    <span>Track Condition</span>
                  </div>
                  <div className="lp-orbit-node lp-orbit-node--bottom">
                    <span>Maintain &amp; Repair</span>
                  </div>
                  <div className="lp-orbit-node lp-orbit-node--left">
                    <span>Decide Wisely</span>
                  </div>
                </div>
              </div>

              {/* Right: Concise Editorial Principles */}
              <div className="lp-sustain-editorial">
                <div className="lp-teal-eyebrow">Responsible Product Lifecycle</div>
                <h2 className="lp-section-title lp-section-title--light">
                  Better Decisions. Longer Product Lives. Less Waste.
                </h2>
                <p className="lp-section-lead lp-section-lead--light" style={{ marginBottom: '24px' }}>
                  Organizing maintenance history helps keep working electronics in use longer.
                </p>

                <div className="lp-sustain-ledger">
                  {RESPONSIBLE_PILLARS.map((pillar) => (
                    <div key={pillar.title} className="lp-sustain-row">
                      <span className="lp-sustain-numeral" aria-hidden="true">
                        {pillar.numeral}
                      </span>
                      <div>
                        <h3 className="lp-sustain-pillar-title">{pillar.title}</h3>
                        <p className="lp-sustain-pillar-desc">{pillar.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: FINAL CALL TO ACTION */}
        <section className="lp-cta-navy">
          <div className="lp-architectural-panels lp-cta-panels" aria-hidden="true">
            <div className="lp-arch-panel" />
            <div className="lp-arch-panel lp-arch-panel--lit" />
            <div className="lp-arch-panel lp-arch-panel--lit" />
            <div className="lp-arch-panel" />
            <div className="lp-arch-panel lp-arch-panel--lit" />
            <div className="lp-arch-panel" />
          </div>
          <div className="lp-cta-glow" aria-hidden="true" />
          <div className="landing-container lp-cta-spotlight">
            <h2 className="lp-cta-spotlight-title">
              Your Products Have a Story.
              <br />
              <span className="lp-hero-title-accent">Make Every Next Decision Count.</span>
            </h2>
            <p className="lp-cta-spotlight-lead">
              Track what you own, understand what you spend, and make smarter repair-versus-replace
              decisions with ReLife.
            </p>
            <div className="lp-cta-navy-actions">
              <Link to="/register" className="lp-btn-primary">
                <span>Get Started</span>
                <ArrowRightIcon size={16} />
              </Link>
              <button
                type="button"
                className="lp-btn-secondary"
                onClick={handleExploreDashboard}
              >
                Explore ReLife
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* SECTION 6: FOOTER */}
      <footer className="lp-footer-navy">
        <div className="landing-container">
          <div className="lp-footer-grid">
            <div className="lp-footer-brand-col">
              <Link to="/" className="brand-link">
                <div className="brand-mark">
                  <BrandLogoIcon size={18} />
                </div>
                <div className="brand-text">
                  <span className="brand-name" style={{ color: 'var(--lp-cream)' }}>
                    ReLife
                  </span>
                </div>
              </Link>
              <div className="lp-footer-tagline">Repair Smart. Replace Wisely.</div>
              <p className="lp-footer-desc">
                A product lifecycle management platform for organizing electronics, tracking repair
                and warranty history, and making transparent repair-versus-replace decisions.
              </p>
            </div>

            <div className="lp-footer-links-col">
              <div className="lp-footer-col-title">Navigation</div>
              <ul className="lp-footer-list">
                <li>
                  <a href="#product">Product</a>
                </li>
                <li>
                  <a href="#problem">The Problem</a>
                </li>
                <li>
                  <a href="#how-it-works">How It Works</a>
                </li>
                <li>
                  <a href="#features">Comparison</a>
                </li>
              </ul>
            </div>

            <div className="lp-footer-links-col">
              <div className="lp-footer-col-title">Account</div>
              <ul className="lp-footer-list">
                <li>
                  <Link to="/login">Login</Link>
                </li>
                <li>
                  <Link to="/register">Register</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="lp-footer-bottom">
            <span>© 2026 ReLife. All rights reserved.</span>
            <span>Repair Smart. Replace Wisely.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
