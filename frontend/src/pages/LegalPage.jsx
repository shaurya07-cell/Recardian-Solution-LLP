import { PageBanner } from '../components/PageBanner';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function LegalPage({ docKey, path }) {
  const { content } = useSite();
  const doc = content.legal?.[docKey] || {
    title: 'Legal Notice',
    badge: 'Recardian Solutions LLP • Policy & Scope',
    sections: []
  };

  useDocumentMeta({
    title: `${doc.title} | Recardian Solutions LLP`,
    description: `${doc.title} for Recardian Solutions LLP (${doc.badge}).`,
    path,
    breadcrumbs: [
      { label: 'Home', to: '/' },
      { label: doc.title }
    ]
  });

  return (
    <>
      <PageBanner
        eyebrow="Legal & Policies"
        title={doc.title}
        description={doc.badge}
        imageKey="hero-documents"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: doc.title }
        ]}
      />

      <section className="band">
        <div className="container" style={{ maxWidth: '820px' }}>
          <div style={{ marginBottom: '24px' }}>
            <span className="pill">{doc.badge}</span>
          </div>

          <div style={{ display: 'grid', gap: '20px' }}>
            {(doc.sections || []).map((sec) => (
              <section key={sec.heading} className="card">
                <h2 style={{ fontSize: '1.25rem', marginBottom: '8px' }}>{sec.heading}</h2>
                <p style={{ margin: 0, color: 'var(--text-muted)' }}>{sec.body}</p>
              </section>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
