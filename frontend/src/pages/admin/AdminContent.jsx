import { useEffect, useState } from 'react';
import { useSite } from '../../context/SiteContext';
import { apiFetch } from '../../utils/api';

export function AdminContent() {
  const { refreshSiteData } = useSite();
  const [data, setData] = useState(null);
  const [seo, setSeo] = useState(null);
  const [section, setSection] = useState('hero');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/admin/content')
      .then((res) => {
        setData(res.data || {});
        setSeo(res.seo || {});
      })
      .catch((err) => setError(err.message));
  }, []);

  async function handlePublish() {
    setStatus('');
    setError('');
    try {
      await apiFetch('/api/admin/content', {
        method: 'PUT',
        body: JSON.stringify({ data, seo })
      });
      await refreshSiteData();
      setStatus('Published content and SEO changes to the live site.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRevert() {
    if (!window.confirm('Revert all site content and SEO fields back to defaults?')) return;
    setStatus('');
    setError('');
    try {
      const res = await apiFetch('/api/admin/content/revert', { method: 'POST' });
      setData(res.data);
      setSeo(res.seo);
      await refreshSiteData();
      setStatus('Reverted content and SEO back to defaults.');
    } catch (err) {
      setError(err.message);
    }
  }

  if (!data || !seo) {
    return <div className="card"><div className="skeleton" style={{ height: '140px' }} /></div>;
  }

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <h1 style={{ fontSize: '1.6rem', margin: 0 }}>Content &amp; SEO Editor</h1>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => setPreviewOpen((p) => !p)}>
            {previewOpen ? 'Hide Preview' : 'Preview Changes'}
          </button>
          <button type="button" className="btn btn--outline btn--sm" onClick={handleRevert}>
            Revert to Default
          </button>
          <button type="button" className="btn btn--primary btn--sm" onClick={handlePublish}>
            Publish Changes
          </button>
        </div>
      </div>

      {status && <div className="form-status form-status--success">{status}</div>}
      {error && <div className="form-status form-status--error">{error}</div>}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {[
          ['hero', 'Home Hero'],
          ['about', 'About'],
          ['whoWeAre', 'Who We Are'],
          ['howWeWork', 'How We Work'],
          ['ctaBand', 'CTA Band'],
          ['contact', 'Contact & Checklist'],
          ['footer', 'Footer Disclaimer'],
          ['legal', 'Legal Pages'],
          ['seo', 'Per-Page SEO']
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={`chip${section === k ? ' is-active' : ''}`}
            onClick={() => setSection(k)}
          >
            {label}
          </button>
        ))}
      </div>

      {previewOpen && (
        <div className="card" style={{ background: 'var(--surface-soft)' }}>
          <span className="pill" style={{ marginBottom: '8px' }}>Draft Preview</span>
          <h2 style={{ fontSize: '1.25rem' }}>{data.hero?.slides?.[0]?.heading}</h2>
          <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>{data.hero?.slides?.[0]?.description}</p>
          <p style={{ fontSize: 'var(--fs-sm)' }}><strong>About:</strong> {data.about?.heading}</p>
          <p style={{ fontSize: 'var(--fs-sm)', margin: 0 }}><strong>Footer disclaimer:</strong> {data.footer?.disclaimer}</p>
        </div>
      )}

      {section === 'hero' && (
        <div className="card form-grid">
          <div className="field-float">
            <label htmlFor="c-hero-eyebrow">Hero Eyebrow</label>
            <input
              id="c-hero-eyebrow"
              value={data.hero?.eyebrow || ''}
              onChange={(e) => setData({ ...data, hero: { ...data.hero, eyebrow: e.target.value } })}
            />
          </div>
          {(data.hero?.slides || []).map((slide, idx) => (
            <div key={slide.id} className="card" style={{ background: 'var(--surface-soft)', display: 'grid', gap: '12px' }}>
              <strong>Slide {idx + 1}: {slide.tabLabel}</strong>
              <div className="field-float">
                <label htmlFor={`slide-h-${idx}`}>Heading</label>
                <input
                  id={`slide-h-${idx}`}
                  value={slide.heading}
                  onChange={(e) => {
                    const slides = [...data.hero.slides];
                    slides[idx] = { ...slide, heading: e.target.value };
                    setData({ ...data, hero: { ...data.hero, slides } });
                  }}
                />
              </div>
              <div className="field-float">
                <label htmlFor={`slide-d-${idx}`}>Description</label>
                <textarea
                  id={`slide-d-${idx}`}
                  value={slide.description}
                  onChange={(e) => {
                    const slides = [...data.hero.slides];
                    slides[idx] = { ...slide, description: e.target.value };
                    setData({ ...data, hero: { ...data.hero, slides } });
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'about' && (
        <div className="card form-grid">
          <div className="field-float">
            <label htmlFor="c-about-h">About Heading</label>
            <input
              id="c-about-h"
              value={data.about?.heading || ''}
              onChange={(e) => setData({ ...data, about: { ...data.about, heading: e.target.value } })}
            />
          </div>
          <div className="field-float">
            <label htmlFor="c-about-lead">About Lead</label>
            <textarea
              id="c-about-lead"
              value={data.about?.lead || ''}
              onChange={(e) => setData({ ...data, about: { ...data.about, lead: e.target.value } })}
            />
          </div>
          <div className="field-float">
            <label htmlFor="c-about-p">Paragraphs (blank line separated)</label>
            <textarea
              id="c-about-p"
              value={(data.about?.paragraphs || []).join('\n\n')}
              onChange={(e) =>
                setData({
                  ...data,
                  about: { ...data.about, paragraphs: e.target.value.split(/\n{2,}/).filter(Boolean) }
                })
              }
            />
          </div>
        </div>
      )}

      {section === 'whoWeAre' && (
        <div className="card form-grid">
          <div className="field-float">
            <label htmlFor="c-who-h">Who We Are Heading</label>
            <input
              id="c-who-h"
              value={data.whoWeAre?.heading || ''}
              onChange={(e) => setData({ ...data, whoWeAre: { ...data.whoWeAre, heading: e.target.value } })}
            />
          </div>
          <div className="field-float">
            <label htmlFor="c-who-p">Paragraphs (blank line separated)</label>
            <textarea
              id="c-who-p"
              value={(data.whoWeAre?.paragraphs || []).join('\n\n')}
              onChange={(e) =>
                setData({
                  ...data,
                  whoWeAre: { ...data.whoWeAre, paragraphs: e.target.value.split(/\n{2,}/).filter(Boolean) }
                })
              }
            />
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={Boolean(data.whoWeAre?.showPlaceholders)}
              onChange={(e) =>
                setData({ ...data, whoWeAre: { ...data.whoWeAre, showPlaceholders: e.target.checked } })
              }
            />
            Show credential placeholder cards on Who We Are
          </label>
        </div>
      )}

      {section === 'howWeWork' && (
        <div className="card form-grid">
          <div className="field-float">
            <label htmlFor="c-hww-h">Heading</label>
            <input
              id="c-hww-h"
              value={data.howWeWork?.heading || ''}
              onChange={(e) => setData({ ...data, howWeWork: { ...data.howWeWork, heading: e.target.value } })}
            />
          </div>
          {(data.howWeWork?.steps || []).map((st, idx) => (
            <div key={idx} className="card" style={{ background: 'var(--surface-soft)', display: 'grid', gap: '10px' }}>
              <strong>Step {idx + 1}</strong>
              <div className="field-float">
                <label htmlFor={`hww-t-${idx}`}>Step Title</label>
                <input
                  id={`hww-t-${idx}`}
                  value={st.title}
                  onChange={(e) => {
                    const steps = [...data.howWeWork.steps];
                    steps[idx] = { ...st, title: e.target.value };
                    setData({ ...data, howWeWork: { ...data.howWeWork, steps } });
                  }}
                />
              </div>
              <div className="field-float">
                <label htmlFor={`hww-d-${idx}`}>Description</label>
                <textarea
                  id={`hww-d-${idx}`}
                  value={st.description}
                  onChange={(e) => {
                    const steps = [...data.howWeWork.steps];
                    steps[idx] = { ...st, description: e.target.value };
                    setData({ ...data, howWeWork: { ...data.howWeWork, steps } });
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'ctaBand' && (
        <div className="card form-grid">
          <div className="field-float">
            <label htmlFor="c-cta-h">CTA Heading</label>
            <input
              id="c-cta-h"
              value={data.ctaBand?.heading || ''}
              onChange={(e) => setData({ ...data, ctaBand: { ...data.ctaBand, heading: e.target.value } })}
            />
          </div>
          <div className="field-float">
            <label htmlFor="c-cta-d">CTA Description</label>
            <textarea
              id="c-cta-d"
              value={data.ctaBand?.description || ''}
              onChange={(e) => setData({ ...data, ctaBand: { ...data.ctaBand, description: e.target.value } })}
            />
          </div>
        </div>
      )}

      {section === 'contact' && (
        <div className="card form-grid">
          <div className="field-float">
            <label htmlFor="c-con-h">Contact Heading</label>
            <input
              id="c-con-h"
              value={data.contact?.heading || ''}
              onChange={(e) => setData({ ...data, contact: { ...data.contact, heading: e.target.value } })}
            />
          </div>
          <div className="field-float">
            <label htmlFor="c-con-chk">Prepare for Consultation Checklist (one line per item)</label>
            <textarea
              id="c-con-chk"
              value={(data.contact?.checklistItems || []).join('\n')}
              onChange={(e) =>
                setData({
                  ...data,
                  contact: { ...data.contact, checklistItems: e.target.value.split('\n').filter(Boolean) }
                })
              }
            />
          </div>
        </div>
      )}

      {section === 'footer' && (
        <div className="card form-grid">
          <div className="field-float">
            <label htmlFor="c-foot-sum">Footer Summary</label>
            <input
              id="c-foot-sum"
              value={data.footer?.summary || ''}
              onChange={(e) => setData({ ...data, footer: { ...data.footer, summary: e.target.value } })}
            />
          </div>
          <div className="field-float">
            <label htmlFor="c-foot-disc">Footer Legal Disclaimer</label>
            <textarea
              id="c-foot-disc"
              value={data.footer?.disclaimer || ''}
              onChange={(e) => setData({ ...data, footer: { ...data.footer, disclaimer: e.target.value } })}
            />
          </div>
        </div>
      )}

      {section === 'legal' && (
        <div className="card form-grid">
          {['privacy', 'terms', 'disclaimer'].map((k) => (
            <div key={k} className="card" style={{ background: 'var(--surface-soft)', display: 'grid', gap: '10px' }}>
              <strong>{data.legal?.[k]?.title || k}</strong>
              {(data.legal?.[k]?.sections || []).map((sec, idx) => (
                <div key={idx} className="field-float">
                  <label htmlFor={`leg-${k}-${idx}`}>{sec.heading}</label>
                  <textarea
                    id={`leg-${k}-${idx}`}
                    value={sec.body}
                    onChange={(e) => {
                      const nextSecs = [...data.legal[k].sections];
                      nextSecs[idx] = { ...sec, body: e.target.value };
                      setData({
                        ...data,
                        legal: { ...data.legal, [k]: { ...data.legal[k], sections: nextSecs } }
                      });
                    }}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {section === 'seo' && (
        <div className="card form-grid">
          {Object.entries(seo).map(([pageKey, meta]) => (
            <div key={pageKey} className="card" style={{ background: 'var(--surface-soft)', display: 'grid', gap: '10px' }}>
              <strong style={{ textTransform: 'capitalize' }}>{pageKey}</strong>
              <div className="field-float">
                <label htmlFor={`seo-t-${pageKey}`}>Meta Title</label>
                <input
                  id={`seo-t-${pageKey}`}
                  value={meta.title || ''}
                  onChange={(e) => setSeo({ ...seo, [pageKey]: { ...meta, title: e.target.value } })}
                />
              </div>
              <div className="field-float">
                <label htmlFor={`seo-d-${pageKey}`}>Meta Description</label>
                <textarea
                  id={`seo-d-${pageKey}`}
                  value={meta.description || ''}
                  onChange={(e) => setSeo({ ...seo, [pageKey]: { ...meta, description: e.target.value } })}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
