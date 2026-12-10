import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CopyButton } from '../components/CopyButton';
import { CtaBand } from '../components/CtaBand';
import { WhatsAppIcon } from '../components/Icons';
import { PageBanner } from '../components/PageBanner';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { apiFetch } from '../utils/api';
import { NotFoundPage } from './NotFoundPage';

export function ResourceDetailPage() {
  const { slug } = useParams();
  const { posts, content } = useSite();
  const [fetchedPost, setFetchedPost] = useState(null);
  const [checkedRemote, setCheckedRemote] = useState(false);

  const localMatch = posts.find((p) => p.slug === slug);
  const post = localMatch || fetchedPost;

  useEffect(() => {
    if (localMatch) return;
    let active = true;
    apiFetch(`/api/posts/${slug}`)
      .then((res) => {
        if (active && res?.post) setFetchedPost(res.post);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckedRemote(true);
      });
    return () => {
      active = false;
    };
  }, [slug, localMatch]);

  useDocumentMeta({
    title: post ? post.seoTitle || `${post.title} | Recardian Solutions LLP` : 'Article',
    description: post ? post.seoDescription || post.excerpt : '',
    path: `/resources/${slug}`,
    breadcrumbs: post
      ? [
          { label: 'Home', to: '/' },
          { label: 'Resources', to: '/resources' },
          { label: post.title }
        ]
      : []
  });

  if (!post && checkedRemote) {
    return <NotFoundPage />;
  }

  if (!post) {
    return (
      <section className="band">
        <div className="container">
          <div className="skeleton" style={{ width: '60%', height: '32px', marginBottom: '16px' }} />
          <div className="skeleton" style={{ width: '90%', height: '18px', marginBottom: '12px' }} />
          <div className="skeleton" style={{ width: '80%', height: '18px' }} />
        </div>
      </section>
    );
  }

  const shareUrl = `${content.company?.canonicalUrl || 'https://recardiansolutions.com'}/resources/${post.slug}`;
  const whatsappShare = `https://wa.me/?text=${encodeURIComponent(`${post.title} - ${shareUrl}`)}`;
  const paragraphs = Array.isArray(post.body) ? post.body : String(post.body || '').split(/\n{2,}/);

  return (
    <>
      <PageBanner
        eyebrow={post.category}
        title={post.title}
        description={post.excerpt}
        imageKey={post.coverImage || 'resource-guide'}
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Resources', to: '/resources' },
          { label: post.title }
        ]}
      />

      <section className="band">
        <div className="container" style={{ maxWidth: '820px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', paddingBottom: '20px', marginBottom: '24px', borderBottom: '1px solid var(--border)' }}>
            <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
              Published: {post.publishedAt}
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <CopyButton text={shareUrl} label="Copy article link" />
              <a className="btn btn--outline btn--sm" href={whatsappShare} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon size={14} />
                <span>Share on WhatsApp</span>
              </a>
            </div>
          </div>

          <article style={{ display: 'grid', gap: '16px' }}>
            {paragraphs.map((para, idx) => (
              <p key={idx} style={{ margin: 0 }}>{para}</p>
            ))}
          </article>

          <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <Link className="btn btn--outline" to="/resources">&larr; Back to Resources</Link>
            <Link className="btn btn--primary" to="/contact">Send an enquiry</Link>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
