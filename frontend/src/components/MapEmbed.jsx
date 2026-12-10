import { useEffect, useRef, useState } from 'react';
import { useSite } from '../context/SiteContext';

export function MapEmbed({ height = 240 }) {
  const { content } = useSite();
  const { company } = content;
  const containerRef = useRef(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || loaded || typeof IntersectionObserver !== 'function') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setLoaded(true);
          observer.disconnect();
        }
      },
      { rootMargin: '320px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loaded]);

  return (
    <div ref={containerRef} className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ height: `${height}px`, background: 'var(--surface-soft)', position: 'relative' }}>
        {loaded ? (
          <iframe
            title={`Map showing ${company?.address}`}
            src={company?.mapEmbedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            style={{ width: '100%', height: '100%', border: 0, display: 'block' }}
          />
        ) : (
          <div
            style={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              padding: '16px',
              textAlign: 'center'
            }}
          >
            <p style={{ margin: 0, fontWeight: 600, fontSize: 'var(--fs-sm)' }}>
              {company?.address}
            </p>
            <button type="button" className="btn btn--outline btn--sm" onClick={() => setLoaded(true)}>
              Load interactive map
            </button>
          </div>
        )}
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          padding: '12px 16px',
          borderTop: '1px solid var(--border)',
          fontSize: 'var(--fs-xs)',
          color: 'var(--text-muted)'
        }}
      >
        <span>{company?.locationShort}</span>
        <a href={company?.mapDirectionsUrl} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>
          Open in Maps
        </a>
      </div>
    </div>
  );
}
