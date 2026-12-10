import { Link, useLocation } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function ThankYouPage() {
  const { content } = useSite();
  const { company } = content;
  const location = useLocation();
  const state = location.state || {};
  const isConsultation = state.kind === 'consultation';

  useDocumentMeta({
    title: 'Thank You | Recardian Solutions LLP',
    description: 'Your submission has been received by Recardian Solutions LLP.',
    path: '/thank-you',
    breadcrumbs: [
      { label: 'Home', to: '/' },
      { label: 'Thank You' }
    ]
  });

  return (
    <section className="band band--soft">
      <div className="container" style={{ maxWidth: '720px' }}>
        <div className="card" style={{ padding: '40px 28px' }}>
          <span className="pill pill--success" style={{ marginBottom: '16px' }}>
            {isConsultation ? 'Consultation Request Received' : 'Enquiry Received'}
          </span>
          <h1>
            Thank you{state.name ? `, ${state.name}` : ''}
          </h1>
          <p className="section-lead" style={{ marginBottom: '20px' }}>
            {isConsultation
              ? 'Your consultation request has been recorded. Please note that a requested date and time slot is confirmed only after our team speaks with you.'
              : 'Your enquiry has been recorded for Recardian Solutions LLP. Our team will review your message and respond directly.'}
          </p>

          {(state.service || state.preferredDate) && (
            <div className="card" style={{ background: 'var(--surface-soft)', marginBottom: '24px' }}>
              <ul style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '6px', fontSize: 'var(--fs-sm)' }}>
                {state.service && <li><strong>Service:</strong> {state.service}</li>}
                {state.preferredDate && <li><strong>Requested Date:</strong> {state.preferredDate}</li>}
                {state.preferredTime && <li><strong>Requested Time:</strong> {state.preferredTime}</li>}
                {state.preferredMode && <li><strong>Mode:</strong> {state.preferredMode}</li>}
              </ul>
            </div>
          )}

          <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', marginBottom: '24px' }}>
            If your matter is urgent, you can call{' '}
            <a href={company?.phoneHref || 'tel:+919968776694'} style={{ fontWeight: 600 }}>
              {company?.phoneDisplay}
            </a>{' '}
            or email{' '}
            <a href={`mailto:${company?.email}`} style={{ fontWeight: 600 }}>
              {company?.email}
            </a>.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <Link className="btn btn--primary" to="/">Return Home</Link>
            <Link className="btn btn--outline" to="/services">Explore Services</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
