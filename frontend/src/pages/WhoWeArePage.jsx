import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { CtaBand } from '../components/CtaBand';
import { PageBanner } from '../components/PageBanner';
import { StockPhoto } from '../components/StockPhoto';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useParallax, useReveal } from '../hooks/useReveal';

export function WhoWeArePage() {
  const { content } = useSite();
  const { whoWeAre, seo } = content;
  const insetRef = useRef(null);

  useReveal();
  useParallax(insetRef, 22);

  useDocumentMeta({
    title: seo?.whoWeAre?.title,
    description: seo?.whoWeAre?.description,
    path: '/who-we-are',
    breadcrumbs: [
      { label: 'Home', to: '/' },
      { label: 'Who We Are', to: '/who-we-are' }
    ]
  });

  return (
    <>
      <PageBanner
        eyebrow={whoWeAre?.eyebrow}
        title={whoWeAre?.heading}
        description={whoWeAre?.lead}
        imageKey={whoWeAre?.imageKey || 'who-collab'}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Who We Are' }
        ]}
      />

      <section className="band">
        <div className="container reveal">
          <div className="split-grid" style={{ marginBottom: '48px' }}>
            <div>
              <h2>Company Overview</h2>
              {(whoWeAre?.paragraphs || []).map((p) => (
                <p key={p} style={{ color: 'var(--text-muted)' }}>
                  {p}
                </p>
              ))}
            </div>

            <div className="collage-pair">
              <div className="collage-pair__main photo-reveal">
                {/* STOCK PHOTO - replace with real company photos */}
                <StockPhoto imageKey="who-collab" />
              </div>
              <div ref={insetRef} className="collage-pair__inset photo-reveal">
                {/* STOCK PHOTO - replace with real company photos */}
                <StockPhoto imageKey="hero-documents" sizes="360px" />
              </div>
              <span className="collage-pair__badge">
                Clarity
                <br />
                Care
              </span>
            </div>
          </div>

          <h2 style={{ marginBottom: '20px' }}>{whoWeAre?.valuesHeading || 'Our Core Values'}</h2>
          <div className="values-grid">
            {(whoWeAre?.values || []).map((val, idx) => (
              <article key={val.name} className="card">
                <span className="value-card__index">0{idx + 1}</span>
                <h3>{val.name}</h3>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
                  {val.description}
                </p>
              </article>
            ))}
          </div>

          {whoWeAre?.showPlaceholders && Array.isArray(whoWeAre.placeholders) && (
            <div style={{ marginTop: '48px', paddingTop: '32px', borderTop: '1px dashed var(--border-strong)' }}>
              <h3>{whoWeAre.placeholdersHeading}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-sm)', marginBottom: '20px' }}>
                {whoWeAre.placeholdersNote}
              </p>
              <div className="values-grid">
                {whoWeAre.placeholders.map((item) => (
                  <article key={item.title} className="card" style={{ borderStyle: 'dashed', background: 'var(--surface-soft)' }}>
                    <span className="pill" style={{ marginBottom: '10px' }}>{item.label}</span>
                    <h4 style={{ fontSize: '1.05rem', marginBottom: '6px' }}>{item.title}</h4>
                    <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>{item.text}</p>
                  </article>
                ))}
              </div>
            </div>
          )}

          <div style={{ marginTop: '32px' }}>
            <Link className="btn btn--primary" to="/contact">
              <span>Contact Recardian Solutions LLP</span>
              <span className="btn__arrow" aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
