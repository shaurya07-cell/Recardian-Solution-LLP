import { useEffect, useState } from 'react';
import { useSite } from '../../context/SiteContext';
import { apiFetch } from '../../utils/api';

const EMPTY_SERVICE = {
  slug: '',
  category: 'it',
  title: '',
  shortDescription: '',
  overview: '',
  includes: [],
  faqs: [],
  icon: 'browser-code',
  imageKey: 'service-it-dev',
  isVisible: true,
  seoTitle: '',
  seoDescription: ''
};

export function AdminServices() {
  const { refreshSiteData } = useSite();
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [includesText, setIncludesText] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const res = await apiFetch('/api/admin/services');
    setItems(res.services || []);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  function startEdit(s) {
    setEditing({ ...s });
    setIncludesText((s.includes || []).join('\n'));
    setMsg('');
    setError('');
  }

  async function save(e) {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      const payload = {
        ...editing,
        includes: includesText.split('\n').map((l) => l.trim()).filter(Boolean)
      };
      if (editing.id) {
        await apiFetch(`/api/admin/services/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiFetch('/api/admin/services', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      setEditing(null);
      await load();
      await refreshSiteData();
      setMsg('Saved service changes.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function move(idx, dir) {
    const next = [...items];
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= next.length) return;
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    setItems(next);
    await apiFetch('/api/admin/services/reorder', {
      method: 'POST',
      body: JSON.stringify({ ids: next.map((s) => s.id) })
    });
    await refreshSiteData();
  }

  async function toggleVisibility(s) {
    await apiFetch(`/api/admin/services/${s.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...s, isVisible: !s.isVisible })
    });
    await load();
    await refreshSiteData();
  }

  async function remove(id) {
    if (!window.confirm('Delete this service?')) return;
    await apiFetch(`/api/admin/services/${id}`, { method: 'DELETE' });
    await load();
    await refreshSiteData();
  }

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h1 style={{ fontSize: '1.6rem', margin: 0 }}>Services Manager</h1>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => startEdit(EMPTY_SERVICE)}>
          + Add Service
        </button>
      </div>

      {msg && <div className="form-status form-status--success">{msg}</div>}
      {error && <div className="form-status form-status--error">{error}</div>}

      {editing && (
        <form className="card form-grid" onSubmit={save}>
          <h2 style={{ fontSize: '1.25rem', margin: 0 }}>{editing.id ? 'Edit Service' : 'New Service'}</h2>
          <div className="field-float">
            <label htmlFor="sv-title">Title *</label>
            <input id="sv-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} required />
          </div>
          <div className="field-float">
            <label htmlFor="sv-slug">URL Slug * (lowercase-with-hyphens)</label>
            <input id="sv-slug" value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
            <div className="field-float">
              <label htmlFor="sv-cat">Category</label>
              <select id="sv-cat" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>
                <option value="it">IT services</option>
                <option value="banking">Banking services</option>
              </select>
            </div>
            <div className="field-float">
              <label htmlFor="sv-icon">Icon Key</label>
              <select id="sv-icon" value={editing.icon} onChange={(e) => setEditing({ ...editing, icon: e.target.value })}>
                <option value="browser-code">browser-code</option>
                <option value="network-nodes">network-nodes</option>
                <option value="shield-lock">shield-lock</option>
                <option value="cloud-connect">cloud-connect</option>
                <option value="headset-check">headset-check</option>
                <option value="folder-doc">folder-doc</option>
                <option value="doc-summary">doc-summary</option>
                <option value="id-verify">id-verify</option>
                <option value="card-mobile">card-mobile</option>
                <option value="compass-ledger">compass-ledger</option>
              </select>
            </div>
            <div className="field-float">
              <label htmlFor="sv-img">Photo Key or /uploads/ URL</label>
              <input id="sv-img" value={editing.imageKey} onChange={(e) => setEditing({ ...editing, imageKey: e.target.value })} required />
            </div>
          </div>
          <div className="field-float">
            <label htmlFor="sv-short">Short Description *</label>
            <textarea id="sv-short" value={editing.shortDescription} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })} required />
          </div>
          <div className="field-float">
            <label htmlFor="sv-over">Detail Overview *</label>
            <textarea id="sv-over" value={editing.overview} onChange={(e) => setEditing({ ...editing, overview: e.target.value })} required />
          </div>
          <div className="field-float">
            <label htmlFor="sv-inc">What This May Include (one per line)</label>
            <textarea id="sv-inc" value={includesText} onChange={(e) => setIncludesText(e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit" className="btn btn--primary btn--sm">Save Service</button>
            <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div style={{ display: 'grid', gap: '12px' }}>
        {items.map((s, idx) => (
          <div key={s.id} className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px' }}>
                <span className="pill">{s.category === 'it' ? 'IT' : 'Banking'}</span>
                {!s.isVisible && <span className="pill pill--warn">Hidden</span>}
              </div>
              <strong>{s.title}</strong>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>/services/{s.slug}</div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <button type="button" className="btn btn--outline btn--sm" onClick={() => move(idx, -1)} disabled={idx === 0}>Up</button>
              <button type="button" className="btn btn--outline btn--sm" onClick={() => move(idx, 1)} disabled={idx === items.length - 1}>Down</button>
              <button type="button" className="btn btn--outline btn--sm" onClick={() => toggleVisibility(s)}>{s.isVisible ? 'Hide' : 'Show'}</button>
              <button type="button" className="btn btn--outline btn--sm" onClick={() => startEdit(s)}>Edit</button>
              <button type="button" className="btn btn--danger btn--sm" onClick={() => remove(s.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
