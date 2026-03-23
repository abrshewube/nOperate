/**
 * @param {string} url
 * @returns {string | null} embed URL or null
 */
export function youtubeEmbedUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const u = url.trim();
  const m1 = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (m1) return `https://www.youtube.com/embed/${m1[1]}`;
  const m2 = u.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
  if (m2) return `https://www.youtube.com/embed/${m2[1]}`;
  const m3 = u.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/);
  if (m3) return `https://www.youtube.com/embed/${m3[1]}`;
  return null;
}
