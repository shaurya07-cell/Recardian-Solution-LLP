import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CtaBand } from '../components/CtaBand';
import { ChevronDownIcon, ServiceIcon } from '../components/Icons';
import { PageBanner } from '../components/PageBanner';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { NotFoundPage } from './NotFoundPage';

export function ServiceDetailPage() {
  const { slug } = useParams();
  const { services } = useSite();
  const [openFaq, setOpenFaq] = useState(0);

  const service = services.find((s) => s.slug === slug);

  useDocumentMeta({
    title: service ? service.seoTitle || `${service.title} | Recardian Solutions LLP` : 'Service Not Found',
    description: service ? service.seoDescription || service.shortDescription : '',
    path: `/services/${slug}`,
    breadcrumbs: service
      ? [
          { label: 'Home', to: '/' },
          { label: 'Our Services', to: '/services' },
          { label: service.category === 'it' ? 'IT Services' : 'Banking Services', to: `/services/${service.category}` },
          { label: service.title }
        ]
      : []
  });

  if (!service) {
    return <NotFoundPage />;
  }

  const related = services.filter((s) => s.category === service.category && s.slug !== service.slug).slice(0, 3);

  return (
    <>
      <PageBanner
        eyebrow={service.category === 'it' ? 'IT Service Detail' : 'Banking Service Detail'}
        title={service.title}
        description={service.shortDescription}
        imageKey={service.imageKey}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Our Services', to: '/services' },
          { label: service.category === 'it' ? 'IT Services' : 'Banking Services', to: `/services/${service.category}` },
          { label: service.title }
        ]}
      >
        <div style={{ marginTop: '20px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <Link className="btn btn--primary" to={`/contact?service=${encodeURIComponent(service.title)}`}>
            Enquire about this service
          </Link>
          <Link className="btn btn--outline" to={`/book-consultation?service=${encodeURIComponent(service.title)}`}>
            Request a consultation
          </Link>
        </div>
      </PageBanner>

      <section className="band">
        <div className="container">
          <div className="split-grid" style={{ alignItems: 'start' }}>
            <div>
              <span className="pill" style={{ marginBottom: '12px' }}>
                {service.category === 'it' ? 'IT Services' : 'Banking Support'}
              </span>
              <h2>Overview</h2>
              <p style={{ color: 'var(--text-muted)' }}>{service.overview}</p>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: '16px' }}>What this may include</h3>
              <ul className="check-list">
                {(service.includes || []).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {Array.isArray(service.faqs) && service.faqs.length > 0 && (
        <section className="band band--soft">
          <div className="container">
            <div className="section-header">
              <span className="eyebrow">Service Questions</span>
              <h2>Frequently asked about {service.title}</h2>
            </div>

            <div className="faq-list">
              {service.faqs.map((f, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={f.q} className="faq-item">
                    <button
                      type="button"
                      className="faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    >
                      <span>{f.q}</span>
                      <ChevronDownIcon />
                    </button>
                    {isOpen && (
                      <div className="faq-panel">
                        <p style={{ margin: 0 }}>{f.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <section className="band">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">Related Services</span>
            <h2>Other {service.category === 'it' ? 'IT services' : 'Banking services'}</h2>
          </div>

          <div className="services-grid">
            {related.map((r) => (
              <article key={r.slug} className="card service-card">
                <span className="service-card__icon">
                  <ServiceIcon name={r.icon} />
                </span>
                <h3 style={{ margin: 0 }}>{r.title}</h3>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
                  {r.shortDescription}
                </p>
                <Link className="service-card__link" to={`/services/${r.slug}`}>
                  View service &rarr;
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
