import { Link } from 'react-router-dom';
import { CtaBand } from '../components/CtaBand';
import { ServiceIcon } from '../components/Icons';
import { PageBanner } from '../components/PageBanner';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function ServicesCategoryPage({ category }) {
  const { content, services } = useSite();
  const { seo } = content;
  const isIt = category === 'it';
  const items = services.filter((s) => s.category === category);

  useDocumentMeta({
    title: isIt ? seo?.servicesIt?.title : seo?.servicesBanking?.title,
    description: isIt ? seo?.servicesIt?.description : seo?.servicesBanking?.description,
    path: isIt ? '/services/it' : '/services/banking',
    breadcrumbs: [
      { label: 'Home', to: '/' },
      { label: 'Our Services', to: '/services' },
      { label: isIt ? 'IT Services' : 'Banking Services' }
    ]
  });

  return (
    <>
      <PageBanner
        eyebrow={isIt ? 'IT Services' : 'Banking Services'}
        title={isIt ? 'Practical technology and digital support' : 'Structured banking documentation and process support'}
        description={
          isIt
            ? 'Websites, business software, office networks, cybersecurity hygiene, cloud setup, and ongoing helpdesk support.'
            : 'Account opening documentation, loan application assembly, KYC coordination, digital payment workflows, and financial process advisory.'
        }
        imageKey={isIt ? 'service-it-dev' : 'service-banking'}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Our Services', to: '/services' },
          { label: isIt ? 'IT Services' : 'Banking Services' }
        ]}
      >
        <div style={{ marginTop: '20px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <Link className="btn btn--primary" to={`/contact?service=${encodeURIComponent(isIt ? 'IT services' : 'Banking services')}`}>
            <span>Enquire about {isIt ? 'IT services' : 'Banking services'}</span>
            <span className="btn__arrow" aria-hidden="true">&rarr;</span>
          </Link>
          <Link className="btn btn--outline" to={isIt ? '/services/banking' : '/services/it'}>
            View {isIt ? 'Banking services' : 'IT services'}
          </Link>
        </div>
      </PageBanner>

      <section className="band">
        <div className="container">
          <div className="services-grid services-grid--five">
            {items.map((s) => (
              <article key={s.slug} className="card service-card">
                <span className="service-card__icon">
                  <ServiceIcon name={s.icon} />
                </span>
                <h2 style={{ fontSize: '1.25rem', margin: 0 }}>{s.title}</h2>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
                  {s.shortDescription}
                </p>
                <ul className="check-list">
                  {(s.includes || []).slice(0, 3).map((inc) => (
                    <li key={inc}>{inc}</li>
                  ))}
                </ul>
                <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Link className="service-card__link" to={`/services/${s.slug}`}>
                    <span>Full details</span>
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
