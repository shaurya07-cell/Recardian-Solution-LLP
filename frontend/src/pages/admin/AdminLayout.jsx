import { Link, NavLink, useNavigate } from 'react-router-dom';
import { MoonIcon, SunIcon } from '../../components/Icons';
import { useSite } from '../../context/SiteContext';
import { apiFetch } from '../../utils/api';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/enquiries', label: 'Enquiries' },
  { to: '/admin/consultations', label: 'Consultations' },
  { to: '/admin/content', label: 'Content & SEO' },
  { to: '/admin/services', label: 'Services' },
  { to: '/admin/faqs', label: 'FAQs' },
  { to: '/admin/resources', label: 'Resources' },
  { to: '/admin/media', label: 'Media' },
  { to: '/admin/settings', label: 'Settings' },
  { to: '/admin/activity', label: 'Activity Log' }
];

export function AdminLayout({ user, onLoggedOut, children }) {
  const { theme, toggleTheme } = useSite();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await apiFetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // Ignore
    }
    onLoggedOut();
    navigate('/admin/login');
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Admin sidebar navigation">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingBottom: '14px', borderBottom: '1px solid var(--border)' }}>
          <img src="/assets/logo.svg" alt="Recardian logo" width="36" height="36" style={{ borderRadius: '8px' }} />
          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '0.95rem' }}>Recardian Admin</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user?.email}</div>
          </div>
        </div>

        <nav style={{ display: 'grid', gap: '4px', marginTop: '8px' }}>
          {ADMIN_LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => `admin-nav-link${isActive ? ' is-active' : ''}`}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div style={{ marginTop: 'auto', display: 'grid', gap: '8px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
          <Link className="btn btn--outline btn--sm" to="/">View Public Site</Link>
          <button type="button" className="btn btn--outline btn--sm" onClick={toggleTheme}>
            {theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
          </button>
          <button type="button" className="btn btn--danger btn--sm" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </aside>

      <div style={{ minWidth: 0 }}>
        <div className="admin-mobile-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <img src="/assets/logo.svg" alt="Recardian logo" width="30" height="30" style={{ borderRadius: '6px' }} />
            <strong style={{ fontFamily: 'var(--font-heading)', fontSize: '0.95rem' }}>Admin</strong>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <Link className="btn btn--outline btn--sm" to="/">Site</Link>
            <button type="button" className="icon-btn" style={{ width: 36, height: 36 }} onClick={toggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
            </button>
            <button type="button" className="btn btn--outline btn--sm" onClick={handleLogout}>Exit</button>
          </div>
        </div>

        <main id="main" className="admin-main">
          {children}
        </main>

        <nav className="admin-mobile-nav" aria-label="Admin mobile navigation">
          {ADMIN_LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => `admin-nav-link${isActive ? ' is-active' : ''}`}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
