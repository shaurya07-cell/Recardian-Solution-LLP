import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PasswordInput } from '../../components/PasswordInput';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { apiFetch } from '../../utils/api';

export function AdminLogin({ onLoggedIn, backendOffline = false }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useDocumentMeta({
    title: 'Admin Login | Recardian Solutions LLP',
    description: 'Sign in to the Recardian Solutions LLP admin dashboard.',
    path: '/admin/login'
  });

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      onLoggedIn(res.user);
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="band band--soft" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
      <div className="container" style={{ maxWidth: '460px' }}>
        <div className="card" style={{ padding: '32px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
            <img src="/assets/logo.svg" alt="Recardian Solutions LLP logo" width="42" height="42" style={{ borderRadius: '10px' }} />
            <div>
              <h1 style={{ fontSize: '1.4rem', margin: 0 }}>Admin Dashboard</h1>
              <p style={{ margin: 0, fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>Recardian Solutions LLP</p>
            </div>
          </div>

          <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', marginBottom: '20px' }}>
            Sign in with the admin credentials created via <code>npm run seed:admin</code>.
          </p>

          {backendOffline && !error && (
            <div className="form-status form-status--error" role="status" style={{ marginBottom: '16px' }}>
              Backend API server is not running on port 4000. Run <code>npm run dev</code> from the project root and ensure <code>npm run seed:admin</code> has been executed.
            </div>
          )}

          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="field-float">
              <label htmlFor="admin-email">Admin Email</label>
              <input
                id="admin-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <PasswordInput
              id="admin-password"
              label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

            <button type="submit" className="btn btn--primary btn--full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>

            {error && (
              <div className="form-status form-status--error" role="alert">
                {error}
              </div>
            )}
          </form>

          <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border)', textAlign: 'center' }}>
            <Link to="/" style={{ fontSize: 'var(--fs-sm)', fontWeight: 600 }}>&larr; Back to public website</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
