const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const CRON_SECRET = process.env.CRON_SECRET;

console.log(`[${new Date().toISOString()}] Portfolio cron job started`);

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !CRON_SECRET) {
  console.error(`[${new Date().toISOString()}] Missing required environment variables`);
  process.exit(1);
}

async function runCron() {
  try {
    const baseUrl = 'https://naina-jangra.vercel.app';
    const response = await fetch(`${baseUrl}/api/cron/sitemap`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${CRON_SECRET}`,
        'Content-Type': 'application/xml'
      }
    });

    if (response.ok) {
      console.log(`[${new Date().toISOString()}] Sitemap regeneration triggered successfully`);
    } else {
      const error = await response.text();
      console.error(`[${new Date().toISOString()}] Failed to trigger sitemap: ${response.status} ${error}`);
      process.exit(1);
    }
  } catch (error) {
    console.error(`[${new Date().toISOString()}] Cron error: ${error.message}`);
    process.exit(1);
  }

  console.log(`[${new Date().toISOString()}] Portfolio cron job completed`);
  process.exit(0);
}

runCron();