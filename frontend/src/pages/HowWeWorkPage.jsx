import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CtaBand } from '../components/CtaBand';
import { PageBanner } from '../components/PageBanner';
import { StockPhoto } from '../components/StockPhoto';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function HowWeWorkPage() {
  const { content } = useSite();
  const { howWeWork, seo } = content;
  const trackRef = useRef(null);
  const [progress, setProgress] = useState(0.25);

  useDocumentMeta({
    title: seo?.howWeWork?.title,
    description: seo?.howWeWork?.description,
    path: '/how-we-work',
    breadcrumbs: [
      { label: 'Home', to: '/' },
      { label: 'How We Work', to: '/how-we-work' }
    ]
  });

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setProgress(1);
      return undefined;
    }

    function update() {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewH = window.innerHeight || 800;
      const pct = Math.min(1, Math.max(0.15, (viewH * 0.78 - rect.top) / (rect.height + viewH * 0.2)));
      setProgress(pct);
    }

    window.addEventListener('scroll', update, { passive: true });
    update();
    return () => window.removeEventListener('scroll', update);
  }, []);

  const steps = howWeWork?.steps || [];

  return (
    <>
      <PageBanner
        eyebrow={howWeWork?.eyebrow}
        title={howWeWork?.heading}
        description={howWeWork?.lead}
        imageKey="hero-consultation"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'How We Work' }
        ]}
      />

      <section className="band">
        <div className="container">
          <div style={{ marginBottom: '28px' }}>
            <span className="pill">Four-stage client workflow</span>
          </div>

          <div ref={trackRef} style={{ position: 'relative' }}>
            {/* Animated progress bar */}
            <div
              aria-hidden="true"
              style={{
                height: '6px',
                borderRadius: '999px',
                backgroundColor: 'var(--border)',
                marginBottom: '28px',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: '100%',
                  backgroundColor: 'var(--accent-decor)',
                  transformOrigin: 'left center',
                  transform: `scaleX(${progress.toFixed(3)})`,
                  transition: 'transform 150ms var(--ease)'
                }}
              />
            </div>

            <div style={{ display: 'grid', gap: '24px' }}>
              {steps.map((step, idx) => (
                <article key={step.title} className="card">
                  <div className="split-grid">
                    <figure className="photo-frame" style={{ order: idx % 2 === 1 ? 2 : 1 }}>
                      {/* STOCK PHOTO - replace with real company photos */}
                      <StockPhoto imageKey={step.imageKey} sizes="(max-width: 1024px) 100vw, 500px" />
                    </figure>
                    <div style={{ order: idx % 2 === 1 ? 1 : 2 }}>
                      <span className="pill" style={{ marginBottom: '10px' }}>Step 0{idx + 1}</span>
                      <h2>{step.title}</h2>
                      <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>{step.description}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div style={{ marginTop: '32px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <Link className="btn btn--primary" to="/book-consultation">Book a consultation</Link>
            <Link className="btn btn--outline" to="/contact">Send an enquiry</Link>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
