import { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';

export function AdminActivity() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/admin/activity')
      .then((res) => setRows(res.activity || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <h1 style={{ fontSize: '1.6rem', margin: 0 }}>Activity Log</h1>
      {loading ? (
        <div className="card"><div className="skeleton" style={{ height: '100px' }} /></div>
      ) : rows.length === 0 ? (
        <div className="card"><p style={{ margin: 0 }}>No activity logged yet.</p></div>
      ) : (
        <div className="card" style={{ display: 'grid', gap: '10px' }}>
          {rows.map((r) => (
            <div key={r.id} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '8px', borderBottom: '1px solid var(--border)', paddingBottom: '8px', fontSize: 'var(--fs-sm)' }}>
              <div>
                <span className="pill" style={{ marginRight: '8px' }}>{r.action}</span>
                <strong>{r.entity_type}</strong> {r.entity_id ? `#${r.entity_id}` : ''} — {r.details}
              </div>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
                {r.admin_email} &middot; {r.created_at}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
