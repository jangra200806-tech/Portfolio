/**
 * Success / failure notifications for the daily Blogger job.
 *
 * Supported channels (all optional, configure any one):
 *   - NTFY_TOPIC                 -> https://ntfy.sh/<topic> (default channel)
 *   - NOTIFY_WEBHOOK_URL         -> Slack / Discord / generic JSON webhook
 *   - TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
 *   - RESEND_API_KEY + ALERT_EMAIL_TO (+ ALERT_EMAIL_FROM)
 *
 * No secret values are logged. Provider errors are reduced to HTTP status
 * messages so credentials cannot leak into logs or history.
 */

const { escapeHtml, redactSecrets, singleLine } = require('./blog-automation.js');

function channelStatus() {
  const env = process.env;
  return {
    ntfy: Boolean(String(env.NTFY_TOPIC || '').trim()),
    webhook: Boolean(String(env.NOTIFY_WEBHOOK_URL || '').trim()),
    telegram: Boolean(String(env.TELEGRAM_BOT_TOKEN || '').trim() && String(env.TELEGRAM_CHAT_ID || '').trim()),
    resend: Boolean(String(env.RESEND_API_KEY || '').trim() && String(env.ALERT_EMAIL_TO || '').trim()),
  };
}

function buildMessage(record) {
  const status = record.status || 'unknown';
  const title = singleLine(record.title || '(untitled)', 160);
  const lines = [];
  if (status === 'published') {
    lines.push(`Published: ${title}`);
  } else if (status === 'skipped') {
    lines.push(`Skipped: ${record.reason || 'duplicate protection'}`);
  } else {
    lines.push(`FAILED: ${title}`);
  }
  if (record.category) lines.push(`Category: ${record.category}`);
  if (record.focus_keyword) lines.push(`Keyword: ${record.focus_keyword}`);
  if (record.url) lines.push(`URL: ${record.url}`);
  if (record.post_id) lines.push(`Blogger post ID: ${record.post_id}`);
  if (record.run_key) lines.push(`Run: ${record.run_key}`);
  if (record.stage) lines.push(`Stage: ${record.stage}`);
  if (record.error) lines.push(`Error: ${singleLine(record.error, 600)}`);
  if (record.history_saved === false) lines.push('Warning: History save failed. Check Vercel logs.');
  return redactSecrets(lines.join('\n'));
}

function safeError(error) {
  return redactSecrets(error && error.message ? error.message : String(error || 'request failed')).slice(0, 300);
}

async function postNtfy(record, subject, message) {
  const topic = String(process.env.NTFY_TOPIC || '').trim();
  if (!topic) return null;
  const base = String(process.env.NTFY_URL || 'https://ntfy.sh').trim().replace(/\/+$/, '');
  const headers = {
    'Content-Type': 'text/plain; charset=utf-8',
    'Title': 'Blog Agent',
    'Priority': record.status === 'published' ? '3' : '5',
    'Tags': record.status === 'published' ? 'white_check_mark' : 'warning',
  };
  if (record.url && /^https?:\/\//i.test(record.url)) headers.Click = record.url;

  try {
    const res = await fetch(`${base}/${encodeURIComponent(topic)}`, {
      method: 'POST',
      headers,
      body: `${subject}\n\n${message}`,
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return { channel: 'ntfy', ok: false, error: `HTTP ${res.status}` };
    return { channel: 'ntfy', ok: true };
  } catch (error) {
    return { channel: 'ntfy', ok: false, error: safeError(error) };
  }
}

async function postWebhook(record, subject, message) {
  const url = String(process.env.NOTIFY_WEBHOOK_URL || '').trim();
  if (!url) return null;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: `${subject}\n\n${message}`,
        content: `${subject}\n\n${message}`,
        title: subject,
        status: record.status || 'unknown',
        url: record.url || '',
        post_id: record.post_id || '',
        run_key: record.run_key || '',
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return { channel: 'webhook', ok: false, error: `HTTP ${res.status}` };
    return { channel: 'webhook', ok: true };
  } catch (error) {
    return { channel: 'webhook', ok: false, error: safeError(error) };
  }
}

async function postTelegram(record, subject, message) {
  const token = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = String(process.env.TELEGRAM_CHAT_ID || '').trim();
  if (!token || !chatId) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: `${subject}\n\n${message}`,
        disable_web_page_preview: false,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return { channel: 'telegram', ok: false, error: `HTTP ${res.status}` };
    return { channel: 'telegram', ok: true };
  } catch (error) {
    return { channel: 'telegram', ok: false, error: safeError(error) };
  }
}

async function postResend(record, subject, message) {
  const apiKey = String(process.env.RESEND_API_KEY || '').trim();
  const to = String(process.env.ALERT_EMAIL_TO || '').trim();
  if (!apiKey || !to) return null;
  const from = String(process.env.ALERT_EMAIL_FROM || 'Blog Agent <onboarding@resend.dev>').trim();
  const html = `<p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>` +
    (record.url ? `<p><a href="${escapeHtml(record.url)}">Open published post</a></p>` : '');
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ from, to: [to], subject, text: message, html }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return { channel: 'email', ok: false, error: `HTTP ${res.status}` };
    return { channel: 'email', ok: true };
  } catch (error) {
    return { channel: 'email', ok: false, error: safeError(error) };
  }
}

async function sendNotification(record) {
  const isPublished = record.status === 'published';
  const subject = isPublished
    ? `[Blog Agent] Published: ${singleLine(record.title || 'New post', 110)}`
    : `[Blog Agent] Failed${record.stage ? ` at ${record.stage}` : ''}`;
  const message = buildMessage(record);

  const tasks = [
    postNtfy(record, subject, message),
    postWebhook(record, subject, message),
    postTelegram(record, subject, message),
    postResend(record, subject, message),
  ];
  const settled = await Promise.allSettled(tasks);
  const channels = [];
  let skipped = true;
  for (const item of settled) {
    if (item.status === 'fulfilled' && item.value) {
      skipped = false;
      channels.push(item.value);
    } else if (item.status === 'rejected') {
      skipped = false;
      channels.push({ channel: 'unknown', ok: false, error: safeError(item.reason) });
    }
  }

  return {
    ok: channels.some(c => c.ok),
    skipped: skipped || channels.length === 0,
    channels,
  };
}

module.exports = {
  channelStatus,
  buildMessage,
  sendNotification,
};
