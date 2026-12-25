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
  { url: '/', changefreq: 'weekly', priority: '1.0' },
  { url: '/about', changefreq: 'monthly', priority: '0.8' },
  { url: '/services', changefreq: 'monthly', priority: '0.8' },
  { url: '/skills', changefreq: 'monthly', priority: '0.8' },
  { url: '/journey', changefreq: 'monthly', priority: '0.8' },
  { url: '/projects', changefreq: 'weekly', priority: '0.9' },
  { url: '/blog', changefreq: 'daily', priority: '0.9' },
  { url: '/contact', changefreq: 'monthly', priority: '0.8' },
  { url: '/privacy', changefreq: 'yearly', priority: '0.3' },
  { url: '/privacy-policy', changefreq: 'yearly', priority: '0.3' },
];

// Static pages carry no reliable per-file modification date, so omit lastmod
// instead of claiming every page changed today.
const renderUrl = page => `  <url>
    <loc>${BASE_URL}${page.url}</loc>${page.lastmod ? `\n    <lastmod>${page.lastmod}</lastmod>` : ''}
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;

export default async function handler(req, res) {
  const originalUrl = req.headers['x-vercel-original-url'] || req.url || '';
  const isRobots = originalUrl.includes('robots.txt');

  if (isRobots) {
    const robots = `# Public portfolio and blog crawling
User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: Googlebot
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: Google-Extended
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: Bingbot
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: OAI-SearchBot
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: GPTBot
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: ChatGPT-User
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: PerplexityBot
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: Perplexity-User
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: ClaudeBot
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: Claude-SearchBot
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: Claude-User
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: Applebot
Allow: /
Disallow: /admin
Disallow: /api/

User-agent: Applebot-Extended
Allow: /
Disallow: /admin
Disallow: /api/

Sitemap: ${BASE_URL}/sitemap.xml`;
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
      .select('slug, updated_at, created_at, published_at, hide_from_google, noindex')
      .eq('published', true)
      .eq('status', 'published')
      .order('created_at', { ascending: false });

    if (error) throw error;

    const blogUrls = (posts || [])
      .filter(post => post.slug && !post.hide_from_google && !post.noindex)
      .map(post => ({
        url: `/blog/${post.slug}`,
        lastmod: String(post.updated_at || post.published_at || post.created_at || '').split('T')[0] || undefined,
        changefreq: 'weekly',
        priority: '0.7'
      }));

    const allUrls = [...staticPages, ...blogUrls];

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${allUrls.map(renderUrl).join('\n')}
</urlset>`;

    return res.status(200).send(sitemap);
  } catch (error) {
    console.error('Sitemap generation error:', error);
    // Return minimal sitemap on error
    const minimal = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticPages.map(renderUrl).join('\n')}
</urlset>`;
    return res.status(200).send(minimal);
  }
}