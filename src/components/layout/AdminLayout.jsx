import { useEffect, useState } from 'react';
import { Outlet, NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../constants/routes';
import Brand from '../ui/Brand';
import Icon from '../ui/Icon';
import ThemeToggle from '../ui/ThemeToggle';
import './AdminLayout.css';

const adminNavItems = [
  { to: ROUTES.ADMIN_DASHBOARD, label: 'Overview', icon: 'chart' },
  { to: ROUTES.ADMIN_ORGANISATIONS, label: 'Organisations', icon: 'building' },
  { to: ROUTES.ADMIN_USERS, label: 'Users', icon: 'users' },
];

/**
 * AdminLayout
 * Shell for platform-admin pages. Shares the same sidebar pattern as OrganisationLayout
 * but with admin-specific nav links and a shield branding accent.
 */
const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate(ROUTES.LOGIN);
  };

  return (
    <div className="admin-layout">
      <a className="skip-link" href="#admin-main">
        Skip to content
      </a>

      <aside id="admin-sidebar" className={`admin-sidebar ${menuOpen ? 'is-open' : ''}`}>
        <div className="admin-sidebar-head">
          <Brand light />
          <button
            type="button"
            className="admin-sidebar-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation"
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="admin-identity">
          <span className="admin-identity-pill">
            <Icon name="shield" size={14} />
            Platform Admin
          </span>
        </div>

        <nav className="admin-nav" aria-label="Admin workspace">
          <span className="admin-nav-label mono">Console</span>
          {adminNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon name={item.icon} size={17} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-foot">
          <Link to={ROUTES.APP_RESOURCES} className="admin-context-link">
            <Icon name="arrowLeft" size={15} />
            Customer catalogue
          </Link>

          <div className="org-user">
            <span className="org-user-avatar" aria-hidden="true">
              {(user?.firstName || user?.email || 'A').charAt(0).toUpperCase()}
            </span>
            <span className="org-user-copy">
              <span className="org-user-label mono">Signed in</span>
              <span className="org-user-email" title={user?.email}>
                {user?.email || 'Admin account'}
              </span>
            </span>
          </div>

          <button type="button" className="org-logout" onClick={handleLogout}>
            <Icon name="logout" size={16} />
            Sign out
          </button>
        </div>
      </aside>

      {menuOpen && (
        <button
          type="button"
          className="admin-scrim"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className="admin-main-content">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="org-menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="admin-sidebar"
              aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Icon name={menuOpen ? 'x' : 'menu'} size={20} />
            </button>
            <div className="org-topbar-copy">
              <span className="org-topbar-kicker mono">Platform console</span>
              <p className="org-topbar-title">FlowGrid Administration</p>
            </div>
          </div>

          <div className="org-topbar-actions">
            <ThemeToggle />
            <span className="org-role-badge">
              <Icon name="shield" size={13} />
              Admin
            </span>
          </div>
        </header>

        <main id="admin-main" className="admin-page-body">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
