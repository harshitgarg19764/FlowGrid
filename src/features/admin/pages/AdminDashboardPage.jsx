import { useState, useEffect, useCallback } from 'react';
import adminService from '../adminService';
import Loader from '../../../components/ui/Loader';
import Icon from '../../../components/ui/Icon';
import { formatDateTime } from '../../../utils/dateUtils';
import { formatCurrency } from '../../../utils/currencyUtils';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../../constants/routes';

const StatCard = ({ icon, label, value, sub, accent }) => (
  <div className="stat-card" style={{ '--accent': accent }}>
    <div className="stat-card-icon">
      <Icon name={icon} size={20} />
    </div>
    <div className="stat-card-body">
      <span className="stat-card-label mono">{label}</span>
      <span className="stat-card-value">{value ?? '—'}</span>
      {sub && <span className="stat-card-sub">{sub}</span>}
    </div>
  </div>
);

/**
 * AdminDashboardPage
 * Platform-wide statistics, health indicators, and quick navigation for platform admins.
 */
const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, logsData] = await Promise.allSettled([
        adminService.getPlatformStats(),
        adminService.getAuditLogs({ limit: 10 }),
      ]);
      if (statsData.status === 'fulfilled') setStats(statsData.value?.data || statsData.value);
      if (logsData.status === 'fulfilled') {
        const raw = logsData.value?.data || logsData.value;
        setAuditLogs(Array.isArray(raw) ? raw : raw?.logs || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load platform statistics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div className="page page--wide">
      <header className="page-head">
        <div>
          <h1>Platform overview</h1>
          <p className="page-lede">
            Live health metrics and operational summary for all organisations on FlowGrid.
          </p>
        </div>

        <div className="page-head-aside">
          <span className="customer-footer-live">
            <span className="status-dot" aria-hidden="true" />
            Live
          </span>
        </div>
      </header>

      {error && (
        <div className="notice notice--danger" role="alert">
          <Icon name="alert" size={18} />
          <div>
            <strong className="notice-title">Could not load stats</strong>
            {error}
          </div>
        </div>
      )}

      {loading ? (
        <div className="loading-block">
          <Loader size="large" text="Loading platform data" />
        </div>
      ) : (
        <>
          {/* Stats grid */}
          <section className="org-stats-grid" aria-label="Platform metrics" style={{ marginBottom: 'var(--space-8)' }}>
            <StatCard icon="building" label="Organisations" value={stats?.organisationCount ?? 0} sub="registered" accent="var(--color-primary)" />
            <StatCard icon="users" label="Users" value={stats?.userCount ?? 0} sub="platform-wide" accent="var(--color-info)" />
            <StatCard icon="box" label="Resources" value={stats?.resourceCount ?? 0} sub="published" accent="var(--color-success)" />
            <StatCard icon="calendar" label="Bookings" value={stats?.bookingCount ?? 0} sub="all time" accent="var(--color-warning)" />
            <StatCard
              icon="activity"
              label="Revenue"
              value={
                stats?.totalRevenue != null
                  ? formatCurrency(stats.totalRevenue, stats.currency || 'USD')
                  : '—'
              }
              sub="total processed"
              accent="var(--color-success)"
            />
            <StatCard icon="list" label="Pending approvals" value={stats?.pendingApprovals ?? 0} sub="across all orgs" accent="var(--color-warning)" />
          </section>

          {/* Quick links */}
          <section className="admin-quick" aria-label="Quick navigation" style={{ marginBottom: 'var(--space-8)' }}>
            <h2 className="section-label mono">Quick actions</h2>
            <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
              <Link to={ROUTES.ADMIN_ORGANISATIONS} className="btn btn-outline">
                <Icon name="building" size={15} />
                Manage organisations
              </Link>
              <Link to={ROUTES.ADMIN_USERS} className="btn btn-outline">
                <Icon name="users" size={15} />
                Manage users
              </Link>
            </div>
          </section>

          {/* Audit log */}
          {auditLogs.length > 0 && (
            <section aria-labelledby="audit-heading">
              <h2 id="audit-heading" className="section-label mono">
                Recent audit log
              </h2>
              <div className="breakdown">
                <dl className="breakdown-grid" style={{ '--cols': 1 }}>
                  {auditLogs.map((log, i) => (
                    <div key={log.id || i} style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-4)' }}>
                      <dt className="meta-value" style={{ flex: 1 }}>
                        <span className="mono" style={{ marginRight: 'var(--space-2)', color: 'var(--color-text-muted)' }}>
                          {log.action || log.event}
                        </span>
                        {log.detail || log.description}
                      </dt>
                      <dd className="meta-label mono" style={{ flexShrink: 0 }}>
                        {log.createdAt ? formatDateTime(log.createdAt) : '—'}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default AdminDashboardPage;
