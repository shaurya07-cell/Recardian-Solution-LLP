import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CtaBand } from '../components/CtaBand';
import { PageBanner } from '../components/PageBanner';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { mediaUrl } from '../utils/api';

export function ResourcesPage() {
  const { content, posts } = useSite();
  const { seo } = content;
  const [category, setCategory] = useState('All');

  useDocumentMeta({
    title: seo?.resources?.title,
    description: seo?.resources?.description,
    path: '/resources',
    breadcrumbs: [
      { label: 'Home', to: '/' },
      { label: 'Resources', to: '/resources' }
    ]
  });

  const categories = useMemo(() => {
    const cats = new Set(posts.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(cats)];
  }, [posts]);

  const filtered = category === 'All' ? posts : posts.filter((p) => p.category === category);

  return (
    <>
      <PageBanner
        eyebrow="Resources"
        title="Practical guides and notes"
        description="Articles and preparation checklists published by Recardian Solutions LLP. Articles can be created, edited, or deleted from the admin dashboard."
        imageKey="resource-guide"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Resources' }
        ]}
      />

      <section className="band">
        <div className="container">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '28px' }}>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`chip${category === cat ? ' is-active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="card">
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                No published articles in this category yet.
              </p>
            </div>
          ) : (
            <div className="services-grid">
              {filtered.map((post) => (
                <article key={post.slug} className="card service-card">
                  {post.coverImage && (
                    <div className="step-card__media">
                      {/* STOCK PHOTO - replace with real company photos */}
                      <img src={mediaUrl(post.coverImage)} alt={post.title} width="800" height="600" loading="lazy" />
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span className="pill">{post.category}</span>
                    <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{post.publishedAt}</span>
                  </div>
                  <h2 style={{ fontSize: '1.2rem', margin: 0 }}>{post.title}</h2>
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>{post.excerpt}</p>
                  <Link className="service-card__link" to={`/resources/${post.slug}`}>
                    Read article &rarr;
                  </Link>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <CtaBand />
    </>
  );
}
