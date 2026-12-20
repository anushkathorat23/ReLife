import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRightIcon,
  BrandLogoIcon,
  EyeIcon,
  EyeOffIcon,
} from '../components/Icons';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import '../styles/login.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');

  const destination = location.state?.from || '/dashboard';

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
    <div className="auth-page">
      {/* Subtle Themed Architectural Background */}
      <div className="auth-arch-panels" aria-hidden="true">
        <div className="auth-arch-panel" />
        <div className="auth-arch-panel auth-arch-panel--lit" />
        <div className="auth-arch-panel auth-arch-panel--lit" />
        <div className="auth-arch-panel" />
        <div className="auth-arch-panel auth-arch-panel--lit" />
        <div className="auth-arch-panel" />
      </div>
      <div className="auth-glow" aria-hidden="true" />

      <header className="auth-topbar">
        <div className="auth-topbar-inner">
          <Link to="/" className="brand-link">
            <div className="brand-mark">
              <BrandLogoIcon size={18} />
            </div>
            <div className="brand-text">
              <span className="brand-name" style={{ color: '#faf6f0' }}>
                ReLife
              </span>
            </div>
          </Link>

          <div className="auth-topbar-actions">
            <Link to="/" className="auth-nav-link">
              Back to Home
            </Link>
            <Link to="/register" className="auth-nav-cta">
              Create Account
            </Link>
          </div>
        </div>
      </header>

      <main className="auth-main">
        <section className="auth-card" aria-labelledby="login-heading">
          <div className="auth-card-header">
            <span className="auth-eyebrow">ReLife Workspace</span>
            <h1 id="login-heading" className="auth-title">
              Welcome back
            </h1>
            <p className="auth-subtitle">
              Sign in to manage your products, track repair history, and evaluate decisions.
            </p>
          </div>

          {formError && (
            <div className="auth-error-banner" role="alert">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="auth-form">
            <div className="form-field">
              <label htmlFor="login-email" className="form-label">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="auth-input"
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
              <div className="auth-input-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Minimum 8 characters"
                  className="auth-input auth-input--with-toggle"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.password)}
                />
                <button
                  type="button"
                  className="auth-pw-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                </button>
              </div>
              {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
            </div>

            <button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
              <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
              {!isSubmitting && <ArrowRightIcon size={16} />}
            </button>
          </form>

          <p className="auth-switch-prompt">
            New to ReLife? <Link to="/register">Create an account</Link>
          </p>
        </section>

        <p className="auth-footnote">Repair Smart. Replace Wisely.</p>
      </main>
    </div>
  );
}
