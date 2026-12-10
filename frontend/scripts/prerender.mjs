import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const frontendRoot = path.resolve(import.meta.dirname, '..');
const distDir = path.join(frontendRoot, 'dist');
const ssrDir = path.join(frontendRoot, 'dist-ssr');
const contentPath = path.join(frontendRoot, 'src', 'data', 'content.json');

const content = JSON.parse(fs.readFileSync(contentPath, 'utf-8'));
const canonicalBase = (content.company?.canonicalUrl || 'https://recardiansolutions.com').replace(/\/$/, '');

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Build SSR bundle cleanly
execSync('npx vite build --ssr src/entry-server.jsx --outDir dist-ssr', {
  cwd: frontendRoot,
  stdio: 'inherit'
});

const { renderRoute } = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href);
const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');

const routes = [
  { path: '/', title: content.seo.home.title, desc: content.seo.home.description, bc: [] },
  { path: '/about', title: content.seo.about.title, desc: content.seo.about.description, bc: [['Home', '/'], ['About', '/about']] },
  { path: '/services', title: content.seo.services.title, desc: content.seo.services.description, bc: [['Home', '/'], ['Our Services', '/services']] },
  { path: '/services/it', title: content.seo.servicesIt.title, desc: content.seo.servicesIt.description, bc: [['Home', '/'], ['Our Services', '/services'], ['IT Services', '/services/it']] },
  { path: '/services/banking', title: content.seo.servicesBanking.title, desc: content.seo.servicesBanking.description, bc: [['Home', '/'], ['Our Services', '/services'], ['Banking Services', '/services/banking']] },
  { path: '/who-we-are', title: content.seo.whoWeAre.title, desc: content.seo.whoWeAre.description, bc: [['Home', '/'], ['Who We Are', '/who-we-are']] },
  { path: '/how-we-work', title: content.seo.howWeWork.title, desc: content.seo.howWeWork.description, bc: [['Home', '/'], ['How We Work', '/how-we-work']] },
  { path: '/resources', title: content.seo.resources.title, desc: content.seo.resources.description, bc: [['Home', '/'], ['Resources', '/resources']] },
  { path: '/faq', title: content.seo.faq.title, desc: content.seo.faq.description, bc: [['Home', '/'], ['FAQ', '/faq']] },
  { path: '/contact', title: content.seo.contact.title, desc: content.seo.contact.description, bc: [['Home', '/'], ['Contact Us', '/contact']] },
  { path: '/book-consultation', title: content.seo.bookConsultation.title, desc: content.seo.bookConsultation.description, bc: [['Home', '/'], ['Book a consultation', '/book-consultation']] },
  { path: '/privacy-policy', title: `${content.legal.privacy.title} | Recardian Solutions LLP`, desc: `${content.legal.privacy.title} — ${content.legal.privacy.badge}`, bc: [['Home', '/'], [content.legal.privacy.title, '/privacy-policy']] },
  { path: '/terms', title: `${content.legal.terms.title} | Recardian Solutions LLP`, desc: `${content.legal.terms.title} — ${content.legal.terms.badge}`, bc: [['Home', '/'], [content.legal.terms.title, '/terms']] },
  { path: '/disclaimer', title: `${content.legal.disclaimer.title} | Recardian Solutions LLP`, desc: `${content.legal.disclaimer.title} — ${content.legal.disclaimer.badge}`, bc: [['Home', '/'], [content.legal.disclaimer.title, '/disclaimer']] },
  { path: '/thank-you', title: 'Thank You | Recardian Solutions LLP', desc: 'Your submission has been received by Recardian Solutions LLP.', bc: [['Home', '/'], ['Thank You', '/thank-you']] }
];

for (const s of content.services || []) {
  routes.push({
    path: `/services/${s.slug}`,
    title: `${s.title} | Recardian Solutions LLP`,
    desc: s.shortDescription,
    bc: [
      ['Home', '/'],
      ['Our Services', '/services'],
      [s.category === 'it' ? 'IT Services' : 'Banking Services', `/services/${s.category}`],
      [s.title, `/services/${s.slug}`]
    ]
  });
}

for (const p of content.posts || []) {
  routes.push({
    path: `/resources/${p.slug}`,
    title: `${p.title} | Recardian Solutions LLP`,
    desc: p.excerpt,
    bc: [['Home', '/'], ['Resources', '/resources'], [p.title, `/resources/${p.slug}`]]
  });
}

for (const r of routes) {
  const appHtml = renderRoute(r.path);
  const canonicalUrl = `${canonicalBase}${r.path === '/' ? '/' : r.path}`;

  let html = template
    .replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(r.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeHtml(r.desc)}">`)
    .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${escapeHtml(canonicalUrl)}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${escapeHtml(r.title)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${escapeHtml(r.desc)}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${escapeHtml(r.title)}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${escapeHtml(r.desc)}">`);

  if (r.bc.length > 0) {
    const bcJsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: r.bc.map(([name, to], idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name,
        item: `${canonicalBase}${to === '/' ? '/' : to}`
      }))
    });
    html = html.replace('</head>', `  <script id="ld-breadcrumbs" type="application/ld+json">${bcJsonLd}</script>\n</head>`);
  }

  const outFile = r.path === '/'
    ? path.join(distDir, 'index.html')
    : path.join(distDir, r.path.slice(1), 'index.html');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html);
}

// Generate sitemap.xml (excluding /thank-you and /admin)
const sitemapRoutes = routes.filter((r) => r.path !== '/thank-you');
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapRoutes
  .map(
    (r) => `  <url>
    <loc>${escapeHtml(`${canonicalBase}${r.path === '/' ? '/' : r.path}`)}</loc>
    <changefreq>${r.path === '/' ? 'weekly' : 'monthly'}</changefreq>
    <priority>${r.path === '/' ? '1.0' : '0.8'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml);

// Clean up temporary dist-ssr folder
fs.rmSync(ssrDir, { recursive: true, force: true });
console.log(`Prerendered ${routes.length} routes and generated sitemap.xml`);
