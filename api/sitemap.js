const { createClient } = require('@supabase/supabase-js');
const { applyPendingSeoUpgrade } = require('./_lib/blog-seo-upgrade');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_KEY;

const sb = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const RAW_BASE_URL = String(process.env.BASE_URL || '').trim().replace(/\/+$/, '');
const BASE_URL = /^https?:\/\/[^/\s]+/i.test(RAW_BASE_URL) ? RAW_BASE_URL : 'https://naina-jangra.vercel.app';

const STATIC_CONTENT_LASTMOD = '2026-12-31';

const staticPages = [
  { url: '/', changefreq: 'weekly', priority: '1.0', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/about', changefreq: 'monthly', priority: '0.8', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/services', changefreq: 'monthly', priority: '0.8', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/skills', changefreq: 'monthly', priority: '0.8', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/journey', changefreq: 'monthly', priority: '0.8', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/projects', changefreq: 'weekly', priority: '0.9', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/projects/dailymate-ai', changefreq: 'monthly', priority: '0.8', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/projects/bandbuddy-ai', changefreq: 'monthly', priority: '0.8', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/projects/exotic-salon', changefreq: 'monthly', priority: '0.8', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/projects/quizzy-class', changefreq: 'monthly', priority: '0.8', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/projects/maa-mansa-devi-glass-works', changefreq: 'monthly', priority: '0.8', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/blog', changefreq: 'daily', priority: '0.9', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/contact', changefreq: 'monthly', priority: '0.8', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/privacy', changefreq: 'yearly', priority: '0.3', lastmod: STATIC_CONTENT_LASTMOD },
  { url: '/privacy-policy', changefreq: 'yearly', priority: '0.3', lastmod: STATIC_CONTENT_LASTMOD },
];

// Static pages share the last known content release date; update this constant
// when a future release changes the public pages.
const renderUrl = page => `  <url>
    <loc>${BASE_URL}${page.url}</loc>${page.lastmod ? `\n    <lastmod>${page.lastmod}</lastmod>` : ''}
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;

async function handler(req, res) {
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
      .select('*')
      .eq('published', true)
      .eq('status', 'published')
      .order('created_at', { ascending: false });

    if (error) throw error;

    const blogUrls = (posts || [])
      .map(applyPendingSeoUpgrade)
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

module.exports = handler;