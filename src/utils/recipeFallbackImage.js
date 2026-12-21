/**
 * Picks the image to show for a generated recipe.
 *
 * A recipe without its own photo yet used to get a generic cuisine stock photo
 * (any Indian dish showed the same curry), which made the menu look wrong. Now
 * it gets a neutral card with the dish's own name until its real AI photo is ready.
 */

const PALETTES = [
  ['#FBE3CE', '#E7EAD1', '#7A4A1E'],
  ['#E7EAD1', '#F6EBD3', '#3A441C'],
  ['#F9E0D9', '#F6EBD3', '#8A3B2A'],
  ['#E3EEF2', '#F6EBD3', '#29505E'],
];

const escapeXml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

function wrap(text, max = 18) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > max && line) {
      lines.push(line);
      line = w;
    } else line = (line + ' ' + w).trim();
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

/** SVG placeholder that names the dish instead of showing an unrelated photo. */
export function dishPlaceholder(name = 'Your recipe') {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const [a, b, ink] = PALETTES[hash % PALETTES.length];
  const lines = wrap(name);
  const startY = 200 - (lines.length - 1) * 22;
  const text = lines
    .map((l, i) => `<text x="200" y="${startY + i * 44}" text-anchor="middle" font-family="Georgia, serif" font-size="34" font-weight="700" fill="${ink}">${escapeXml(l)}</text>`)
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><circle cx="200" cy="80" r="26" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width="3"/><path d="M186 80h28M200 66v28" stroke="${ink}" stroke-opacity=".35" stroke-width="3"/>${text}<text x="200" y="275" text-anchor="middle" font-family="sans-serif" font-size="14" fill="${ink}" fill-opacity=".6">Your recipe</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Real photos are routed through an image resizer so cards load a small copy.
 * Inline (data:) images can't be proxied, so they are used as they are.
 */
function resized(url, width = 400) {
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;
  return `https://images.weserv.nl/?url=${encodeURIComponent(url)}&w=${width}&q=75&output=webp`;
}

export function getRecipeImage(recipe, width) {
  if (recipe?.image_url) return resized(recipe.image_url, width);
  return dishPlaceholder(recipe?.dish_name);
}
