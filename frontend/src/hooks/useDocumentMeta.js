import { useEffect } from 'react';

const CANONICAL_BASE = 'https://recardiansolutions.com';

function upsertMeta(attrName, attrVal, content) {
  let el = document.querySelector(`meta[${attrName}="${attrVal}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content || '');
}

export function useDocumentMeta({ title, description, path = '/', ogImage, breadcrumbs = [] }) {
  useEffect(() => {
    const fullTitle = title || 'Recardian Solutions LLP | IT Services & Banking Services';
    const desc =
      description ||
      'Recardian Solutions LLP is a service provider for IT services and banking services based in Rohini, Delhi.';
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const canonicalUrl = `${CANONICAL_BASE}${cleanPath === '/' ? '/' : cleanPath}`;
    const imgUrl = ogImage
      ? ogImage.startsWith('http')
        ? ogImage
        : `${CANONICAL_BASE}${ogImage}`
      : `${CANONICAL_BASE}/assets/og-image.png`;

    document.title = fullTitle;
    upsertMeta('name', 'description', desc);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', desc);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', imgUrl);
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', desc);
    upsertMeta('name', 'twitter:image', imgUrl);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    // BreadcrumbList JSON-LD on inner pages
    const existingBc = document.getElementById('ld-breadcrumbs');
    if (breadcrumbs.length > 0) {
      const schema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbs.map((b, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: b.label,
          item: `${CANONICAL_BASE}${b.to === '/' ? '/' : b.to}`
        }))
      };
      const script = existingBc || document.createElement('script');
      script.id = 'ld-breadcrumbs';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(schema);
      if (!existingBc) document.head.appendChild(script);
    } else if (existingBc) {
      existingBc.remove();
    }
  }, [title, description, path, ogImage, breadcrumbs]);
}
