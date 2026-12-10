import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';

export function Footer() {
  const { content, services } = useSite();
  const { company, footer } = content;

  const itServices = services.filter((s) => s.category === 'it').slice(0, 5);
  const bankingServices = services.filter((s) => s.category === 'banking').slice(0, 5);
  const disableAdmin = import.meta.env.VITE_DISABLE_ADMIN === 'true';

  return (
    <footer className="site-footer">
      <div className="container">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            paddingBottom: '24px',
            marginBottom: '24px',
            borderBottom: '1px solid var(--border)'
          }}
        >
          <img
            src="/assets/logo.svg"
            alt="Recardian Solutions LLP logo"
            width="46"
            height="46"
            loading="lazy"
            style={{ borderRadius: '10px' }}
          />
          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, color: 'var(--heading)', fontSize: '1.15rem' }}>
              {company?.name}
            </div>
            <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
              {footer?.summary}
            </div>
          </div>
        </div>

        <div className="footer-grid">
          <div>
            <h3 style={{ fontSize: '1rem', marginBottom: '12px' }}>Company Contact</h3>
            <ul className="footer-list">
              <li>{company?.address}</li>
              <li>
                Phone:{' '}
                <a href={company?.phoneHref || 'tel:+919968776694'}>
                  {company?.phoneDisplay}
                </a>
              </li>
              <li>
                Email:{' '}
                <a href={`mailto:${company?.email}`}>{company?.email}</a>
              </li>
            </ul>
          </div>

          <div>
            <h3 style={{ fontSize: '1rem', marginBottom: '12px' }}>IT Services</h3>
            <ul className="footer-list">
              {itServices.map((s) => (
                <li key={s.slug}>
                  <Link to={`/services/${s.slug}`}>{s.title}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 style={{ fontSize: '1rem', marginBottom: '12px' }}>Banking Services</h3>
            <ul className="footer-list">
              {bankingServices.map((s) => (
                <li key={s.slug}>
                  <Link to={`/services/${s.slug}`}>{s.title}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 style={{ fontSize: '1rem', marginBottom: '12px' }}>Quick &amp; Legal Links</h3>
            <ul className="footer-list">
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/how-we-work">How We Work</Link></li>
              <li><Link to="/resources">Resources</Link></li>
              <li><Link to="/faq">FAQ</Link></li>
              <li><Link to="/book-consultation">Book a consultation</Link></li>
              <li><Link to="/privacy-policy">Privacy Policy</Link></li>
              <li><Link to="/terms">Terms of Use</Link></li>
              <li><Link to="/disclaimer">Disclaimer</Link></li>
              {!disableAdmin && (
                <li><Link to="/admin">Admin Login</Link></li>
              )}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          {/* TODO: OWNER TO CONFIRM — Legal scope of banking services and final disclaimer wording */}
          <p style={{ margin: 0 }}>{footer?.disclaimer}</p>
          <p style={{ margin: 0 }}>
            &copy; {new Date().getFullYear()} {company?.name}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
