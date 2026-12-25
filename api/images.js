/**
 * AI Blog Agent - Image Handler
 * Consolidated from:
 *   api/openverse.js  (GET /api/openverse?q=xxx)
 *   api/cloudinary-upload.js (POST /api/cloudinary-upload)
 * 
 * Endpoints:
 *   GET  /api/images?q=xxx        -> Search images on Pixabay
 *   POST /api/images/upload       -> Upload image to Cloudinary (body: { image_url })
 */

const { uploadFromUrl } = require('./_lib/cloudinary.js');

function send(res, status, body) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  return res.status(status).json(body);
}

// ---------- Pixabay Image Search ----------
async function fetchPixabayImage(keyword) {
  const key = process.env.PIXABAY_API_KEY;
  if (!key) throw new Error('PIXABAY_API_KEY not configured');
  const url =
    `https://pixabay.com/api/?key=${encodeURIComponent(key)}&q=${encodeURIComponent(keyword)}&image_type=photo&orientation=horizontal&per_page=20&safesearch=true`;
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Pixabay error ${res.status}: ${text}`);
  }
  const data = await res.json();
  const hits = data.hits || [];
  if (!hits.length) throw new Error('No images found on Pixabay');
  const image = hits[0];
  const imageUrl = image.webformatURL || image.largeImageURL;
  if (!imageUrl) throw new Error('No image URL from Pixabay');
  return imageUrl;
}

// ---------- Openverse Image Search ----------
async function fetchOpenverseImages(query, pageSize, page) {
  const url = 'https://api.openverse.org/v1/images/?q=' + encodeURIComponent(query) + '&page_size=' + pageSize + '&page=' + page + '&license_type=all';
  const response = await fetch(url, {
    headers: { 'Accept': 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error('Openverse API error (' + response.status + ')' + (text ? ': ' + text.slice(0, 200) : ''));
  }
  const data = await response.json();
  const results = (data.results || []).map(img => ({
    id: img.id || '',
    url: img.url || '',
    thumbnail: img.thumbnail || img.url || '',
    width: img.width || 1200,
    height: img.height || 630,
    title: img.title || '',
    creator: img.creator || 'Unknown',
    creator_url: img.creator_url || '',
    license: img.license || 'CC0',
    license_version: img.license_version || '',
    source: img.source || 'openverse',
    foreign_landing_url: img.foreign_landing_url || '',
    attribution: img.creator ? (img.creator + (img.license ? ' · ' + img.license : '')) : (img.license || 'CC0'),
  }));
  return { results, count: data.count || 0, page, page_size: pageSize };
}

// ---------- Handler ----------
module.exports = async function handler(req, res) {
  // GET /api/images?source=openverse&q=keyword  -> Openverse CC-licensed image search
  if (req.method === 'GET' && (req.query.source === 'openverse' || req.query.openverse === '1')) {
    const query = req.query.q || req.query.query || '';
    if (!query) {
      return send(res, 400, { error: 'Search query (q) is required' });
    }
    const size = Math.min(Math.max(parseInt(req.query.page_size, 10) || 10, 1), 20);
    const pg = Math.max(parseInt(req.query.page, 10) || 1, 1);
    try {
      const result = await fetchOpenverseImages(query, size, pg);
      return send(res, 200, { ...result, source: 'openverse', note: 'CC-licensed images from Openverse. Always verify license before publishing.' });
    } catch (e) {
      if (e && e.name === 'AbortError') {
        return send(res, 504, { error: 'Openverse request timed out. Try again.' });
      }
      console.error('openverse error:', e && e.message);
      return send(res, 502, { error: 'Openverse se connection nahi hua.' });
    }
  }

  // GET /api/images?q=keyword  -> Pixabay image search
  if (req.method === 'GET') {
    const query = req.query.q || req.query.query || '';
    if (!query) {
      return send(res, 400, { error: 'Search query (q) is required' });
    }
    try {
      const imageUrl = await fetchPixabayImage(query);
      return send(res, 200, { ok: true, url: imageUrl, keyword: query });
    } catch (e) {
      return send(res, 500, { error: `Image search failed: ${e.message}` });
    }
  }

  // POST /api/images/upload  -> Cloudinary upload
  if (req.method === 'POST' && (req.url || '').includes('/upload')) {
    if (!process.env.CLOUDINARY_URL) {
      return send(res, 400, { error: 'CLOUDINARY_URL not configured' });
    }
    const { image_url } = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if (!image_url) {
      return send(res, 400, { error: 'image_url is required' });
    }
    try {
      const result = await uploadFromUrl(image_url, {
        folder: 'blog-covers',
        public_id: `cover-${Date.now()}`,
      });
      return send(res, 200, {
        ok: true,
        url: result.secure_url,
        public_id: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
        bytes: result.bytes,
      });
    } catch (e) {
      return send(res, 500, { error: `Cloudinary upload failed: ${e.message}` });
    }
  }

  return send(res, 405, { error: 'Method not allowed' });
};
