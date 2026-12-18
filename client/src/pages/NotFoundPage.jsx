import { Link } from 'react-router-dom';
import { BrandLogoIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';

export function NotFoundPage() {
  const { isAuthenticated } = useAuth();

  return (
    <main className="not-found-wrap">
      <section className="card-cream not-found-card">
        <div
          className="brand-mark"
          style={{ margin: '0 auto var(--space-4)', width: 48, height: 48 }}
        >
          <BrandLogoIcon size={22} />
        </div>
        <div className="not-found-code">404</div>
        <h1 className="page-header-title" style={{ fontSize: 'var(--text-xl)' }}>
          Page not found
        </h1>
        <p className="page-header-desc" style={{ margin: 'var(--space-2) auto var(--space-6)' }}>
          The page you requested does not exist or may have been moved.
        </p>

        <div className="quick-actions-row" style={{ justifyContent: 'center' }}>
          <Link to={isAuthenticated ? '/dashboard' : '/'} className="btn btn--primary">
            {isAuthenticated ? 'Back to Overview' : 'Back to Home'}
          </Link>
          {isAuthenticated && (
            <Link to="/products" className="btn btn--secondary">
              View My Products
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}
