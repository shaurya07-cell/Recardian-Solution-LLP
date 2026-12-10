import { useEffect, useState } from 'react';
import { useSite } from '../../context/SiteContext';
import { apiFetch } from '../../utils/api';

const EMPTY_FAQ = { category: 'General', question: '', answer: '', isVisible: true };

export function AdminFaqs() {
  const { refreshSiteData } = useSite();
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');

  async function load() {
    const res = await apiFetch('/api/admin/faqs');
    setItems(res.faqs || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function save(e) {
    e.preventDefault();
    if (editing.id) {
      await apiFetch(`/api/admin/faqs/${editing.id}`, { method: 'PUT', body: JSON.stringify(editing) });
    } else {
      await apiFetch('/api/admin/faqs', { method: 'POST', body: JSON.stringify(editing) });
    }
    setEditing(null);
    await load();
    await refreshSiteData();
    setMsg('FAQ saved.');
  }

  async function move(idx, dir) {
    const next = [...items];
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= next.length) return;
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    setItems(next);
    await apiFetch('/api/admin/faqs/reorder', {
      method: 'POST',
      body: JSON.stringify({ ids: next.map((f) => f.id) })
    });
    await refreshSiteData();
  }

  async function remove(id) {
    if (!window.confirm('Delete this FAQ?')) return;
    await apiFetch(`/api/admin/faqs/${id}`, { method: 'DELETE' });
    await load();
    await refreshSiteData();
  }

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h1 style={{ fontSize: '1.6rem', margin: 0 }}>FAQ Manager</h1>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => setEditing(EMPTY_FAQ)}>
          + Add FAQ
        </button>
      </div>

      {msg && <div className="form-status form-status--success">{msg}</div>}

      {editing && (
        <form className="card form-grid" onSubmit={save}>
          <div className="field-float">
            <label htmlFor="faq-cat">Category</label>
            <input id="faq-cat" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} required />
          </div>
          <div className="field-float">
            <label htmlFor="faq-q">Question</label>
            <input id="faq-q" value={editing.question} onChange={(e) => setEditing({ ...editing, question: e.target.value })} required />
          </div>
          <div className="field-float">
            <label htmlFor="faq-a">Answer</label>
            <textarea id="faq-a" value={editing.answer} onChange={(e) => setEditing({ ...editing, answer: e.target.value })} required />
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit" className="btn btn--primary btn--sm">Save FAQ</button>
            <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div style={{ display: 'grid', gap: '12px' }}>
        {items.map((f, idx) => (
          <div key={f.id} className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <div style={{ maxWidth: '640px' }}>
              <span className="pill" style={{ marginBottom: '6px' }}>{f.category}</span>
              <div style={{ fontWeight: 600 }}>{f.question}</div>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="button" className="btn btn--outline btn--sm" onClick={() => move(idx, -1)} disabled={idx === 0}>Up</button>
              <button type="button" className="btn btn--outline btn--sm" onClick={() => move(idx, 1)} disabled={idx === items.length - 1}>Down</button>
              <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditing(f)}>Edit</button>
              <button type="button" className="btn btn--danger btn--sm" onClick={() => remove(f.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
