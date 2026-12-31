const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const { applyPendingSeoUpgrade } = require('../api/_lib/blog-seo-upgrade');

// Supabase config (use service role key for admin access)
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ffughegviaujhdatcmtt.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY;

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const BASE_URL = 'https://naina-jangra.vercel.app';

async function generateSitemap() {
  console.log('Fetching published blog posts...');
  
  const { data: posts, error } = await sb
    .from('blog_posts')
    .select('*')
    .eq('published', true)
    .eq('status', 'published')
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('Error fetching posts:', error);
    process.exit(1);
  }
  
  console.log(`Found ${posts?.length || 0} published posts`);
  
  const staticPages = [
    { url: '/', changefreq: 'weekly', priority: 1.0, lastmod: '2026-12-31' },
    { url: '/about', changefreq: 'monthly', priority: 0.8, lastmod: '2026-12-31' },
    { url: '/services', changefreq: 'monthly', priority: 0.8, lastmod: '2026-12-31' },
    { url: '/skills', changefreq: 'monthly', priority: 0.8, lastmod: '2026-12-31' },
    { url: '/journey', changefreq: 'monthly', priority: 0.8, lastmod: '2026-12-31' },
    { url: '/projects', changefreq: 'weekly', priority: 0.9, lastmod: '2026-12-31' },
    { url: '/projects/dailymate-ai', changefreq: 'monthly', priority: 0.8, lastmod: '2026-12-31' },
    { url: '/projects/bandbuddy-ai', changefreq: 'monthly', priority: 0.8, lastmod: '2026-12-31' },
    { url: '/projects/exotic-salon', changefreq: 'monthly', priority: 0.8, lastmod: '2026-12-31' },
    { url: '/projects/quizzy-class', changefreq: 'monthly', priority: 0.8, lastmod: '2026-12-31' },
    { url: '/projects/maa-mansa-devi-glass-works', changefreq: 'monthly', priority: 0.8, lastmod: '2026-12-31' },
    { url: '/blog', changefreq: 'daily', priority: 0.9, lastmod: '2026-12-31' },
    { url: '/contact', changefreq: 'monthly', priority: 0.8, lastmod: '2026-12-31' },
    { url: '/privacy', changefreq: 'yearly', priority: 0.3, lastmod: '2026-12-31' },
    { url: '/privacy-policy', changefreq: 'yearly', priority: 0.3, lastmod: '2026-12-31' },
  ];
  
  const blogUrls = (posts || [])
    .map(applyPendingSeoUpgrade)
    .filter(post => post.slug && !post.hide_from_google && !post.noindex)
    .map(post => ({
      url: `/blog/${post.slug}`,
      lastmod: String(post.updated_at || post.published_at || post.created_at || '').split('T')[0] || undefined,
      changefreq: 'weekly',
      priority: 0.7
    }));
  
  const allUrls = [...staticPages, ...blogUrls];
  
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${allUrls.map(page => `  <url>
    <loc>${BASE_URL}${page.url}</loc>
    ${page.lastmod ? `<lastmod>${new Date(page.lastmod).toISOString().split('T')[0]}</lastmod>` : ''}
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
    <xhtml:link rel="alternate" hreflang="en-IN" href="${BASE_URL}${page.url}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}${page.url}" />
  </url>`).join('\n')}
</urlset>`;
  
  const outputPath = path.join(__dirname, '..', 'sitemap.xml');
  fs.writeFileSync(outputPath, sitemap);
  console.log(`Sitemap generated at ${outputPath}`);
  console.log(`Total URLs: ${allUrls.length}`);
  console.log('robots.txt is maintained as a source file and is not overwritten by this script.');
}

generateSitemap().catch(console.error);