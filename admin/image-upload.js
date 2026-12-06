/* Image upload helper: client-side compress + Supabase Storage (URL only) + URL validate.
   Usage: ImageUpload.compressImage(file) -> Blob ; ImageUpload.uploadToStorage(blob) -> URL ;
          ImageUpload.validateImageUrl(url) -> true/throws */
(function (global) {
  const BUCKET = 'blog-images';
  const MAX_BYTES = 300 * 1024;

  function getSb() {
    if (global.sb) return global.sb;
    if (global.__sb) return global.__sb;
    if (global.supabase && global.CONFIG) return supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY);
    throw new Error('Supabase not ready');
  }

  async function compressImage(file, maxW, maxH, quality) {
    maxW = maxW || 1200; maxH = maxH || 630; quality = quality || 0.8;
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      throw new Error('Sirf JPG, PNG ya WEBP allowed hain');
    }
    const bitmap = await createImageBitmap(file);
    let w = bitmap.width, h = bitmap.height;
    const scale = Math.min(1, maxW / w, maxH / h);
    w = Math.round(w * scale); h = Math.round(h * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
    const toBlob = (type, q) => new Promise(r => canvas.toBlob(r, type, q));
    let blob = await toBlob('image/webp', quality);
    if (!blob || blob.size > MAX_BYTES) blob = await toBlob('image/jpeg', quality);
    if (blob.size > MAX_BYTES) blob = await toBlob('image/jpeg', 0.6);
    if (blob.size > MAX_BYTES) blob = await toBlob('image/jpeg', 0.45);
    if (blob.size > MAX_BYTES) throw new Error('Image 300KB se kam nahi ho paayi, chhoti image try karo');
    return blob;
  }

  async function uploadToStorage(blob, folder) {
    const sb = getSb();
    folder = folder || 'blog';
    const ext = (blob.type && blob.type.split('/')[1]) || 'webp';
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const up = await sb.storage.from(BUCKET).upload(path, blob, { upsert: true, contentType: blob.type || 'image/webp' });
    if (up.error) throw up.error;
    return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }

  async function validateImageUrl(url) {
    if (!/^https:\/\//i.test(String(url || '').trim())) {
      throw new Error('Link https:// se shuru hona chahiye');
    }
    let r;
    try { r = await fetch(url, { method: 'HEAD' }); }
    catch (e) { throw new Error('Link khul nahi raha, check karo'); }
    if (!r.ok) throw new Error('Link valid nahi hai (status ' + r.status + ')');
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    if (!ct.startsWith('image/')) throw new Error('Ye image nahi hai (web page ho sakta hai)');
    return true;
  }

  global.ImageUpload = { compressImage, uploadToStorage, validateImageUrl, BUCKET, MAX_BYTES };
})(window);