// R2 media: validate type + size, store under a safe key, serve via /api/media.
// A photo value is an R2 upload key when it starts with a timestamp (safeKey
// format: <milliseconds>-<random>-<filename>). Otherwise it is a file in
// public/images/. This matters because R2 keys end in .jpg too, so checking
// only the extension would send uploaded photos to the wrong place.
export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export function safeKey(originalName: string): string {
  const clean = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80) || 'upload';
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${clean}`;
}
export function isR2Key(p: string): boolean { return /^\d{10,}-/.test(String(p || '')); }
export function photoSrc(p: any): string {
  if (!p) return '';
  const v = String(p);
  if (isR2Key(v)) return `/api/media?key=${encodeURIComponent(v)}`;
  if (/\.(jpe?g|png|webp|gif)$/i.test(v)) return '/images/' + v;
  return `/api/media?key=${encodeURIComponent(v)}`;
}
// --- Responsive variants -------------------------------------------------
// The 5 campus photos in public/images/ have real 480w and 640w versions
// (<name>-480.webp/.jpg, <name>-640.webp/.jpg) plus the 896w master, and the
// logo has a 128px version. Phones must never download the 896px file:
// a 360px phone displays these images at ~330-480px wide, so the 480w
// file (15-33 KB) is enough. Browsers that do not understand srcset fall
// back to the plain src, so nothing breaks.
const RESPONSIVE = new Set(['assembly', 'assembly-close', 'classroom', 'computer-lab', 'ground', 'assembly-hero', 'assembly-card', 'classroom-hero', 'classroom-card', 'computer-lab-hero', 'computer-lab-card', 'ground-hero', 'ground-card']);
function responsiveBase(p: string): string | null {
  const m = String(p || '').match(/^\/images\/([a-z0-9-]+)\.(webp|jpe?g)$/i);
  return m && RESPONSIVE.has(m[1]) ? m[1] : null;
}
// "/images/assembly.webp" -> "/images/assembly-480.webp 480w, ... 640w, ... 896w"
// Returns '' for R2 URLs and non-campus images (no variants exist for them).
export function webpSrcset(p: string): string {
  const b = responsiveBase(p);
  return b ? `/images/${b}-480.webp 480w, /images/${b}-640.webp 640w, /images/${b}.webp 896w` : '';
}
export function jpgSrcset(p: string): string {
  const b = responsiveBase(p);
  return b ? `/images/${b}-480.jpg 480w, /images/${b}-640.jpg 640w, /images/${b}.jpg 896w` : '';
}
// srcset for a poster/card image: campus photos get variants, R2 uploads don't.
export function imgSrcset(p: string): string { return webpSrcset(p); }
// Widths the browser should assume for each placement (drives which
// variant it picks from the srcset).
export const SIZES = {
  hero: '(max-width: 640px) 480px, 896px',
  banner: '(max-width: 640px) 480px, 896px',
  card: '(max-width: 640px) 480px, 640px',
  gallery: '(max-width: 480px) 480px, 640px',
};

export function mediaUrl(item: any): string {
  if (item?.photo_key) return photoSrc(item.photo_key);
  if (item?.webp_name) return `/images/${item.webp_name}`;
  if (item?.file_name) return `/images/${item.file_name}`;
  return '';
}
