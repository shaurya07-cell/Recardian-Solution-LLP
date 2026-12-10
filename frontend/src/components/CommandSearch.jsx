import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSite } from '../context/SiteContext';

const STATIC_PAGES = [
  { type: 'Page', title: 'Home', subtitle: 'Overview of IT & Banking support', to: '/' },
  { type: 'Page', title: 'About Us', subtitle: 'Company overview and what you can expect', to: '/about' },
  { type: 'Page', title: 'Our Services', subtitle: 'Switch between IT services and Banking services', to: '/services' },
  { type: 'Page', title: 'IT Services', subtitle: 'Websites, software, networks, security, cloud, helpdesk', to: '/services/it' },
  { type: 'Page', title: 'Banking Services', subtitle: 'Accounts, loans, KYC, digital banking, advisory', to: '/services/banking' },
  { type: 'Page', title: 'Who We Are', subtitle: 'Values: Clarity, Care, Reliability', to: '/who-we-are' },
  { type: 'Page', title: 'How We Work', subtitle: '4-step process from enquiry to support', to: '/how-we-work' },
  { type: 'Page', title: 'Resources', subtitle: 'Practical guides and notes', to: '/resources' },
  { type: 'Page', title: 'FAQ', subtitle: 'Common questions and answers', to: '/faq' },
  { type: 'Page', title: 'Contact Us', subtitle: 'Phone, email, Rohini office address, enquiry form', to: '/contact' },
  { type: 'Page', title: 'Book a consultation', subtitle: 'Request a phone call or office visit slot', to: '/book-consultation' }
];

export function CommandSearch({ open, onClose }) {
  const { services, faqs, posts } = useSite();
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo(() => {
    const all = [
      ...STATIC_PAGES,
      ...services.map((s) => ({
        type: s.category === 'it' ? 'IT Service' : 'Banking Service',
        title: s.title,
        subtitle: s.shortDescription,
        to: `/services/${s.slug}`
      })),
      ...posts.map((p) => ({
        type: 'Article',
        title: p.title,
        subtitle: p.category,
        to: `/resources/${p.slug}`
      })),
      ...faqs.map((f) => ({
        type: 'FAQ',
        title: f.question,
        subtitle: f.category,
        to: `/faq?q=${encodeURIComponent(f.question.slice(0, 40))}`
      }))
    ];

    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 10);
    return all
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
          item.type.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [query, services, faqs, posts]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!open) return null;

  function go(to) {
    onClose();
    navigate(to);
  }

  function handleKeyDown(evt) {
    if (evt.key === 'Escape') {
      evt.preventDefault();
      onClose();
    } else if (evt.key === 'ArrowDown') {
      evt.preventDefault();
      setSelectedIdx((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (evt.key === 'ArrowUp') {
      evt.preventDefault();
      setSelectedIdx((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (evt.key === 'Enter' && items[selectedIdx]) {
      evt.preventDefault();
      go(items[selectedIdx].to);
    }
  }

  return (
    <div
      className="search-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Search site pages, services, FAQs, and articles"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="search-modal">
        <input
          ref={inputRef}
          type="search"
          className="search-modal__input"
          placeholder="Search services, FAQs, articles, or pages..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search query"
        />
        <ul className="search-modal__results">
          {items.length === 0 ? (
            <li style={{ padding: '16px', color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
              No matching pages, services, or FAQs found. Try another keyword or{' '}
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => go('/contact')}
              >
                Contact Us
              </button>
            </li>
          ) : (
            items.map((item, idx) => (
              <li key={`${item.type}-${item.title}`}>
                <button
                  type="button"
                  className={`search-modal__item${idx === selectedIdx ? ' is-selected' : ''}`}
                  onClick={() => go(item.to)}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 'var(--fs-sm)' }}>{item.title}</div>
                    {item.subtitle && (
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
                        {item.subtitle.slice(0, 90)}
                      </div>
                    )}
                  </div>
                  <span className="pill">{item.type}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
