import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { LogoutIcon } from '../components/Icons';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { formatDate, getInitials } from '../utils/formatters';

export function ProfilePage() {
  const { user, refreshProfile, updateProfile, changePassword, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const productCount = user?.productCount ?? 0;

  useEffect(() => {
    refreshProfile().catch(() => {});
  }, [refreshProfile]);

  const [name, setName] = useState(user?.name || '');
  const [nameError, setNameError] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  useEffect(() => {
    if (user?.name) {
      setName(user.name);
    }
  }, [user?.name]);

  async function handleNameSubmit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      setNameError('Name must be between 2 and 60 characters.');
      return;
    }
    setNameError('');
    setIsSavingName(true);
    try {
      await updateProfile({ name: trimmed });
      showToast('Profile name updated.');
    } catch (err) {
      setNameError(err.message || 'Could not update profile name.');
    } finally {
      setIsSavingName(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPasswordError('');

    if (!currentPassword) {
      setPasswordError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setIsSavingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully.');
    } catch (err) {
      setPasswordError(err.message || 'Could not update password.');
    } finally {
      setIsSavingPassword(false);
    }
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <AppShell title="Profile" subtitle="Manage your account details, password, and session">
      <div className="page-header">
        <div>
          <div className="page-header-eyebrow">Account Settings</div>
          <h2 className="page-header-title">
            Your Profile &amp; Security
          </h2>
          <p className="page-header-desc">
            Review your registered product count, update your display name, or change your
            password.
          </p>
        </div>
      </div>

      {/* Split Identity Header Card */}
      <section className="card-split" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-split-dark" style={{ padding: 'var(--space-6)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
            <div
              className="avatar-circle avatar-circle--coral"
              style={{ width: 56, height: 56, fontSize: 'var(--text-lg)' }}
              aria-hidden="true"
            >
              {getInitials(user?.name)}
            </div>
            <div>
              <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>
                {user?.name || 'ReLife User'}
              </h3>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-sidebar)' }}>
                {user?.email}
              </p>
            </div>
          </div>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-peach)' }}>
            Member since {formatDate(user?.createdAt)}
          </div>
        </div>

        <div
          className="card-split-light"
          style={{
            padding: 'var(--space-6)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-4)',
          }}
        >
          <div>
            <div className="metric-strip-label">Registered Inventory</div>
            <div className="metric-strip-value tabular-nums">
              {productCount} {productCount === 1 ? 'Product' : 'Products'}
            </div>
            <p className="card-subtitle">All data isolated to your personal account.</p>
          </div>
          <StatusBadge label="Active Session" tone="success" />
        </div>
      </section>

      <div className="two-col-grid" style={{ marginBottom: 'var(--space-6)' }}>
        {/* Outlined Display Name */}
        <section className="panel-outlined">
          <div className="card-header">
            <div>
              <h3 className="card-title">Display Name</h3>
              <p className="card-subtitle">Update how your name appears across the workspace.</p>
            </div>
          </div>

          <form onSubmit={handleNameSubmit} noValidate className="list-stack">
            <div className="form-field">
              <label htmlFor="profile-name" className="form-label">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(nameError)}
              />
              {nameError && <span className="form-error">{nameError}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="profile-email" className="form-label">
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                readOnly
                className="form-input"
                value={user?.email || ''}
              />
              <span className="form-hint">Email address identifies your account.</span>
            </div>

            <button type="submit" className="btn btn--primary" disabled={isSavingName}>
              {isSavingName ? 'Saving...' : 'Save Name'}
            </button>
          </form>
        </section>

        {/* Warm Cream Password Card */}
        <section className="card-cream">
          <div className="card-header">
            <div>
              <h3 className="card-title">Change Password</h3>
              <p className="card-subtitle">
                Requires your current password to verify your identity.
              </p>
            </div>
          </div>

          {passwordError && (
            <div className="auth-alert-error" role="alert">
              {passwordError}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} noValidate className="list-stack">
            <div className="form-field">
              <label htmlFor="profile-current-pw" className="form-label">
                Current Password
              </label>
              <input
                id="profile-current-pw"
                type="password"
                autoComplete="current-password"
                className="form-input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="profile-new-pw" className="form-label">
                New Password
              </label>
              <input
                id="profile-new-pw"
                type="password"
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                className="form-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="profile-confirm-pw" className="form-label">
                Confirm New Password
              </label>
              <input
                id="profile-confirm-pw"
                type="password"
                autoComplete="new-password"
                className="form-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn--plum" disabled={isSavingPassword}>
              {isSavingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>
      </div>

      {/* Outlined Workspace Controls */}
      <section className="panel-outlined">
        <div className="card-header">
          <div>
            <h3 className="card-title">Workspace Controls</h3>
            <p className="card-subtitle">
              Sign out of your current ReLife session on this device.
            </p>
          </div>
        </div>
        <div className="quick-actions-row">
          <button type="button" className="btn btn--danger" onClick={handleLogout}>
            <LogoutIcon size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </section>
    </AppShell>
  );
}
