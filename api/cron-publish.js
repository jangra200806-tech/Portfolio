import { createClient } from '@supabase/supabase-js';

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
);

const CRON_SECRET = process.env.CRON_SECRET;

export default async function handler(req, res) {
  // Verify cron secret
  const authHeader = req.headers.authorization;
  if (!authHeader || authHeader !== `Bearer ${CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const now = new Date().toISOString();

    // Find scheduled posts that should be published
    const { data: posts, error } = await sb
      .from('blog_posts')
      .select('id, slug, title')
      .eq('status', 'scheduled')
      .lte('publish_at', now);

    if (error) throw error;

    if (!posts || posts.length === 0) {
      return res.status(200).json({ message: 'No posts to publish', published: 0 });
    }

    let published = 0;
    let errors = [];

    for (const post of posts) {
      const { error: updateError } = await sb
        .from('blog_posts')
        .update({
          status: 'published',
          published: true,
          published_at: now,
          updated_at: now
        })
        .eq('id', post.id);

      if (updateError) {
        errors.push({ slug: post.slug, error: updateError.message });
      } else {
        published++;
      }
    }

    return res.status(200).json({
      message: `Published ${published} post(s)`,
      published,
      errors
    });
  } catch (error) {
    console.error('Cron publish error:', error);
    return res.status(500).json({ error: error.message });
  }
}