import { Link } from 'react-router-dom';
import { StockPhoto } from './StockPhoto';

export function PageBanner({ eyebrow, title, description, breadcrumbs = [], imageKey = 'about-office', children }) {
  return (
    <section className="page-banner">
      <div className="container">
        <div className="page-banner__grid">
          <div>
            {breadcrumbs.length > 0 && (
              <nav aria-label="Breadcrumb">
                <ol className="breadcrumbs">
                  {breadcrumbs.map((bc, idx) => {
                    const isLast = idx === breadcrumbs.length - 1;
                    return (
                      <li key={bc.label}>
                        {idx > 0 && <span aria-hidden="true"> / </span>}
                        {isLast || !bc.to ? (
                          <span aria-current={isLast ? 'page' : undefined}>{bc.label}</span>
                        ) : (
                          <Link to={bc.to}>{bc.label}</Link>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </nav>
            )}
            {eyebrow && <span className="eyebrow">{eyebrow}</span>}
            <h1>{title}</h1>
            {description && <p className="section-lead">{description}</p>}
            {children}
          </div>

          <figure className="page-banner__media" style={{ margin: 0 }}>
            {/* STOCK PHOTO - replace with real company photos */}
            <StockPhoto imageKey={imageKey} eager sizes="(max-width: 1024px) 100vw, 520px" />
          </figure>
        </div>
      </div>
    </section>
  );
}
