import { useEffect, useState } from 'react';
import { useSite } from '../../context/SiteContext';
import { apiFetch } from '../../utils/api';

const EMPTY_POST = {
  slug: '',
  title: '',
  category: 'Guides',
  excerpt: '',
  body: '',
  coverImage: '/photos/resource-guide-800.webp',
  status: 'published',
  seoTitle: '',
  seoDescription: '',
  publishedAt: ''
};

export function AdminResources() {
  const { refreshSiteData } = useSite();
  const [posts, setPosts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const res = await apiFetch('/api/admin/posts');
    setPosts(res.posts || []);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  function openEdit(p) {
    setEditing({
      id: p.id,
      slug: p.slug,
      title: p.title,
      category: p.category,
      excerpt: p.excerpt,
      body: p.body,
      coverImage: p.cover_image || '',
      status: p.status,
      seoTitle: p.seo_title || '',
      seoDescription: p.seo_description || '',
      publishedAt: p.published_at || ''
    });
  }

  async function save(e) {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      if (editing.id) {
        await apiFetch(`/api/admin/posts/${editing.id}`, { method: 'PUT', body: JSON.stringify(editing) });
      } else {
        await apiFetch('/api/admin/posts', { method: 'POST', body: JSON.stringify(editing) });
      }
      setEditing(null);
      await load();
      await refreshSiteData();
      setMsg('Article saved.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete this article permanently?')) return;
    await apiFetch(`/api/admin/posts/${id}`, { method: 'DELETE' });
    await load();
    await refreshSiteData();
  }

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h1 style={{ fontSize: '1.6rem', margin: 0 }}>Resources Manager</h1>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => setEditing(EMPTY_POST)}>
          + New Article
        </button>
      </div>

      {msg && <div className="form-status form-status--success">{msg}</div>}
      {error && <div className="form-status form-status--error">{error}</div>}

      {editing && (
        <form className="card form-grid" onSubmit={save}>
          <div className="field-float">
            <label htmlFor="p-title">Title *</label>
            <input id="p-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
            <div className="field-float">
              <label htmlFor="p-slug">Slug * (lowercase-with-hyphens)</label>
              <input id="p-slug" value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} required />
            </div>
            <div className="field-float">
              <label htmlFor="p-cat">Category *</label>
              <input id="p-cat" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} required />
            </div>
            <div className="field-float">
              <label htmlFor="p-status">Status</label>
              <select id="p-status" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
          <div className="field-float">
            <label htmlFor="p-cover">Cover Image URL (from Media Library)</label>
            <input id="p-cover" value={editing.coverImage} onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })} />
          </div>
          <div className="field-float">
            <label htmlFor="p-excerpt">Excerpt *</label>
            <textarea id="p-excerpt" value={editing.excerpt} onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })} required />
          </div>
          <div className="field-float">
            <label htmlFor="p-body">Article Body * (blank line separates paragraphs)</label>
            <textarea id="p-body" style={{ minHeight: '180px' }} value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} required />
          </div>
          <div className="field-float">
            <label htmlFor="p-seot">SEO Title</label>
            <input id="p-seot" value={editing.seoTitle} onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })} />
          </div>
          <div className="field-float">
            <label htmlFor="p-seod">SEO Description</label>
            <input id="p-seod" value={editing.seoDescription} onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })} />
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit" className="btn btn--primary btn--sm">Save Article</button>
            <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div style={{ display: 'grid', gap: '12px' }}>
        {posts.map((p) => (
          <div key={p.id} className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '4px' }}>
                <span className="pill">{p.category}</span>
                <span className={`pill${p.status === 'published' ? ' pill--success' : ' pill--warn'}`}>{p.status}</span>
              </div>
              <strong>{p.title}</strong>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>/resources/{p.slug}</div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="btn btn--outline btn--sm" onClick={() => openEdit(p)}>Edit</button>
              <button type="button" className="btn btn--danger btn--sm" onClick={() => remove(p.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
