import { useEffect, useState } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { apiFetch, mediaUrl } from '../../utils/api';

export function AdminMedia() {
  const [items, setItems] = useState([]);
  const [file, setFile] = useState(null);
  const [altText, setAltText] = useState('');
  const [usedIn, setUsedIn] = useState('');
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const res = await apiFetch('/api/admin/media');
    setItems(res.media || []);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  async function handleUpload(e) {
    e.preventDefault();
    setMsg('');
    setError('');
    if (!file) {
      setError('Please choose an image file.');
      return;
    }
    if (altText.trim().length < 3) {
      setError('Alt text is required (at least 3 characters).');
      return;
    }

    const fd = new FormData();
    fd.append('file', file);
    fd.append('altText', altText.trim());
    fd.append('usedIn', usedIn.trim());

    setUploading(true);
    try {
      await apiFetch('/api/admin/media', { method: 'POST', body: fd });
      setFile(null);
      setAltText('');
      setUsedIn('');
      await load();
      setMsg('Image uploaded, converted to WebP, and added to Media Library.');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function updateAlt(item, nextAlt) {
    await apiFetch(`/api/admin/media/${item.id}`, {
      method: 'PUT',
      body: JSON.stringify({ alt_text: nextAlt, used_in: item.used_in || '' })
    });
    load();
  }

  async function remove(id) {
    if (!window.confirm('Delete this media item?')) return;
    await apiFetch(`/api/admin/media/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <h1 style={{ fontSize: '1.6rem', margin: 0 }}>Media Library</h1>

      <form className="card form-grid" onSubmit={handleUpload}>
        <h2 style={{ fontSize: '1.15rem', margin: 0 }}>Upload Image (Max 5MB, converted to WebP)</h2>
        <div>
          <label htmlFor="media-file" style={{ display: 'block', fontWeight: 600, marginBottom: '6px', fontSize: 'var(--fs-sm)' }}>
            Choose Image (JPG, PNG, WebP, AVIF) *
          </label>
          <input
            id="media-file"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            required
          />
        </div>
        <div className="field-float">
          <label htmlFor="media-alt">Descriptive Alt Text (required) *</label>
          <input
            id="media-alt"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Describe what appears in the photo..."
            required
          />
        </div>
        <div className="field-float">
          <label htmlFor="media-used">Used In (optional note)</label>
          <input
            id="media-used"
            value={usedIn}
            onChange={(e) => setUsedIn(e.target.value)}
            placeholder="e.g., About banner, Resource article..."
          />
        </div>
        <div>
          <button type="submit" className="btn btn--primary btn--sm" disabled={uploading}>
            {uploading ? 'Processing & Uploading...' : 'Upload Image'}
          </button>
        </div>
        {msg && <div className="form-status form-status--success">{msg}</div>}
        {error && <div className="form-status form-status--error">{error}</div>}
      </form>

      <div className="services-grid">
        {items.map((m) => (
          <article key={m.id} className="card" style={{ display: 'grid', gap: '10px' }}>
            <img
              src={mediaUrl(m.url)}
              alt={m.alt_text}
              width={m.width || 800}
              height={m.height || 600}
              loading="lazy"
              style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border)' }}
            />
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
              <strong>{m.filename}</strong> ({m.width}&times;{m.height})
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
              Used in: {m.used_in || 'Unassigned'}
            </div>
            <div className="field-float">
              <label htmlFor={`alt-${m.id}`}>Alt Text</label>
              <input
                id={`alt-${m.id}`}
                defaultValue={m.alt_text}
                onBlur={(e) => {
                  const val = e.target.value.trim();
                  if (val.length >= 3 && val !== m.alt_text) updateAlt(m, val);
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <CopyButton text={m.url} label="Copy URL" />
              {m.url.startsWith('/uploads/') && (
                <button type="button" className="btn btn--danger btn--sm" onClick={() => remove(m.id)}>
                  Delete
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
