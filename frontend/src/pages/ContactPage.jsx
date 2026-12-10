import { Link, useSearchParams } from 'react-router-dom';
import { CopyButton } from '../components/CopyButton';
import { EnquiryForm } from '../components/EnquiryForm';
import { MailIcon, PhoneIcon, WhatsAppIcon } from '../components/Icons';
import { MapEmbed } from '../components/MapEmbed';
import { StockPhoto } from '../components/StockPhoto';
import { useSite } from '../context/SiteContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function ContactPage() {
  const { content } = useSite();
  const { company, contact, seo } = content;
  const [searchParams] = useSearchParams();
  const preselectedService = searchParams.get('service') || '';

  useDocumentMeta({
    title: seo?.contact?.title,
    description: seo?.contact?.description,
    path: '/contact',
    breadcrumbs: [
      { label: 'Home', to: '/' },
      { label: 'Contact Us', to: '/contact' }
    ]
  });

  return (
    <section className="contact-split">
      {/* Left Edge-Bleed Full-Height Photo Column */}
      <div className="contact-split__media">
        {/* STOCK PHOTO - replace with real company photos */}
        <StockPhoto imageKey="service-handshake" eager sizes="(max-width: 1024px) 100vw, 45vw" />
      </div>

      {/* Right Split Column: Header, Details, Checklist, Map & Form */}
      <div className="contact-split__body">
        <nav aria-label="Breadcrumb">
          <ol className="breadcrumbs">
            <li><Link to="/">Home</Link></li>
            <li><span aria-hidden="true"> / </span><span aria-current="page">Contact Us</span></li>
          </ol>
        </nav>

        <span className="eyebrow">{contact?.eyebrow}</span>
        <h1 style={{ marginBottom: '12px' }}>{contact?.heading}</h1>
        <p className="section-lead" style={{ marginBottom: '32px' }}>
          {contact?.description}
        </p>

        <div className="split-grid" style={{ alignItems: 'start' }}>
          <div style={{ display: 'grid', gap: '20px' }}>
            <div className="card">
              <h2 style={{ fontSize: '1.35rem', marginBottom: '16px' }}>Contact Details</h2>
              <dl style={{ margin: 0, display: 'grid', gap: '16px' }}>
                <div>
                  <dt style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent)' }}>Company</dt>
                  <dd style={{ margin: '2px 0 0', fontWeight: 600 }}>{company?.name}</dd>
                </div>
                <div>
                  <dt style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent)' }}>Owner</dt>
                  <dd style={{ margin: '2px 0 0', fontWeight: 600 }}>{company?.ownerName}</dd>
                </div>
                <div>
                  <dt style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent)' }}>Phone</dt>
                  <dd style={{ margin: '4px 0 0', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <a href={company?.phoneHref || 'tel:+919968776694'} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                      <PhoneIcon size={15} />
                      <span>{company?.phoneDisplay}</span>
                    </a>
                    <CopyButton text={company?.phoneDisplay || '+91 9968776694'} label="Copy" />
                  </dd>
                </div>
                <div>
                  <dt style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent)' }}>Email</dt>
                  <dd style={{ margin: '4px 0 0', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <a href={`mailto:${company?.email}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600, overflowWrap: 'anywhere' }}>
                      <MailIcon size={15} />
                      <span>{company?.email}</span>
                    </a>
                    <CopyButton text={company?.email || 'info@recardiansolutions.com'} label="Copy" />
                  </dd>
                </div>
                <div>
                  <dt style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent)' }}>Office Address</dt>
                  <dd style={{ margin: '2px 0 0', fontWeight: 500 }}>{company?.address}</dd>
                </div>
              </dl>

              <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                <Link className="btn btn--outline btn--sm" to="/book-consultation">
                  Request consultation slot
                </Link>
                {company?.whatsappEnabled !== false && (
                  /* TODO: OWNER TO CONFIRM — Confirm WhatsApp Business usage */
                  <a
                    className="btn btn--outline btn--sm"
                    href={company?.whatsappHref || 'https://wa.me/919968776694'}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <WhatsAppIcon size={14} />
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>
            </div>

            <div className="card">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{contact?.checklistHeading}</h3>
                <span className="pill">{contact?.checklistNote || 'Helpful notes'}</span>
              </div>
              <ul className="check-list">
                {(contact?.checklistItems || []).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <MapEmbed height={220} />
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.45rem', marginBottom: '6px' }}>{contact?.formHeading || 'Send an Enquiry'}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--fs-sm)', marginBottom: '20px' }}>
              {contact?.formNote}
            </p>
            <EnquiryForm defaultService={preselectedService} sourcePage="/contact" />
          </div>
        </div>
      </div>
    </section>
  );
}
