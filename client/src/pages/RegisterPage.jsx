import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogoIcon } from '../components/Icons';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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
    <div className="public-shell">
      <header className="public-nav">
        <div className="public-nav-inner">
          <Link to="/" className="brand-link">
            <div className="brand-mark">
              <BrandLogoIcon size={18} />
            </div>
            <div className="brand-text">
              <span className="brand-name">ReLife</span>
              <span className="brand-tagline">Repair Smart. Replace Wisely.</span>
            </div>
          </Link>
          <div className="public-nav-actions">
            <Link to="/login" className="btn btn--secondary btn--sm">
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="auth-center">
        <div className="auth-split-wrap">
          <section className="card-split" aria-labelledby="register-heading">
            <div className="card-split-dark">
              <div>
                <StatusBadge label="Start Fresh" tone="warning" showDot={false} />
                <h1
                  style={{ fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.25, marginTop: '16px', marginBottom: '12px' }}
                >
                  Build a calm record of every device you own.
                </h1>
                <p style={{ color: 'var(--color-text-sidebar)', fontSize: '0.9375rem' }}>
                  Register your products once, log maintenance visits as they happen, and evaluate
                  future repair bills with transparent rules.
                </p>
              </div>
              <div className="list-stack" style={{ fontSize: '0.8125rem', color: '#e9d7df' }}>
                <div>01 · Track warranty expiry dates automatically</div>
                <div>02 · Separate completed spend from pending quotes</div>
                <div>03 · Compare repair vs replace with rules R1–R6</div>
              </div>
            </div>

            <div className="card-split-light">
              <div className="card-header">
                <div>
                  <h2 id="register-heading" className="card-title" style={{ fontSize: 'var(--text-xl)' }}>
                    Create your ReLife account
                  </h2>
                  <p className="card-subtitle">
                    Begin with a clean registry and add your first product.
                  </p>
                </div>
              </div>

              {formError && (
                <div className="auth-alert-error" role="alert">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="list-stack">
                <div className="form-field">
                  <label htmlFor="register-name" className="form-label">
                    Full Name
                  </label>
                  <input
                    id="register-name"
                    type="text"
                    autoComplete="name"
                    placeholder="e.g. Aarav Sharma"
                    className="form-input"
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
                    className="form-input"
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
                  <input
                    id="register-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className="form-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.password)}
                  />
                  {fieldErrors.password && (
                    <span className="form-error">{fieldErrors.password}</span>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="register-confirm" className="form-label">
                    Confirm Password
                  </label>
                  <input
                    id="register-confirm"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    className="form-input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  />
                  {fieldErrors.confirmPassword && (
                    <span className="form-error">{fieldErrors.confirmPassword}</span>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn--primary btn--lg"
                  style={{ width: '100%' }}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>

              <p className="auth-footer-note">
                Already have an account? <Link to="/login">Sign in</Link>
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
