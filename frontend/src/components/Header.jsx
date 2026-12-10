import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import {
  ChevronDownIcon,
  CloseIcon,
  MailIcon,
  MenuIcon,
  MoonIcon,
  PhoneIcon,
  SearchIcon,
  ServiceIcon,
  SunIcon
} from './Icons';
import { StockPhoto } from './StockPhoto';

export function Header({ onOpenSearch, isScrolled, isHidden }) {
  const { content, services, theme, toggleTheme } = useSite();
  const { company, header } = content;
  const location = useLocation();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [servicesAccordionOpen, setServicesAccordionOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const megaRef = useRef(null);

  useEffect(() => {
    setDrawerOpen(false);
    setMegaOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    function handleOutside(e) {
      if (megaRef.current && !megaRef.current.contains(e.target)) {
        setMegaOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setDrawerOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const isHome = location.pathname === '/';
  const isTransparent = isHome && !isScrolled && !megaOpen && !drawerOpen;
  const isServicesActive = location.pathname.startsWith('/services');
  const itServices = services.filter((s) => s.category === 'it').slice(0, 5);
  const bankingServices = services.filter((s) => s.category === 'banking').slice(0, 5);

  return (
    <>
      <div
        className={`site-chrome${isHome ? ' site-chrome--overlay' : ''}${
          isHidden && !megaOpen && !drawerOpen ? ' is-hidden' : ''
        }`}
      >
        <div className="topbar">
          <div className="container topbar__inner">
            <span className="topbar__meta">{company?.locationShort}</span>
            <div className="topbar__links">
              <a className="topbar__link" href={`mailto:${company?.email}`}>
                <MailIcon size={14} />
                <span>{company?.email}</span>
              </a>
              <a className="topbar__link" href={company?.phoneHref || 'tel:+919968776694'}>
                <PhoneIcon size={14} />
                <span className="topbar__call-badge">{header?.callLabel || 'Call now'}:</span>
                <span>{company?.phoneDisplay}</span>
              </a>
            </div>
          </div>
        </div>

        <header className={`site-header${isTransparent ? ' is-transparent' : ''}`}>
          <div className="container header__inner">
            <Link className="brand" to="/">
              <img
                className="brand__logo"
                src="/assets/logo.svg"
                alt="Recardian Solutions LLP logo"
                width="42"
                height="42"
              />
              <span className="brand__text">
                <span className="brand__name">{company?.name}</span>
                <span className="brand__sub">{company?.shortTagline}</span>
              </span>
            </Link>

            <nav className="primary-nav" aria-label="Primary navigation">
              <ul className="nav-list">
                <li className="nav-item">
                  <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
                    Home
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/about" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
                    About
                  </NavLink>
                </li>
                <li
                  ref={megaRef}
                  className="nav-item"
                  onMouseEnter={() => setMegaOpen(true)}
                  onMouseLeave={() => setMegaOpen(false)}
                >
                  <button
                    type="button"
                    className={`nav-link${isServicesActive ? ' is-active' : ''}`}
                    aria-expanded={megaOpen}
                    aria-haspopup="true"
                    onClick={() => setMegaOpen((o) => !o)}
                  >
                    <span>Our Services</span>
                    <ChevronDownIcon size={14} />
                  </button>

                  {/* Services Two-Column Mega-Menu */}
                  <div className="mega-menu" hidden={!megaOpen}>
                    <div className="mega-menu__grid">
                      <div>
                        <Link className="mega-menu__col-title" to="/services/it">
                          IT Services &rarr;
                        </Link>
                        <div className="mega-menu__list">
                          {itServices.map((s) => (
                            <Link key={s.slug} className="mega-menu__item" to={`/services/${s.slug}`}>
                              <span className="mega-menu__icon">
                                <ServiceIcon name={s.icon} size={16} />
                              </span>
                              <div>
                                <strong>{s.title}</strong>
                                <span>{s.shortDescription.replace(/\s*\(TODO:.*?\)/i, '')}</span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>

                      <div>
                        <Link className="mega-menu__col-title" to="/services/banking">
                          Banking Services &rarr;
                        </Link>
                        <div className="mega-menu__list">
                          {bankingServices.map((s) => (
                            <Link key={s.slug} className="mega-menu__item" to={`/services/${s.slug}`}>
                              <span className="mega-menu__icon">
                                <ServiceIcon name={s.icon} size={16} />
                              </span>
                              <div>
                                <strong>{s.title}</strong>
                                <span>{s.shortDescription.replace(/\s*\(TODO:.*?\)/i, '')}</span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>

                      <div className="mega-menu__promo">
                        {/* STOCK PHOTO - replace with real company photos */}
                        <StockPhoto imageKey="hero-consultation" sizes="220px" />
                        <div>
                          <strong style={{ display: 'block', fontSize: '0.92rem', marginBottom: '4px' }}>
                            Not sure which service fits?
                          </strong>
                          <p style={{ margin: '0 0 10px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            Compare both lines or request a consultation call.
                          </p>
                          <Link className="btn btn--primary btn--sm btn--full" to="/services">
                            All Services
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
                <li className="nav-item">
                  <NavLink to="/who-we-are" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
                    Who We Are
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/resources" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
                    Resources
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/faq" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
                    FAQ
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/contact" className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}>
                    Contact Us
                  </NavLink>
                </li>
              </ul>
            </nav>

            <div className="header__actions">
              <button
                type="button"
                className="icon-btn"
                onClick={onOpenSearch}
                aria-label="Search site (Ctrl+K)"
                title="Search (Ctrl+K)"
              >
                <SearchIcon />
              </button>

              <button
                type="button"
                className="icon-btn"
                onClick={toggleTheme}
                aria-pressed={theme === 'dark'}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title="Toggle light or dark mode"
              >
                {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
              </button>

              <Link className="btn btn--primary header__cta" to="/book-consultation">
                <span>{header?.ctaText || 'Book a consultation'}</span>
                <span className="btn__arrow" aria-hidden="true">&rarr;</span>
              </Link>

              <button
                type="button"
                className="icon-btn menu-toggle"
                onClick={() => setDrawerOpen(true)}
                aria-expanded={drawerOpen}
                aria-label="Open navigation menu"
              >
                <MenuIcon />
              </button>
            </div>
          </div>
        </header>
      </div>

      {/* Full-Screen Mobile Drawer Menu */}
      <div className="mobile-drawer" hidden={!drawerOpen} role="dialog" aria-modal="true" aria-label="Mobile navigation">
        <div className="mobile-drawer__head">
          <Link className="brand" to="/" onClick={() => setDrawerOpen(false)}>
            <img className="brand__logo" src="/assets/logo.svg" alt="Recardian Solutions LLP logo" width="38" height="38" />
            <span className="brand__text">
              <span className="brand__name">{company?.name}</span>
              <span className="brand__sub">{company?.locationShort}</span>
            </span>
          </Link>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
          >
            <CloseIcon />
          </button>
        </div>

        <nav aria-label="Mobile links">
          <ul className="mobile-drawer__nav">
            <li>
              <NavLink to="/" end className={({ isActive }) => `mobile-drawer__link${isActive ? ' is-active' : ''}`}>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/about" className={({ isActive }) => `mobile-drawer__link${isActive ? ' is-active' : ''}`}>
                About
              </NavLink>
            </li>
            <li>
              <button
                type="button"
                className="mobile-drawer__accordion-btn"
                aria-expanded={servicesAccordionOpen}
                onClick={() => setServicesAccordionOpen((s) => !s)}
              >
                <span>Our Services</span>
                <ChevronDownIcon size={18} />
              </button>
              {servicesAccordionOpen && (
                <ul className="mobile-drawer__sub">
                  <li><Link to="/services">All Services Overview</Link></li>
                  <li><Link to="/services/it">IT Services</Link></li>
                  <li><Link to="/services/banking">Banking Services</Link></li>
                </ul>
              )}
            </li>
            <li>
              <NavLink to="/who-we-are" className={({ isActive }) => `mobile-drawer__link${isActive ? ' is-active' : ''}`}>
                Who We Are
              </NavLink>
            </li>
            <li>
              <NavLink to="/how-we-work" className={({ isActive }) => `mobile-drawer__link${isActive ? ' is-active' : ''}`}>
                How We Work
              </NavLink>
            </li>
            <li>
              <NavLink to="/resources" className={({ isActive }) => `mobile-drawer__link${isActive ? ' is-active' : ''}`}>
                Resources
              </NavLink>
            </li>
            <li>
              <NavLink to="/faq" className={({ isActive }) => `mobile-drawer__link${isActive ? ' is-active' : ''}`}>
                FAQ
              </NavLink>
            </li>
            <li>
              <NavLink to="/contact" className={({ isActive }) => `mobile-drawer__link${isActive ? ' is-active' : ''}`}>
                Contact Us
              </NavLink>
            </li>
          </ul>
        </nav>

        <div className="mobile-drawer__actions">
          <a className="btn btn--primary btn--full" href={company?.phoneHref || 'tel:+919968776694'}>
            <PhoneIcon />
            <span>Call {company?.phoneDisplay}</span>
          </a>
          <Link className="btn btn--outline btn--full" to="/contact">
            Enquire Now
          </Link>
          <Link className="btn btn--outline btn--full" to="/book-consultation">
            {header?.ctaText || 'Book a consultation'}
          </Link>
        </div>
      </div>
    </>
  );
}
