import { Link, useSearchParams } from 'react-router-dom';
import { ConsultationForm } from '../components/ConsultationForm';
import { PageBanner } from '../components/PageBanner';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function BookConsultationPage() {
  const { content } = useSite();
  const { consultation, contact, company, seo } = content;
  const [searchParams] = useSearchParams();
  const preselectedService = searchParams.get('service') || '';

  useDocumentMeta({
    title: seo?.bookConsultation?.title,
    description: seo?.bookConsultation?.description,
    path: '/book-consultation',
    breadcrumbs: [
      { label: 'Home', to: '/' },
      { label: 'Book a consultation', to: '/book-consultation' }
    ]
  });

  return (
    <>
      <PageBanner
        eyebrow={consultation?.eyebrow}
        title={consultation?.heading}
        description={consultation?.description}
        imageKey="hero-consultation"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Book a consultation' }
        ]}
      />

      <section className="band band--soft">
        <div className="container">
          <div className="split-grid" style={{ alignItems: 'start' }}>
            <div style={{ display: 'grid', gap: '20px' }}>
              <div className="card">
                <span className="pill pill--warn" style={{ marginBottom: '12px' }}>
                  Request only — not an instant confirmation
                </span>
                <p style={{ margin: '0 0 16px', color: 'var(--text-muted)' }}>
                  {consultation?.requestNotice}
                </p>
                <p style={{ margin: 0, fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
                  Prefer to speak straight away? Call{' '}
                  <a href={company?.phoneHref || 'tel:+919968776694'} style={{ fontWeight: 600 }}>
                    {company?.phoneDisplay}
                  </a>{' '}
                  or email{' '}
                  <a href={`mailto:${company?.email}`} style={{ fontWeight: 600 }}>
                    {company?.email}
                  </a>.
                </p>
              </div>

              <div className="card">
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{contact?.checklistHeading}</h3>
                  <span className="pill">{contact?.checklistNote || 'Helpful notes'}</span>
                </div>
                <ul className="check-list">
                  {(contact?.checklistItems || []).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <Link className="btn btn--outline" to="/contact">
                  Or send a general enquiry instead
                </Link>
              </div>
            </div>

            <div className="card">
              <h2 style={{ fontSize: '1.45rem', marginBottom: '6px' }}>Consultation Request Details</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-sm)', marginBottom: '20px' }}>
                Fields marked * are required.
              </p>
              <ConsultationForm defaultService={preselectedService} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
