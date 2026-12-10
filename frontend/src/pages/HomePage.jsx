import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CtaBand } from '../components/CtaBand';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  PhoneIcon,
  ServiceIcon
} from '../components/Icons';
import { MapEmbed } from '../components/MapEmbed';
import { StockPhoto } from '../components/StockPhoto';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useParallax, useReveal } from '../hooks/useReveal';

export function HomePage() {
  const { content, services, faqs, posts } = useSite();
  const { company, hero, quickFinder, about, whoWeAre, howWeWork, seo } = content;
  const navigate = useNavigate();

  const [slideIdx, setSlideIdx] = useState(0);
  const [prevSlideIdx, setPrevSlideIdx] = useState(-1);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [serviceTab, setServiceTab] = useState('it');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const touchStartX = useRef(null);
  const aboutInsetRef = useRef(null);

  useReveal(services.length + posts.length);
  useParallax(aboutInsetRef, 22);

  useDocumentMeta({
    title: seo?.home?.title,
    description: seo?.home?.description,
    path: '/'
  });

  const slides = hero?.slides || [];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e) => setReducedMotion(e.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    return undefined;
  }, []);

  const goToSlide = useCallback(
    (nextIndex) => {
      if (!slides.length) return;
      const wrapped = (nextIndex + slides.length) % slides.length;
      if (wrapped === slideIdx) return;
      setPrevSlideIdx(slideIdx);
      setSlideIdx(wrapped);
    },
    [slideIdx, slides.length]
  );

  const isAutoPlaying = !reducedMotion && !userPaused && !hoverPaused && !focusPaused && slides.length > 1;

  useEffect(() => {
    if (!isAutoPlaying) return undefined;
    const id = window.setInterval(() => {
      goToSlide(slideIdx + 1);
    }, 6000);
    return () => window.clearInterval(id);
  }, [isAutoPlaying, slideIdx, goToSlide]);

  const filteredServices = services.filter((s) => s.category === serviceTab);

  function handleHeroKeyDown(e) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToSlide(slideIdx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToSlide(slideIdx - 1);
    }
  }

  function handleTouchStart(e) {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  }

  function handleTouchEnd(e) {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? null;
    if (endX !== null) {
      const diff = touchStartX.current - endX;
      if (Math.abs(diff) > 40) {
        goToSlide(diff > 0 ? slideIdx + 1 : slideIdx - 1);
      }
    }
    touchStartX.current = null;
  }

  return (
    <>
      {/* 1. FULL-VIEWPORT IMAGE-LED HERO */}
      <section
        className="hero-stage"
        aria-roledescription="carousel"
        aria-label="Recardian Solutions LLP highlights"
        onMouseEnter={() => setHoverPaused(true)}
        onMouseLeave={() => setHoverPaused(false)}
        onFocus={() => setFocusPaused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setFocusPaused(false);
        }}
        onKeyDown={handleHeroKeyDown}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="hero-photos" aria-hidden="true">
          {slides.map((s, idx) => {
            const isActive = idx === slideIdx;
            const isPrev = idx === prevSlideIdx && idx !== slideIdx;
            return (
              <div
                key={s.id}
                className={`hero-photo-layer${isActive ? ' is-active' : ''}${isPrev ? ' is-prev' : ''}`}
              >
                {/* STOCK PHOTO - replace with real company photos */}
                <StockPhoto imageKey={`${s.imageKey}-wide`} eager={idx === 0} sizes="100vw" />
              </div>
            );
          })}
        </div>

        {/* 56px Circular Edge Arrows (Desktop & Tablet) */}
        <button
          type="button"
          className="hero-arrow hero-arrow--prev"
          aria-label="Previous slide"
          onClick={() => goToSlide(slideIdx - 1)}
        >
          <ArrowLeftIcon />
        </button>
        <button
          type="button"
          className="hero-arrow hero-arrow--next"
          aria-label="Next slide"
          onClick={() => goToSlide(slideIdx + 1)}
        >
          <ArrowRightIcon />
        </button>

        <div className="hero-panel-wrap">
          <div className="hero-panel">
            <svg className="hero-panel__edge" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="heroEdgeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--brass)" />
                  <stop offset="100%" stopColor="var(--accent-decor)" />
                </linearGradient>
              </defs>
              <line x1="99.6" y1="0" x2="85.6" y2="100" stroke="url(#heroEdgeGrad)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            </svg>
            <span className="eyebrow">{hero?.eyebrow}</span>

            <div className="hero-slides">
              {slides.map((s, idx) => {
                const active = idx === slideIdx;
                const Heading = idx === 0 ? 'h1' : 'h2';
                return (
                  <div
                    key={s.id}
                    className={`hero-slide${active ? ' is-active' : ''}`}
                    aria-hidden={!active}
                  >
                    <span className="hero-slide__tag">{s.tabLabel}</span>
                    <Heading className="hero-slide__title">
                      {s.heading}
                    </Heading>
                    <p className="hero-slide__desc section-lead">
                      {s.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="hero__actions">
              <Link className="btn btn--primary" to="/book-consultation">
                <span>{hero?.primaryCta || 'Book a consultation'}</span>
                <span className="btn__arrow" aria-hidden="true">&rarr;</span>
              </Link>
              <Link className="btn btn--outline" to="/services">
                <span>{hero?.secondaryCta || 'Explore our services'}</span>
              </Link>
            </div>

            <div className="hero-controls">
              <div className="hero-dots" role="tablist" aria-label="Hero topics">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === slideIdx}
                    className={`hero-dot${idx === slideIdx ? ' is-active' : ''}${
                      idx === slideIdx && isAutoPlaying ? ' is-playing' : ''
                    }`}
                    onClick={() => goToSlide(idx)}
                  >
                    <span>{s.tabLabel}</span>
                    <span className="hero-dot__progress" aria-hidden="true" />
                  </button>
                ))}
              </div>

              {!reducedMotion && (
                <button
                  type="button"
                  className="hero-dot"
                  aria-pressed={userPaused}
                  onClick={() => setUserPaused((p) => !p)}
                >
                  {userPaused ? 'Play' : 'Pause'}
                </button>
              )}
            </div>
          </div>

          <a className="hero-info-chip" href={company?.phoneHref || 'tel:+919968776694'}>
            <PhoneIcon size={15} />
            <span>{company?.locationShort} &bull; {company?.phoneDisplay}</span>
          </a>
        </div>
      </section>

      {/* 2. QUICK FINDER */}
      <section className="band band--tight band--soft" aria-label="Quick service finder">
        <div className="container">
          <div className="card quick-finder">
            <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 'var(--fs-lg)' }}>
              {quickFinder?.prompt || 'What do you need help with?'}
            </span>
            <div className="quick-finder__chips">
              {(quickFinder?.options || []).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="chip"
                  onClick={() => {
                    if (opt.id === 'it' || opt.id === 'banking') {
                      setServiceTab(opt.id);
                    }
                    navigate(opt.target);
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <svg className="divider-angle divider-angle--soft-to-white" viewBox="0 0 1440 48" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,48 L1440,0 L1440,48 Z" />
      </svg>

      {/* 3. SERVICES PREVIEW */}
      <section className="band">
        <div className="container reveal">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '16px', marginBottom: '32px' }}>
            <div className="section-header" style={{ marginBottom: 0 }}>
              <span className="eyebrow">Our Services</span>
              <h2>IT services and banking support</h2>
              <p className="section-lead">
                Switch between our two service lines or open any service for full details.
              </p>
            </div>

            <div className="services-switch" role="tablist" aria-label="Service category preview">
              <button
                type="button"
                role="tab"
                aria-selected={serviceTab === 'it'}
                className={`services-tab${serviceTab === 'it' ? ' is-active' : ''}`}
                onClick={() => setServiceTab('it')}
              >
                IT services
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={serviceTab === 'banking'}
                className={`services-tab${serviceTab === 'banking' ? ' is-active' : ''}`}
                onClick={() => setServiceTab('banking')}
              >
                Banking services
              </button>
            </div>
          </div>

          <div className="services-swipe-row services-swipe-row--five">
            {filteredServices.map((s) => (
              <article key={s.slug} className="card service-card">
                <span className="service-card__icon">
                  <ServiceIcon name={s.icon} />
                </span>
                <h3 style={{ margin: 0 }}>{s.title}</h3>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
                  {s.shortDescription}
                </p>
                <Link className="service-card__link" to={`/services/${s.slug}`}>
                  <span>View details</span>
                  <span className="service-card__link-arrow" aria-hidden="true">&rarr;</span>
                </Link>
              </article>
            ))}
          </div>

          <div style={{ marginTop: '28px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <Link className="btn btn--outline" to="/services">Compare all services</Link>
            <Link className="btn btn--outline" to={serviceTab === 'it' ? '/services/it' : '/services/banking'}>
              Explore {serviceTab === 'it' ? 'IT services' : 'Banking services'}
            </Link>
          </div>
        </div>
      </section>

      <svg className="divider-angle divider-angle--white-to-soft" viewBox="0 0 1440 48" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,48 L1440,0 L1440,48 Z" />
      </svg>

      {/* 4. ABOUT TEASER WITH OVERLAPPING COLLAGE & PARALLAX */}
      <section className="band band--soft">
        <div className="container reveal">
          <div className="split-grid">
            <div className="collage-pair">
              <div className="collage-pair__main photo-reveal">
                {/* STOCK PHOTO - replace with real company photos */}
                <StockPhoto imageKey={about?.imageKey || 'about-office'} />
              </div>
              <div ref={aboutInsetRef} className="collage-pair__inset photo-reveal">
                {/* STOCK PHOTO - replace with real company photos */}
                <StockPhoto imageKey="collage-laptop" sizes="360px" />
              </div>
              <span className="collage-pair__badge">
                Rohini, Delhi
                <br />
                IT &amp; Banking
              </span>
            </div>

            <div>
              <div className="section-header" style={{ marginBottom: '16px' }}>
                <span className="eyebrow">{about?.eyebrow}</span>
                <h2>{about?.heading}</h2>
                <p className="section-lead">{about?.lead}</p>
              </div>
              <p style={{ color: 'var(--text-muted)' }}>{about?.paragraphs?.[0]}</p>
              <div className="card" style={{ marginBottom: '24px' }}>
                <h3 style={{ fontSize: '1.05rem', marginBottom: '12px' }}>{about?.expectationsHeading}</h3>
                <ul className="check-list">
                  {(about?.expectations || []).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <Link className="btn btn--outline" to="/about">
                <span>Read more about us</span>
                <span className="btn__arrow" aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <svg className="divider-angle divider-angle--soft-to-white" viewBox="0 0 1440 48" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,48 L1440,0 L1440,48 Z" />
      </svg>

      {/* 5. WHY US (Clarity / Care / Reliability) */}
      <section className="band">
        <div className="container reveal">
          <div className="section-header">
            <span className="eyebrow">Why Us</span>
            <h2>{whoWeAre?.heading}</h2>
            <p className="section-lead">{whoWeAre?.lead}</p>
          </div>

          <div className="values-grid">
            {(whoWeAre?.values || []).map((val, idx) => (
              <article key={val.name} className="card">
                <span className="value-card__index">0{idx + 1}</span>
                <h3 style={{ marginBottom: '8px' }}>{val.name}</h3>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
                  {val.description}
                </p>
              </article>
            ))}
          </div>

          <div style={{ marginTop: '24px' }}>
            <Link className="btn btn--outline" to="/who-we-are">Learn who we are</Link>
          </div>
        </div>
      </section>

      {/* 6. HOW WE WORK TEASER */}
      <section className="band band--soft">
        <div className="container reveal">
          <div className="section-header">
            <span className="eyebrow">{howWeWork?.eyebrow}</span>
            <h2>{howWeWork?.heading}</h2>
            <p className="section-lead">{howWeWork?.lead}</p>
          </div>

          <div className="steps-grid">
            {(howWeWork?.steps || []).map((step, idx) => (
              <article key={step.title} className="card step-card">
                <div className="step-card__media photo-reveal">
                  {/* STOCK PHOTO - replace with real company photos */}
                  <StockPhoto imageKey={step.imageKey} sizes="(max-width: 768px) 92vw, 380px" />
                </div>
                <span className="pill">Step 0{idx + 1}</span>
                <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{step.title}</h3>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
                  {step.description}
                </p>
              </article>
            ))}
          </div>

          <div style={{ marginTop: '24px' }}>
            <Link className="btn btn--outline" to="/how-we-work">See full process timeline</Link>
          </div>
        </div>
      </section>

      {/* 7. RESOURCES TEASER (ONLY if posts exist) */}
      {posts.length > 0 && (
        <section className="band">
          <div className="container reveal">
            <div className="section-header">
              <span className="eyebrow">Resources</span>
              <h2>Guides and practical notes</h2>
              <p className="section-lead">Helpful checklists and articles managed by our team.</p>
            </div>

            <div className="services-grid">
              {posts.slice(0, 3).map((post) => (
                <article key={post.slug} className="card service-card">
                  {post.coverImage && (
                    <div className="step-card__media">
                      {/* STOCK PHOTO - replace with real company photos */}
                      <img src={post.coverImage} alt={post.title} width="800" height="600" loading="lazy" />
                    </div>
                  )}
                  <span className="pill">{post.category}</span>
                  <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{post.title}</h3>
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 'var(--fs-sm)' }}>
                    {post.excerpt}
                  </p>
                  <Link className="service-card__link" to={`/resources/${post.slug}`}>
                    <span>Read article</span>
                    <span className="service-card__link-arrow" aria-hidden="true">&rarr;</span>
                  </Link>
                </article>
              ))}
            </div>

            <div style={{ marginTop: '24px' }}>
              <Link className="btn btn--outline" to="/resources">View all resources</Link>
            </div>
          </div>
        </section>
      )}

      {/* 8. FAQ TEASER */}
      <section className="band band--soft">
        <div className="container reveal">
          <div className="split-grid" style={{ alignItems: 'start' }}>
            <div className="section-header">
              <span className="eyebrow">Common Questions</span>
              <h2>Frequently asked questions</h2>
              <p className="section-lead" style={{ marginBottom: '20px' }}>
                Clear answers on starting an enquiry and working with our Rohini, Delhi office.
              </p>
              <Link className="btn btn--outline" to="/faq">Browse all FAQs</Link>
            </div>

            <div className="faq-list">
              {faqs.slice(0, 4).map((item, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div key={item.question} className="faq-item">
                    <button
                      type="button"
                      className="faq-trigger"
                      aria-expanded={open}
                      onClick={() => setOpenFaqIdx(open ? -1 : idx)}
                    >
                      <span>{item.question}</span>
                      <ChevronDownIcon />
                    </button>
                    {open && (
                      <div className="faq-panel">
                        <p style={{ margin: 0 }}>{item.answer}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 9. FULL-BLEED PHOTO CTA BAND */}
      <CtaBand />

      {/* 10. CONTACT TEASER WITH MAP */}
      <section className="band">
        <div className="container reveal">
          <div className="split-grid">
            <div>
              <div className="section-header" style={{ marginBottom: '16px' }}>
                <span className="eyebrow">Contact</span>
                <h2>Visit or reach out in Rohini, Delhi</h2>
                <p className="section-lead">{company?.address}</p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <Link className="btn btn--primary" to="/contact">
                  <span>Open enquiry form</span>
                  <span className="btn__arrow" aria-hidden="true">&rarr;</span>
                </Link>
                <Link className="btn btn--outline" to="/book-consultation">
                  Request consultation
                </Link>
              </div>
            </div>

            <MapEmbed height={280} />
          </div>
        </div>
      </section>
    </>
  );
}
