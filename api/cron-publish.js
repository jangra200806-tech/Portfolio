// Vercel Cron Job for Scheduled Publishing
// Runs every hour to check for posts that need to be published
// Add to vercel.json: "crons": [{"path": "/api/cron-publish", "schedule": "0 * * * *"}]

import { createClient } from '@supabase/supabase-js';

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  // Verify cron secret
  const authHeader = req.headers.authorization;
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const now = new Date().toISOString();
    
    // Find posts scheduled for publishing
    const { data: posts, error } = await sb
      .from('blog_posts')
      .select('id, title, slug')
      .eq('status', 'scheduled')
      .lte('publish_at', now)
      .neq('published', true);
    
    if (error) throw error;
    
    if (!posts || posts.length === 0) {
      return res.status(200).json({ message: 'No posts to publish', published: 0 });
    }
    
    let published = 0;
    const errors = [];
    
    for (const post of posts) {
      try {
        const { error: updateError } = await sb
          .from('blog_posts')
          .update({ 
            published: true, 
            status: 'published',
            updated_at: new Date().toISOString()
          })
          .eq('id', post.id);
        
        if (updateError) throw updateError;
        
        published++;
        console.log(`Published: ${post.title} (${post.slug})`);
      } catch (e) {
        errors.push({ post: post.title, error: e.message });
      }
    }
    
    // Trigger sitemap regeneration (optional - could call a webhook)
    // await fetch(`${process.env.BASE_URL}/api/regenerate-sitemap`, { method: 'POST' });
    
    return res.status(200).json({ 
      message: `Published ${published} post(s)`,
      published,
      errors
    });
  } catch (error) {
    console.error('Cron error:', error);
    return res.status(500).json({ error: error.message });
  }
}