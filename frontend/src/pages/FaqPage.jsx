import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CtaBand } from '../components/CtaBand';
import { ChevronDownIcon } from '../components/Icons';
import { PageBanner } from '../components/PageBanner';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function FaqPage() {
  const { content, faqs } = useSite();
  const { seo } = content;
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [category, setCategory] = useState('All');
  const [openIdx, setOpenIdx] = useState(0);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam) setQuery(qParam);
  }, [searchParams]);

  useDocumentMeta({
    title: seo?.faq?.title,
    description: seo?.faq?.description,
    path: '/faq',
    breadcrumbs: [
      { label: 'Home', to: '/' },
      { label: 'FAQ', to: '/faq' }
    ]
  });

  const categories = useMemo(() => {
    const set = new Set(faqs.map((f) => f.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [faqs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter((f) => {
      const catMatch = category === 'All' || f.category === category;
      const textMatch = !q || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [faqs, category, query]);

  return (
    <>
      <PageBanner
        eyebrow="Common Questions"
        title="Frequently asked questions"
        description="Find clear answers about starting an enquiry, our IT and banking support services, and reaching our Rohini, Delhi office."
        imageKey="hero-documents"
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'FAQ' }
        ]}
      />

      <section className="band">
        <div className="container" style={{ maxWidth: '900px' }}>
          <div style={{ display: 'grid', gap: '16px', marginBottom: '28px' }}>
            <div className="field-float">
              <label htmlFor="faq-search">Search questions</label>
              <input
                id="faq-search"
                type="search"
                placeholder="Type a keyword (e.g., KYC, website, visit, Rohini)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }} role="tablist" aria-label="FAQ categories">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={category === cat}
                  className={`chip${category === cat ? ' is-active' : ''}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="card">
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                No matching questions found. Try clearing your search or send us your question on the Contact page.
              </p>
            </div>
          ) : (
            <div className="faq-list">
              {filtered.map((item, idx) => {
                const isOpen = openIdx === idx;
                return (
                  <div key={item.question} className="faq-item">
                    <button
                      type="button"
                      className="faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    >
                      <span>{item.question}</span>
                      <ChevronDownIcon />
                    </button>
                    {isOpen && (
                      <div className="faq-panel">
                        <span className="pill" style={{ marginBottom: '8px' }}>{item.category}</span>
                        <p style={{ margin: 0 }}>{item.answer}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <CtaBand />
    </>
  );
}
