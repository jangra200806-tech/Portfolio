const { createClient } = require('@supabase/supabase-js');
const { runAgent, loadSettings } = require('./agent-run.js');

module.exports = async function handler(req, res) {
  const secret = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
    const s = await loadSettings(client);
    if (!s.enabled) return res.status(200).json({ skipped: 'disabled' });

    const now = new Date();
    const day = now.getDay();
    if (Array.isArray(s.days) && s.days.length && !s.days.includes(day)) {
      return res.status(200).json({ skipped: 'not a publishing day' });
    }
    const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    if (s.time && hhmm < s.time) return res.status(200).json({ skipped: 'before preferred time' });
    if (s.last_run && new Date(s.last_run).toDateString() === now.toDateString()) {
      return res.status(200).json({ skipped: 'already ran today' });
    }

    const result = await runAgent(client, s);
    return res.status(200).json({ ok: true, ...result });
  } catch (e) {
    console.error('cron-agent error:', e && e.message);
    return res.status(500).json({ error: e.message });
  }
};