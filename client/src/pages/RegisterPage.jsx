import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function validate() {
    const errors = {};
    const trimmedName = name.trim();

    if (trimmedName.length < 2 || trimmedName.length > 60) {
      errors.name = 'Full name must be between 2 and 60 characters.';
    }
    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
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
      await register({ name: name.trim(), email: email.trim(), password });
      showToast('Account created. Welcome to ReLife!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setFormError(err.message || 'Could not create account.');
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
            <Link to="/login" className="auth-nav-cta">
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="auth-main">
        <section className="auth-card" aria-labelledby="register-heading">
          <div className="auth-card-header">
            <span className="auth-eyebrow">Get Started</span>
            <h1 id="register-heading" className="auth-title">
              Create your ReLife account
            </h1>
            <p className="auth-subtitle">
              Start tracking your products, warranties, and repair decisions in one place.
            </p>
          </div>

          {formError && (
            <div className="auth-error-banner" role="alert">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="auth-form">
            <div className="form-field">
              <label htmlFor="register-name" className="form-label">
                Full Name
              </label>
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Aarav Sharma"
                className="auth-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(fieldErrors.name)}
              />
              {fieldErrors.name && <span className="form-error">{fieldErrors.name}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="register-email" className="form-label">
                Email Address
              </label>
              <input
                id="register-email"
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
              <label htmlFor="register-password" className="form-label">
                Password
              </label>
              <div className="auth-input-wrap">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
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

            <div className="form-field">
              <label htmlFor="register-confirm" className="form-label">
                Confirm Password
              </label>
              <input
                id="register-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter password"
                className="auth-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
              />
              {fieldErrors.confirmPassword && (
                <span className="form-error">{fieldErrors.confirmPassword}</span>
              )}
            </div>

            <button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
              <span>{isSubmitting ? 'Creating Account...' : 'Create Account'}</span>
              {!isSubmitting && <ArrowRightIcon size={16} />}
            </button>
          </form>

          <p className="auth-switch-prompt">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </section>

        <p className="auth-footnote">Repair Smart. Replace Wisely.</p>
      </main>
    </div>
  );
}
