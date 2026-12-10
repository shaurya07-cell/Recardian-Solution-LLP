import { useCallback, useEffect, useState } from 'react';
import { apiFetch, apiUrl } from '../../utils/api';

const STATUSES = ['New', 'Contacted', 'Closed'];

export function AdminLeads({ kind }) {
  const isConsult = kind === 'consultations';
  const endpoint = isConsult ? '/api/admin/consultations' : '/api/admin/enquiries';

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [showSpam, setShowSpam] = useState(false);
  const [selected, setSelected] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [error, setError] = useState('');

  const loadRows = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        search,
        status: statusFilter,
        service: serviceFilter,
        from: fromDate,
        to: toDate,
        spam: showSpam ? '1' : '0'
      });
      const res = await apiFetch(`${endpoint}?${qs.toString()}`);
      setRows(isConsult ? res.consultations || [] : res.enquiries || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [endpoint, isConsult, search, statusFilter, serviceFilter, fromDate, toDate, showSpam]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  async function updateRow(id, patch) {
    const res = await apiFetch(`${endpoint}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch)
    });
    const updated = isConsult ? res.consultation : res.enquiry;
    setRows((prev) => prev.map((r) => (r.id === id ? updated : r)));
    if (selected?.id === id) setSelected(updated);
    if (patch.is_spam !== undefined) {
      loadRows();
    }
  }

  async function deleteRow(id) {
    if (!window.confirm('Delete this record permanently?')) return;
    await apiFetch(`${endpoint}/${id}`, { method: 'DELETE' });
    setSelected(null);
    loadRows();
  }

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <h1 style={{ fontSize: '1.6rem', margin: 0 }}>
          {isConsult ? 'Consultation Requests' : 'Enquiries'}
        </h1>
        <a className="btn btn--outline btn--sm" href={apiUrl(`${endpoint}/export.csv`)}>
          Export CSV
        </a>
      </div>

      {/* Filters */}
      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
        <div className="field-float">
          <label htmlFor="lead-search">Search</label>
          <input id="lead-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, phone, email..." />
        </div>
        <div className="field-float">
          <label htmlFor="lead-status">Status</label>
          <select id="lead-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="field-float">
          <label htmlFor="lead-service">Service</label>
          <input id="lead-service" type="text" value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)} placeholder="Exact service..." />
        </div>
        <div className="field-float">
          <label htmlFor="lead-from">From Date</label>
          <input id="lead-from" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </div>
        <div className="field-float">
          <label htmlFor="lead-to">To Date</label>
          <input id="lead-to" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: 'var(--fs-sm)', fontWeight: 600 }}>
            <input type="checkbox" checked={showSpam} onChange={(e) => setShowSpam(e.target.checked)} />
            Show spam
          </label>
        </div>
      </div>

      {error && <div className="form-status form-status--error">{error}</div>}

      {loading ? (
        <div className="card"><div className="skeleton" style={{ height: '120px' }} /></div>
      ) : rows.length === 0 ? (
        <div className="card"><p style={{ margin: 0, color: 'var(--text-muted)' }}>No matching records found.</p></div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="card admin-table-wrap" style={{ padding: 0 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--fs-sm)' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)', background: 'var(--surface-soft)' }}>
                  <th style={{ padding: '12px' }}>Visitor</th>
                  <th style={{ padding: '12px' }}>Service</th>
                  {isConsult && <th style={{ padding: '12px' }}>Preferred Slot</th>}
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px' }}>Submitted</th>
                  <th style={{ padding: '12px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontWeight: 600 }}>{r.name}</div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{r.phone || r.email}</div>
                    </td>
                    <td style={{ padding: '12px' }}>{r.service_needed}</td>
                    {isConsult && (
                      <td style={{ padding: '12px' }}>
                        <div>{r.preferred_date}</div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{r.preferred_time} ({r.preferred_mode})</div>
                      </td>
                    )}
                    <td style={{ padding: '12px' }}>
                      <select
                        aria-label={`Status for ${r.name}`}
                        value={r.status}
                        onChange={(e) => updateRow(r.id, { status: e.target.value })}
                        style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border-strong)', background: 'var(--bg)', color: 'var(--text)' }}
                      >
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: '12px', fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{r.created_at}</td>
                    <td style={{ padding: '12px' }}>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => {
                          setSelected(r);
                          setNotesDraft(r.internal_notes || '');
                        }}
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="admin-card-list">
            {rows.map((r) => (
              <article key={r.id} className="card" style={{ display: 'grid', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{r.name}</strong>
                  <span className="pill">{r.status}</span>
                </div>
                <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
                  {r.service_needed} &middot; {r.phone || r.email}
                </div>
                {isConsult && (
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
                    Slot: {r.preferred_date} ({r.preferred_time}) &middot; {r.preferred_mode}
                  </div>
                )}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <select
                    aria-label={`Status for ${r.name}`}
                    value={r.status}
                    onChange={(e) => updateRow(r.id, { status: e.target.value })}
                    style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border-strong)' }}
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={() => {
                      setSelected(r);
                      setNotesDraft(r.internal_notes || '');
                    }}
                  >
                    Details
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {/* Details & Internal Notes Panel */}
      {selected && (
        <div className="card" role="region" aria-label="Selected record details">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h2 style={{ fontSize: '1.25rem', margin: 0 }}>{selected.name} (#{selected.id})</h2>
            <button type="button" className="btn btn--outline btn--sm" onClick={() => setSelected(null)}>Close</button>
          </div>
          <p style={{ fontSize: 'var(--fs-sm)', margin: '0 0 8px' }}>
            <strong>Service:</strong> {selected.service_needed} &middot; <strong>Phone:</strong> {selected.phone || '—'} &middot; <strong>Email:</strong> {selected.email || '—'}
          </p>
          {isConsult && (
            <p style={{ fontSize: 'var(--fs-sm)', margin: '0 0 8px' }}>
              <strong>Requested:</strong> {selected.preferred_date} | {selected.preferred_time} | {selected.preferred_mode}
            </p>
          )}
          <p style={{ fontSize: 'var(--fs-sm)', background: 'var(--surface-soft)', padding: '12px', borderRadius: '8px' }}>
            {selected.message || '(No message provided)'}
          </p>

          <div className="field-float" style={{ marginBottom: '12px' }}>
            <label htmlFor="lead-notes">Internal Notes</label>
            <textarea id="lead-notes" value={notesDraft} onChange={(e) => setNotesDraft(e.target.value)} />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button type="button" className="btn btn--primary btn--sm" onClick={() => updateRow(selected.id, { internal_notes: notesDraft })}>
              Save Notes
            </button>
            <button type="button" className="btn btn--outline btn--sm" onClick={() => updateRow(selected.id, { is_spam: !selected.is_spam })}>
              {selected.is_spam ? 'Not Spam' : 'Mark Spam'}
            </button>
            <button type="button" className="btn btn--danger btn--sm" onClick={() => deleteRow(selected.id)}>
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
