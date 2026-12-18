import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/formatters';
import {
  BellIcon,
  DecisionIcon,
  LogoutIcon,
  MenuIcon,
  PlusIcon,
  ProfileIcon,
  SearchIcon,
} from './Icons';

export function Topbar({ title, subtitle, onOpenMenu, alerts = [] }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      navigate(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/products');
    }
  }

  function handleLogout() {
    setProfileOpen(false);
    logout();
    navigate('/login');
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <MenuIcon size={18} />
        </button>
        <div className="topbar-title-group">
          <h1 className="topbar-title">{title}</h1>
          {subtitle && <p className="topbar-subtitle">{subtitle}</p>}
        </div>
      </div>

      <div className="topbar-right">
        <form className="topbar-search" onSubmit={handleSearchSubmit} role="search">
          <label htmlFor="topbar-global-search" className="sr-only">
            Search products
          </label>
          <span className="topbar-search-icon">
            <SearchIcon size={15} />
          </span>
          <input
            id="topbar-global-search"
            type="search"
            className="topbar-search-input"
            placeholder="Search products or brands..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </form>

        <Link to="/products/new" className="btn btn--primary btn--sm">
          <PlusIcon size={15} />
          <span className="topbar-add-label">Add Product</span>
        </Link>

        {/* Notifications Popover */}
        <div className="dropdown-anchor" ref={notifRef}>
          <button
            type="button"
            className="topbar-icon-btn"
            aria-label={`Notifications (${alerts.length})`}
            aria-expanded={notifOpen}
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
          >
            <BellIcon size={18} />
            {alerts.length > 0 && <span className="notification-dot" aria-hidden="true" />}
          </button>

          {notifOpen && (
            <div className="dropdown-panel" role="region" aria-label="Warranty and maintenance alerts">
              <div className="dropdown-header">
                <span>Alerts</span>
                <span className="table-secondary-cell">{alerts.length} active</span>
              </div>
              {alerts.length === 0 ? (
                <div className="dropdown-item">
                  <span className="dropdown-item-row">All clear</span>
                  <span className="dropdown-item-sub">
                    No expiring warranties or pending repairs right now.
                  </span>
                </div>
              ) : (
                <div className="dropdown-list">
                  {alerts.map((alert) => (
                    <button
                      key={alert.id}
                      type="button"
                      className="dropdown-item"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate(alert.to);
                      }}
                    >
                      <span className="dropdown-item-row">{alert.title}</span>
                      <span className="dropdown-item-sub">{alert.detail}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="dropdown-anchor" ref={profileRef}>
          <button
            type="button"
            className="topbar-avatar-btn"
            aria-expanded={profileOpen}
            aria-label="Account menu"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
          >
            <span className="avatar-circle" aria-hidden="true">
              {getInitials(user?.name)}
            </span>
            <span className="topbar-user-name">{user?.name?.split(' ')[0] || 'Account'}</span>
          </button>

          {profileOpen && (
            <div className="dropdown-panel dropdown-panel--compact" role="menu">
              <div className="dropdown-header">
                <span>{user?.name || 'User'}</span>
              </div>
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/profile');
                }}
              >
                <span className="dropdown-item-row">
                  <ProfileIcon size={15} />
                  <span>My Profile</span>
                </span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/decision-tool');
                }}
              >
                <span className="dropdown-item-row">
                  <DecisionIcon size={15} />
                  <span>Decision Tool</span>
                </span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={handleLogout}
              >
                <span className="dropdown-item-row">
                  <LogoutIcon size={15} />
                  <span>Sign out</span>
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
