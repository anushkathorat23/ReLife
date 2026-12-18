import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BrandLogoIcon,
  DecisionIcon,
  EyeIcon,
  EyeOffIcon,
  LifecycleIcon,
  ProductsIcon,
  RepairsIcon,
  WarrantyIcon,
} from '../components/Icons';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import '../styles/login.css';
import { evaluateRepairVsReplace } from '../utils/decisionRules';
import { formatINR } from '../utils/formatters';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LIFECYCLE_STAGES = [
  {
    id: 'purchase',
    label: 'Purchase',
    icon: <ProductsIcon size={15} />,
    detail: 'Log purchase date, price, and initial condition in one registry.',
  },
  {
    id: 'warranty',
    label: 'Warranty',
    icon: <WarrantyIcon size={15} />,
    detail: 'Monitor Active and Expiring Soon coverage relative to today.',
  },
  {
    id: 'maintenance',
    label: 'Maintenance',
    icon: <LifecycleIcon size={15} />,
    detail: 'Track user-reported condition updates and service observations.',
  },
  {
    id: 'repair',
    label: 'Repair',
    icon: <RepairsIcon size={15} />,
    detail: 'Separate completed repair spend from pending service quotes.',
  },
  {
    id: 'decision',
    label: 'Decision',
    icon: <DecisionIcon size={15} />,
    detail: 'Compare next repair vs replacement with transparent rules R1–R6.',
  },
];

const DEMO_REPLACEMENT_COST = 35000;
const DEMO_HISTORICAL_SPEND = 15000;

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');

  // Interactive demonstration state (sample only, not persisted)
  const [repairEstimate, setRepairEstimate] = useState(8000);
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [isStagePaused, setIsStagePaused] = useState(false);

  const destination = location.state?.from || '/dashboard';

  useEffect(() => {
    if (isStagePaused) return undefined;
    const timer = window.setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % LIFECYCLE_STAGES.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isStagePaused]);

  const demoEvaluation = evaluateRepairVsReplace({
    nextRepairCost: repairEstimate,
    replacementCost: DEMO_REPLACEMENT_COST,
    condition: 'Good',
    repairCount: 2,
    historicalRepairTotal: DEMO_HISTORICAL_SPEND,
  });

  const progressWidthPct = (activeStageIdx / (LIFECYCLE_STAGES.length - 1)) * 100;

  function validate() {
    const errors = {};
    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      showToast('Signed in successfully.');
      navigate(destination, { replace: true });
    } catch (err) {
      setFormError(err.message || 'Invalid email or password.');
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      {/* Left Section (55%): Interactive ReLife Experience */}
      <section className="login-showcase" aria-label="Interactive ReLife product preview">
        <div className="login-showcase-inner">
          <div>
            <span className="login-showcase-eyebrow">Product Lifecycle &amp; Decision Platform</span>
            <h1 className="login-showcase-title">Make every product last longer.</h1>
            <p className="login-showcase-subtitle">
              Track what you own. Understand what it costs. Decide what is worth repairing.
            </p>
          </div>

          {/* Interactive Repair vs Replace Preview */}
          <div className="login-demo-box">
            <div className="login-demo-header">
              <span className="login-demo-badge">
                Sample Demonstration · Not a saved user decision
              </span>
              <span className="login-demo-rule-pill">
                Example rule: {demoEvaluation.ruleCode}
              </span>
            </div>

            <div className="login-cost-pair">
              <div className="login-cost-panel--repair">
                <div className="login-cost-label">Repair Estimate</div>
                <div className="login-cost-amount tabular-nums">
                  {formatINR(demoEvaluation.nextRepairCost)}
                </div>
                <div className="login-cost-note">Adjust slider to test thresholds</div>
              </div>

              <div className="login-cost-panel--replace">
                <div className="login-cost-label">Replacement Cost</div>
                <div className="login-cost-amount tabular-nums">
                  {formatINR(demoEvaluation.replacementCost)}
                </div>
                <div className="login-cost-note">
                  Condition: Good · Past spend {formatINR(DEMO_HISTORICAL_SPEND)}
                </div>
              </div>
            </div>

            <div className="login-slider-group">
              <div className="login-slider-head">
                <label htmlFor="login-repair-slider">Simulate Next Repair Quote</label>
                <span className="tabular-nums">{formatINR(repairEstimate)}</span>
              </div>
              <input
                id="login-repair-slider"
                type="range"
                min={1000}
                max={35000}
                step={500}
                value={repairEstimate}
                onChange={(e) => setRepairEstimate(Number(e.target.value))}
                className="login-slider"
              />
              <div className="login-slider-bounds tabular-nums">
                <span>₹1,000</span>
                <span>₹35,000</span>
              </div>
            </div>

            <div className="login-compare-bars">
              <div className="login-compare-track" aria-hidden="true">
                <div
                  className="login-compare-fill"
                  style={{
                    width: `${Math.min(100, Math.max(4, demoEvaluation.ratioPercent))}%`,
                  }}
                />
              </div>
            </div>

            <div className="login-demo-metrics">
              <div>
                <div className="login-demo-metric-label">Repair Ratio</div>
                <div className="login-demo-metric-val tabular-nums">
                  {demoEvaluation.ratioPercent}%
                </div>
              </div>
              <div>
                <div className="login-demo-metric-label">Cost Difference</div>
                <div className="login-demo-metric-val tabular-nums">
                  {formatINR(demoEvaluation.difference)}
                </div>
              </div>
              <div>
                <div className="login-demo-metric-label">Rule Applied</div>
                <div className="login-demo-metric-val">{demoEvaluation.ruleCode}</div>
              </div>
            </div>

            <p className="login-demo-verdict">
              <strong>{demoEvaluation.recommendation}:</strong> {demoEvaluation.reason}
            </p>
          </div>
        </div>

        {/* Connected Horizontal Product Lifecycle Timeline */}
        <div
          className="login-lifecycle"
          onMouseLeave={() => setIsStagePaused(false)}
        >
          <div className="login-lifecycle-caption">Product Lifecycle Flow</div>
          <div className="login-lifecycle-track">
            <div className="login-lifecycle-line" aria-hidden="true">
              <div
                className="login-lifecycle-progress"
                style={{ width: `${progressWidthPct}%` }}
              />
            </div>

            {LIFECYCLE_STAGES.map((stage, idx) => {
              const isActive = idx === activeStageIdx;
              const isPassed = idx < activeStageIdx;
              return (
                <button
                  key={stage.id}
                  type="button"
                  className={`login-lifecycle-step ${isActive ? 'is-active' : ''} ${
                    isPassed ? 'is-passed' : ''
                  }`}
                  onMouseEnter={() => {
                    setIsStagePaused(true);
                    setActiveStageIdx(idx);
                  }}
                  onFocus={() => {
                    setIsStagePaused(true);
                    setActiveStageIdx(idx);
                  }}
                  onClick={() => {
                    setIsStagePaused(true);
                    setActiveStageIdx(idx);
                  }}
                >
                  <span className="login-lifecycle-node">{stage.icon}</span>
                  <span className="login-lifecycle-label">{stage.label}</span>
                </button>
              );
            })}
          </div>
          <p className="login-lifecycle-detail">
            <strong>{LIFECYCLE_STAGES[activeStageIdx].label}:</strong>{' '}
            {LIFECYCLE_STAGES[activeStageIdx].detail}
          </p>
        </div>
      </section>

      {/* Right Section (45%): Clean Minimal Login Form */}
      <main className="login-form-pane">
        <div className="login-form-topbar">
          <Link to="/" className="brand-link">
            <div className="brand-mark">
              <BrandLogoIcon size={18} />
            </div>
            <div className="brand-text">
              <span className="brand-name" style={{ color: 'var(--color-text-primary)' }}>
                ReLife
              </span>
            </div>
          </Link>

          <Link to="/" className="login-home-link">
            Back to Home
          </Link>
        </div>

        <div className="login-form-center">
          <h2 className="login-heading">Welcome back</h2>
          <p className="login-subheading">
            Sign in to view your registered products, repair history, and decision evaluations.
          </p>

          {formError && (
            <div className="auth-alert-error" role="alert">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="login-form">
            <div className="form-field">
              <label htmlFor="login-email" className="form-label">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="login-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
              />
              {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="login-password" className="form-label">
                Password
              </label>
              <div className="login-input-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Minimum 8 characters"
                  className="login-input login-input--with-toggle"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.password)}
                />
                <button
                  type="button"
                  className="login-pw-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                </button>
              </div>
              {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
            </div>

            <button type="submit" className="login-submit-btn" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="login-register-prompt">
            New to ReLife? <Link to="/register">Create an account</Link>
          </p>
        </div>

        <p className="login-form-footnote">
          Rule-based calculations only · No AI predictions
        </p>
      </main>
    </div>
  );
}
