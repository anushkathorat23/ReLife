import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/formatters';
import {
  BrandLogoIcon,
  CloseIcon,
  DecisionIcon,
  LifecycleIcon,
  LogoutIcon,
  OverviewIcon,
  ProductsIcon,
  ProfileIcon,
  RepairsIcon,
  WarrantyIcon,
} from './Icons';

export function Sidebar({ isOpen, onClose, expiringCount = 0 }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: <OverviewIcon /> },
    { to: '/products', label: 'My Products', icon: <ProductsIcon /> },
    { to: '/repairs', label: 'Repair History', icon: <RepairsIcon /> },
    {
      to: '/warranties',
      label: 'Warranties',
      icon: <WarrantyIcon />,
      badge: expiringCount > 0 ? expiringCount : null,
    },
    { to: '/decision-tool', label: 'Decision Tool', icon: <DecisionIcon /> },
    { to: '/lifecycle', label: 'Lifecycle', icon: <LifecycleIcon /> },
    { to: '/profile', label: 'Profile', icon: <ProfileIcon /> },
  ];

  function handleLogout() {
    logout();
    onClose();
    navigate('/login');
  }

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'is-visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'is-open' : ''}`} aria-label="Primary Navigation">
        <div className="sidebar-header">
          <NavLink to="/dashboard" className="brand-link" onClick={onClose}>
            <div className="brand-mark">
              <BrandLogoIcon size={20} />
            </div>
            <div className="brand-text">
              <span className="brand-name">ReLife</span>
              <span className="brand-tagline">Repair Smart. Replace Wisely.</span>
            </div>
          </NavLink>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <span className="sidebar-section-label">Asset Workspace</span>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'is-active' : ''}`
              }
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== null && item.badge !== undefined && (
                <span className="sidebar-link-badge" title={`${item.badge} expiring soon`}>
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <NavLink to="/profile" className="sidebar-user-card" onClick={onClose}>
            <div className="avatar-circle avatar-circle--coral" aria-hidden="true">
              {getInitials(user?.name)}
            </div>
            <div className="sidebar-user-meta">
              <div className="sidebar-user-name">{user?.name || 'ReLife User'}</div>
              <div className="sidebar-user-role">{user?.email || 'Personal Account'}</div>
            </div>
          </NavLink>
          <button type="button" className="sidebar-logout-btn" onClick={handleLogout}>
            <LogoutIcon size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
