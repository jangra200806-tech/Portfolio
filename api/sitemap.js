import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_KEY;

const sb = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const RAW_BASE_URL = String(process.env.BASE_URL || '').trim().replace(/\/+$/, '');
const BASE_URL = /^https?:\/\/[^/\s]+/i.test(RAW_BASE_URL) ? RAW_BASE_URL : 'https://naina-jangra.vercel.app';

const staticPages = [
  { url: '/', lastmod: new Date().toISOString().split('T')[0], changefreq: 'weekly', priority: '1.0' },
  { url: '/about', lastmod: new Date().toISOString().split('T')[0], changefreq: 'monthly', priority: '0.8' },
  { url: '/services', lastmod: new Date().toISOString().split('T')[0], changefreq: 'monthly', priority: '0.8' },
  { url: '/skills', lastmod: new Date().toISOString().split('T')[0], changefreq: 'monthly', priority: '0.8' },
  { url: '/journey', lastmod: new Date().toISOString().split('T')[0], changefreq: 'monthly', priority: '0.8' },
  { url: '/projects', lastmod: new Date().toISOString().split('T')[0], changefreq: 'weekly', priority: '0.9' },
  { url: '/blog', lastmod: new Date().toISOString().split('T')[0], changefreq: 'daily', priority: '0.9' },
  { url: '/contact', lastmod: new Date().toISOString().split('T')[0], changefreq: 'monthly', priority: '0.8' },
];

export default async function handler(req, res) {
  const originalUrl = req.headers['x-vercel-original-url'] || req.url || '';
  const isRobots = originalUrl.includes('robots.txt');

  if (isRobots) {
    const robots = `User-agent: *
Allow: /

# Disallow admin and API routes
Disallow: /admin/
Disallow: /api/

# Sitemap
Sitemap: ${BASE_URL}/sitemap.xml

# Host
Host: ${BASE_URL.replace('https://', '')}`;
    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).send(robots);
  }

  res.setHeader('Content-Type', 'application/xml');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');

  try {
    if (!sb) throw new Error('SUPABASE_URL ya Supabase key missing hai');
    const { data: posts, error } = await sb
      .from('blog_posts')
      .select('slug, updated_at, created_at, published_at, hide_from_google')
      .eq('published', true)
      .eq('status', 'published')
      .order('created_at', { ascending: false });

    if (error) throw error;

    const blogUrls = (posts || [])
      .filter(post => !post.hide_from_google)
      .map(post => ({
        url: `/blog/${post.slug}`,
        lastmod: (post.published_at || post.updated_at || post.created_at).split('T')[0],
        changefreq: 'weekly',
        priority: '0.7'
      }));

    const allUrls = [...staticPages, ...blogUrls];

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${allUrls.map(page => `  <url>
    <loc>${BASE_URL}${page.url}</loc>
    <lastmod>${page.lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

    return res.status(200).send(sitemap);
  } catch (error) {
    console.error('Sitemap generation error:', error);
    // Return minimal sitemap on error
    const minimal = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticPages.map(page => `  <url>
    <loc>${BASE_URL}${page.url}</loc>
    <lastmod>${page.lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('\n')}
</urlset>`;
    return res.status(200).send(minimal);
  }
}