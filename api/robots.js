const RAW_BASE_URL = String(process.env.BASE_URL || '').trim().replace(/\/+$/, '');
const BASE_URL = /^https?:\/\/[^/\s]+/i.test(RAW_BASE_URL) ? RAW_BASE_URL : 'https://naina-jangra.vercel.app';

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'text/plain');
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');

  const robots = `User-agent: *
Allow: /

# Disallow admin and API routes
Disallow: /admin/
Disallow: /api/

# Sitemap
Sitemap: ${BASE_URL}/sitemap.xml

# Host
Host: ${BASE_URL.replace('https://', '')}
`;

  return res.status(200).send(robots);
}