import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { CommandSearch } from './CommandSearch';
import { Footer } from './Footer';
import { Header } from './Header';
import { ArrowUpIcon, PhoneIcon, WhatsAppIcon } from './Icons';

const AssistantWidget = lazy(() => import('./assistant/AssistantWidget'));

export function Layout({ children }) {
  const { content } = useSite();
  const { company } = content;
  const location = useLocation();
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [showBackTop, setShowBackTop] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [assistantReady, setAssistantReady] = useState(false);
  const lastScrollY = useRef(0);

  // Client-only idle mount for the AI assistant so SSG prerender and initial load stay lean
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => setAssistantReady(true), { timeout: 1400 });
      return () => window.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setAssistantReady(true), 700);
    return () => window.clearTimeout(timer);
  }, []);

  // Scroll to top on route change, or smooth scroll to #hash with sticky header offset
  useEffect(() => {
    setHeaderHidden(false);
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  // View Transitions API for internal SPA route clicks (fallback: CSS routeEnter animation)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof document.startViewTransition !== 'function') return undefined;

    function handleClick(e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = e.target.closest('a[href]');
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      const href = anchor.getAttribute('href') || '';
      if (!href.startsWith('/') || href.startsWith('//')) return;
      const url = new URL(href, window.location.origin);
      if (url.pathname === location.pathname && url.search === location.search && url.hash) return;

      e.preventDefault();
      document.startViewTransition(() => {
        flushSync(() => {
          navigate(url.pathname + url.search + url.hash);
        });
      });
    }

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [location.pathname, location.search, navigate]);

  // Ctrl/Cmd + K opens search
  useEffect(() => {
    function handleKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Single rAF-throttled scroll handler for header state, scroll-hide & progress bar
  useEffect(() => {
    let rafId = null;

    function update() {
      rafId = null;
      const y = window.scrollY || 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0);
      setShowBackTop(y > 420);
      setIsScrolled(y > 40);

      const delta = y - lastScrollY.current;
      if (y < 110) {
        setHeaderHidden(false);
      } else if (delta > 8) {
        setHeaderHidden(true);
      } else if (delta < -8) {
        setHeaderHidden(false);
      }
      lastScrollY.current = y;
    }

    function onScroll() {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [location.pathname]);

  const hideMobileBar =
    location.pathname.startsWith('/contact') ||
    location.pathname.startsWith('/book-consultation') ||
    location.pathname.startsWith('/admin');

  const showAssistant =
    assistantReady &&
    !location.pathname.startsWith('/admin') &&
    company?.assistantEnabled !== false;

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>

      <div className="scroll-progress" aria-hidden="true">
        <div
          className="scroll-progress__bar"
          style={{ transform: `scaleX(${scrollPct.toFixed(3)})` }}
        />
      </div>

      <Header
        onOpenSearch={() => setSearchOpen(true)}
        isScrolled={isScrolled}
        isHidden={headerHidden}
      />

      <main id="main" key={location.pathname} className="route-stage">
        {children}
      </main>

      <Footer />

      {/* Desktop Floating Call Button (appears after scrolling past hero on Home, or always on inner pages) */}
      {(location.pathname !== '/' || isScrolled) && (
        <a
          className={`desktop-float-call${showAssistant ? ' desktop-float-call--with-assistant' : ''}`}
          href={company?.phoneHref || 'tel:+919968776694'}
          aria-label={`Call ${company?.phoneDisplay}`}
        >
          <PhoneIcon size={16} />
          <span>Call {company?.phoneDisplay}</span>
        </a>
      )}

      {/* Mobile Sticky Bottom Action Bar: Call | WhatsApp | Enquire */}
      {!hideMobileBar && (
        <div className="mobile-bottom-bar" role="region" aria-label="Quick contact actions">
          <a className="btn btn--primary btn--sm" href={company?.phoneHref || 'tel:+919968776694'}>
            <PhoneIcon size={15} />
            <span>Call</span>
          </a>
          {company?.whatsappEnabled !== false ? (
            /* TODO: OWNER TO CONFIRM — Confirm WhatsApp Business usage on +91 9968776694 */
            <a
              className="btn btn--outline btn--sm"
              href={company?.whatsappHref || 'https://wa.me/919968776694'}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon size={15} />
              <span>WhatsApp</span>
            </a>
          ) : (
            <a className="btn btn--outline btn--sm" href={`mailto:${company?.email}`}>
              <span>Email</span>
            </a>
          )}
          <Link className="btn btn--outline btn--sm" to="/contact">
            <span>Enquire</span>
          </Link>
        </div>
      )}

      {showBackTop && (
        <button
          type="button"
          className={`back-to-top${showAssistant ? ' back-to-top--with-assistant' : ''}${hideMobileBar ? ' back-to-top--no-mobile-bar' : ''}`}
          aria-label="Back to top"
          onClick={() => {
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
          }}
        >
          <ArrowUpIcon />
        </button>
      )}

      <CommandSearch open={searchOpen} onClose={() => setSearchOpen(false)} />

      {showAssistant && (
        <Suspense fallback={null}>
          <AssistantWidget />
        </Suspense>
      )}
    </>
  );
}
