import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function AppShell({ title, subtitle, dashboardStats, children }) {
  const { user } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [fetchedStats, setFetchedStats] = useState(null);

  const hasExternalStats = dashboardStats !== undefined;

  useEffect(() => {
    if (hasExternalStats || !user?.id) {
      return undefined;
    }

    let isCurrent = true;

    async function loadNavStats() {
      try {
        const res = await api.get('/dashboard/stats');
        if (isCurrent && res?.stats) {
          setFetchedStats(res.stats);
        }
      } catch {
        // Keep navigation functional even if background alert fetch fails
      }
    }

    loadNavStats();

    return () => {
      isCurrent = false;
    };
  }, [hasExternalStats, user?.id, location.pathname]);

  const stats = hasExternalStats ? dashboardStats : fetchedStats;
  const expiringSoonProducts = stats?.expiringSoonProducts || [];
  const maintenanceProducts = stats?.maintenanceProducts || [];

  const warrantyAlerts = expiringSoonProducts.map((p) => ({
    id: `war-${p.id}`,
    title: `${p.productName} warranty expiring`,
    detail: `${p.warrantyDaysRemaining} days remaining · ${p.brand}`,
    to: `/products/${p.id}`,
  }));

  const maintenanceAlerts = maintenanceProducts
    .filter((p) => p.hasPendingRepair)
    .map((p) => ({
      id: `rep-${p.id}`,
      title: `${p.productName} has active repair`,
      detail: `Condition: ${p.condition} · View repair log`,
      to: `/products/${p.id}`,
    }));

  const alerts = [...warrantyAlerts, ...maintenanceAlerts];

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        expiringCount={expiringSoonProducts.length}
      />
      <div className="app-main">
        <Topbar
          title={title}
          subtitle={subtitle}
          onOpenMenu={() => setSidebarOpen(true)}
          alerts={alerts}
        />
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
