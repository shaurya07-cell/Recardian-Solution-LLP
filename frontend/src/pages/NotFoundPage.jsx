import { Link } from 'react-router-dom';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function NotFoundPage() {
  useDocumentMeta({
    title: 'Page Not Found | Recardian Solutions LLP',
    description: 'The requested page could not be found.',
    path: '/404'
  });

  return (
    <section className="band band--soft">
      <div className="container" style={{ maxWidth: '680px' }}>
        <div className="card" style={{ padding: '40px 28px' }}>
          <span className="pill" style={{ marginBottom: '16px' }}>404 — Page not found</span>
          <h1>We could not find that page</h1>
          <p className="section-lead" style={{ marginBottom: '24px' }}>
            The link may be outdated or typed incorrectly. Use the links below to browse our IT and banking support pages.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <Link className="btn btn--primary" to="/">Go to Home</Link>
            <Link className="btn btn--outline" to="/services">View Services</Link>
            <Link className="btn btn--outline" to="/contact">Contact Us</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
