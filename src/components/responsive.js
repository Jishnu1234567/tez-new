import variants from '../data/imageVariants.json';

// Responsive image attributes for a photo in public/. The smaller copies are made by
// scripts/responsive-images.mjs. `sizes` describes how wide the image is drawn, so the
// browser can pick the smallest file that is still sharp on the visitor's screen.
//
//   <img src={src} {...responsive(src, '(max-width: 760px) 100vw, 460px')} />
export function responsive(src, sizes) {
  const v = variants[src];
  if (!v) return {};
  const base = src.replace(/\.webp$/, '');
  const srcSet = [...v.variants.map((w) => `${base}-${w}.webp ${w}w`), `${src} ${v.w}w`].join(', ');
  return { srcSet, sizes };
}
