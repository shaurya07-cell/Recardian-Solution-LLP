import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { PhoneIcon } from './Icons';
import { StockPhoto } from './StockPhoto';

export function CtaBand() {
  const { content } = useSite();
  const { ctaBand, company } = content;

  return (
    <section className="cta-band-photo" aria-label="Direct consultation call to action">
      {/* STOCK PHOTO - replace with real company photos */}
      <StockPhoto
        imageKey={ctaBand?.imageKey || 'service-handshake'}
        className="cta-band-photo__bg"
        sizes="100vw"
      />
      <div className="cta-band-photo__scrim" aria-hidden="true" />

      <div className="container cta-band-photo__inner">
        <div style={{ maxWidth: '46rem' }}>
          <span className="eyebrow">Direct Support</span>
          <h2>{ctaBand?.heading}</h2>
          <p className="section-lead" style={{ marginBottom: '20px' }}>
            {ctaBand?.description}
          </p>
          <a className="cta-band-photo__phone" href={company?.phoneHref || 'tel:+919968776694'}>
            {company?.phoneDisplay}
          </a>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <a className="btn btn--primary" href={company?.phoneHref || 'tel:+919968776694'}>
            <PhoneIcon />
            <span>{ctaBand?.primaryAction || `Call ${company?.phoneDisplay}`}</span>
          </a>
          <Link className="btn btn--outline" to="/book-consultation">
            <span>Book a consultation</span>
            <span className="btn__arrow" aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
