import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../utils/api';

export function AdminOverview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/admin/overview')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return <div className="form-status form-status--error">{error}</div>;
  }

  if (!data) {
    return (
      <div style={{ display: 'grid', gap: '16px' }}>
        <div className="skeleton" style={{ height: '32px', width: '240px' }} />
        <div className="services-grid">
          <div className="card"><div className="skeleton" style={{ height: '72px' }} /></div>
          <div className="card"><div className="skeleton" style={{ height: '72px' }} /></div>
          <div className="card"><div className="skeleton" style={{ height: '72px' }} /></div>
        </div>
      </div>
    );
  }

  const maxDay = Math.max(
    1,
    ...(data.dailySeries || []).map((d) => (d.enquiries || 0) + (d.consultations || 0))
  );

  return (
    <div style={{ display: 'grid', gap: '24px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', margin: 0 }}>Dashboard Overview</h1>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
            Enquiry counts, consultation requests, and quick management links.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <Link className="btn btn--primary btn--sm" to="/admin/enquiries">View Enquiries</Link>
          <Link className="btn btn--outline btn--sm" to="/admin/consultations">Consultations</Link>
          <Link className="btn btn--outline btn--sm" to="/admin/content">Edit Content</Link>
        </div>
      </div>

      {/* Status Counts */}
      <div className="services-grid">
        <div className="card">
          <span className="pill">Enquiries</span>
          <h2 style={{ fontSize: '1.8rem', margin: '10px 0 4px' }}>{data.enquiries.total}</h2>
          <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
            New: <strong>{data.enquiries.New}</strong> &middot; Contacted: <strong>{data.enquiries.Contacted}</strong> &middot; Closed: <strong>{data.enquiries.Closed}</strong>
          </p>
        </div>
        <div className="card">
          <span className="pill">Consultation Requests</span>
          <h2 style={{ fontSize: '1.8rem', margin: '10px 0 4px' }}>{data.consultations.total}</h2>
          <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
            New: <strong>{data.consultations.New}</strong> &middot; Contacted: <strong>{data.consultations.Contacted}</strong> &middot; Closed: <strong>{data.consultations.Closed}</strong>
          </p>
        </div>
        <div className="card">
          <span className="pill">Quick Shortcuts</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
            <Link className="btn btn--outline btn--sm" to="/admin/services">Manage Services</Link>
            <Link className="btn btn--outline btn--sm" to="/admin/resources">Resources</Link>
            <Link className="btn btn--outline btn--sm" to="/admin/media">Media</Link>
            <Link className="btn btn--outline btn--sm" to="/admin/settings">Settings</Link>
          </div>
        </div>
      </div>

      {/* 14-day Enquiries + Consultations Chart */}
      <div className="card">
        <h2 style={{ fontSize: '1.15rem', marginBottom: '12px' }}>Submissions (Last 14 Days)</h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(14, minmax(0, 1fr))',
            alignItems: 'end',
            gap: '6px',
            height: '120px',
            paddingTop: '12px'
          }}
        >
          {(data.dailySeries || []).map((d) => {
            const total = (d.enquiries || 0) + (d.consultations || 0);
            const pct = Math.max(6, Math.round((total / maxDay) * 100));
            return (
              <div
                key={d.date}
                title={`${d.date}: ${d.enquiries} enquiries, ${d.consultations} consultations`}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: '4px' }}
              >
                <div
                  style={{
                    width: '100%',
                    height: `${pct}%`,
                    backgroundColor: total > 0 ? 'var(--green-700)' : 'var(--border)',
                    borderRadius: '4px 4px 0 0'
                  }}
                />
                <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{d.date.slice(8)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Items */}
      <div className="split-grid" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ fontSize: '1.05rem' }}>Recent Enquiries</h3>
          {data.recentEnquiries.length === 0 ? (
            <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>No enquiries yet.</p>
          ) : (
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: '10px' }}>
              {data.recentEnquiries.map((e) => (
                <li key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 'var(--fs-sm)' }}>{e.name}</div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{e.service_needed}</div>
                  </div>
                  <span className="pill">{e.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1.05rem' }}>Recent Consultation Requests</h3>
          {data.recentConsultations.length === 0 ? (
            <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>No consultation requests yet.</p>
          ) : (
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: '10px' }}>
              {data.recentConsultations.map((c) => (
                <li key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 'var(--fs-sm)' }}>{c.name}</div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
                      {c.preferred_date} &middot; {c.preferred_mode}
                    </div>
                  </div>
                  <span className="pill">{c.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
