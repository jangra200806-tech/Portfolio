module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { q, page_size = 10, page = 1 } = req.query;
  if (!q || !String(q).trim()) {
    return res.status(400).json({ error: 'Search query (q) is required' });
  }

  const query = encodeURIComponent(String(q).trim());
  const size = Math.min(Math.max(parseInt(page_size, 10) || 10, 1), 20);
  const pg = Math.max(parseInt(page, 10) || 1, 1);

  const url = 'https://api.openverse.org/v1/images/?q=' + query + '&page_size=' + size + '&page=' + pg + '&license_type=all';

  try {
    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      return res.status(response.status).json({ error: 'Openverse API error (' + response.status + ')' + (text ? ': ' + text.slice(0, 200) : '') });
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

    return res.status(200).json({
      results,
      count: data.count || 0,
      page: pg,
      page_size: size,
      source: 'openverse',
      note: 'CC-licensed images from Openverse. Always verify license before publishing.',
    });
  } catch (e) {
    if (e && e.name === 'AbortError') {
      return res.status(504).json({ error: 'Openverse request timed out. Try again.' });
    }
    console.error('openverse error:', e && e.message);
    return res.status(502).json({ error: 'Openverse se connection nahi hua.' });
  }
};
