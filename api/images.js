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

// ---------- Handler ----------
module.exports = async function handler(req, res) {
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
