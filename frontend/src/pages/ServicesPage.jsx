import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CtaBand } from '../components/CtaBand';
import { ServiceIcon } from '../components/Icons';
import { PageBanner } from '../components/PageBanner';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function ServicesPage() {
  const { content, services } = useSite();
  const { seo } = content;
  const [tab, setTab] = useState('it');

  useDocumentMeta({
    title: seo?.services?.title,
    description: seo?.services?.description,
    path: '/services',
    breadcrumbs: [
      { label: 'Home', to: '/' },
      { label: 'Our Services', to: '/services' }
    ]
  });

  const activeList = services.filter((s) => s.category === tab);

  return (
    <>
      <PageBanner
        eyebrow="Our Services"
        title="IT services and banking services, clearly structured"
        description="Select a category below to review each service or visit the dedicated category landing page."
        imageKey={tab === 'it' ? 'service-it-dev' : 'service-banking'}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Our Services' }
        ]}
      >
        <div style={{ marginTop: '20px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <Link className="btn btn--outline" to="/services/it">IT services page</Link>
          <Link className="btn btn--outline" to="/services/banking">Banking services page</Link>
        </div>
      </PageBanner>

      <section className="band">
        <div className="container">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '28px' }}>
            <div className="services-switch" role="tablist" aria-label="Switch service category">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'it'}
                className={`services-tab${tab === 'it' ? ' is-active' : ''}`}
                onClick={() => setTab('it')}
              >
                IT services ({services.filter((s) => s.category === 'it').length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'banking'}
                className={`services-tab${tab === 'banking' ? ' is-active' : ''}`}
                onClick={() => setTab('banking')}
              >
                Banking services ({services.filter((s) => s.category === 'banking').length})
              </button>
            </div>
            <Link className="btn btn--primary" to="/book-consultation">
              <span>Book a consultation</span>
              <span className="btn__arrow" aria-hidden="true">&rarr;</span>
            </Link>
          </div>

          <div className="services-grid services-grid--five">
            {activeList.map((s) => (
              <article key={s.slug} className="card service-card">
                <span className="service-card__icon">
                  <ServiceIcon name={s.icon} />
                </span>
                <h2 style={{ fontSize: '1.25rem', margin: 0 }}>{s.title}</h2>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
                  {s.shortDescription}
                </p>
                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
                  <Link className="service-card__link" to={`/services/${s.slug}`}>
                    <span>Details</span>
                    <span className="service-card__link-arrow" aria-hidden="true">&rarr;</span>
                  </Link>
                  <Link className="btn btn--outline btn--sm" to={`/contact?service=${encodeURIComponent(s.title)}`}>
                    Enquire
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
