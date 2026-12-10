import { useSite } from '../context/SiteContext';
import { mediaUrl } from '../utils/api';

/* STOCK PHOTO - replace with real company photos */
export function StockPhoto({
  imageKey,
  srcOverride,
  altOverride,
  sizes = '(max-width: 768px) 100vw, 600px',
  className = '',
  eager = false
}) {
  const { images } = useSite();

  // If imageKey is a direct URL/path (e.g. from /uploads/...), render it via backend API origin if split-hosted
  const rawDirect = srcOverride || (imageKey && imageKey.startsWith('/') ? imageKey : null);
  const directSrc = rawDirect ? mediaUrl(rawDirect) : null;
  const entry = !directSrc && imageKey ? images[imageKey] : null;

  const src = directSrc || entry?.file || '/photos/about-office-800.webp';
  const srcSet = !directSrc && entry?.srcset ? entry.srcset : undefined;
  const alt = altOverride || entry?.alt || 'Office workspace photo';
  const width = entry?.width || 800;
  const height = entry?.height || 600;

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      fetchpriority={eager ? 'high' : undefined}
      className={className}
    />
  );
}
