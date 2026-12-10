import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { CtaBand } from '../components/CtaBand';
import { PageBanner } from '../components/PageBanner';
import { StockPhoto } from '../components/StockPhoto';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useParallax, useReveal } from '../hooks/useReveal';

export function AboutPage() {
  const { content } = useSite();
  const { about, seo } = content;
  const insetRef = useRef(null);

  useReveal();
  useParallax(insetRef, 22);

  useDocumentMeta({
    title: seo?.about?.title,
    description: seo?.about?.description,
    path: '/about',
    breadcrumbs: [
      { label: 'Home', to: '/' },
      { label: 'About', to: '/about' }
    ]
  });

  return (
    <>
      <PageBanner
        eyebrow={about?.eyebrow}
        title={about?.heading}
        description={about?.lead}
        imageKey={about?.imageKey || 'about-office'}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'About' }
        ]}
      />

      <section className="band">
        <div className="container reveal">
          <div className="split-grid">
            <div>
              <h2>Practical, coordinated service delivery</h2>
              {(about?.paragraphs || []).map((text) => (
                <p key={text} style={{ color: 'var(--text-muted)' }}>
                  {text}
                </p>
              ))}
              <div style={{ marginTop: '24px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <Link className="btn btn--primary" to="/services">
                  <span>Explore our services</span>
                  <span className="btn__arrow" aria-hidden="true">&rarr;</span>
                </Link>
                <Link className="btn btn--outline" to="/who-we-are">
                  Who We Are
                </Link>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: '16px' }}>{about?.expectationsHeading}</h3>
              <ul className="check-list">
                {(about?.expectations || []).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="band band--soft">
        <div className="container reveal">
          <div className="split-grid">
            <div className="collage-pair">
              <div className="collage-pair__main photo-reveal">
                {/* STOCK PHOTO - replace with real company photos */}
                <StockPhoto imageKey="hero-team" />
              </div>
              <div ref={insetRef} className="collage-pair__inset photo-reveal">
                {/* STOCK PHOTO - replace with real company photos */}
                <StockPhoto imageKey="collage-notes" sizes="360px" />
              </div>
              <span className="collage-pair__badge">
                Sector 16
                <br />
                Rohini
              </span>
            </div>

            <div>
              <span className="eyebrow">Working Together</span>
              <h2>Support for businesses and individuals</h2>
              <p style={{ color: 'var(--text-muted)' }}>
                Whether you are setting up a business presence from scratch, keeping office workstations reliable, or organising documentation for banking processes, we aim to keep next steps clear and easy to follow.
              </p>
              <Link className="btn btn--outline" to="/how-we-work">
                See how we work
              </Link>
            </div>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
