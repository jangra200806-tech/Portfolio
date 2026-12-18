const cloudinary = require('cloudinary').v2;

function isConfigured() {
  const raw = String(process.env.CLOUDINARY_URL || '').trim();
  if (!/^cloudinary:\/\//i.test(raw)) return false;
  const match = /^cloudinary:\/\/([^:@/?#]+):([^@/?#]+)@([^/?#]+)/i.exec(raw);
  if (!match) return false;
  const decode = value => {
    try { return decodeURIComponent(value); } catch (_) { return value; }
  };
  const parts = [decode(match[1]), decode(match[2]), decode(match[3])].map(v => v.trim());
  if (parts.some(part => !part)) return false;
  const placeholder = /^(api_key|api_secret|your[_-]|your\s|<|\{\{|\$\{|placeholder|changeme)/i;
  return parts.every(part => !placeholder.test(part));
}

function configure() {
  if (!isConfigured()) {
    const err = new Error('CLOUDINARY_URL environment variable is not set.');
    err.kind = 'config';
    throw err;
  }
  cloudinary.config();
}

async function uploadFromBuffer(buffer, options = {}) {
  configure();
  const { folder = 'blog-covers', public_id, resource_type = 'image' } = options;
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id,
        resource_type,
        transformation: [
          { width: 1200, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    stream.end(buffer);
  });
}

async function uploadFromUrl(imageUrl, options = {}) {
  configure();
  const { folder = 'blog-covers', public_id } = options;
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload(
      imageUrl,
      {
        folder,
        public_id,
        resource_type: 'image',
        transformation: [
          { width: 1200, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
  });
}

module.exports = { isConfigured, configure, uploadFromBuffer, uploadFromUrl };
