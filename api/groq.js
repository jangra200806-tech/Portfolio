const { createClient } = require('@supabase/supabase-js');

// Helper: safely convert any Groq response value to text string
function toText(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value.map(item => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object") {
        return item.text || item.content || item.reasoning || JSON.stringify(item);
      }
      return String(item);
    }).join("\n");
  }
  if (typeof value === "object") {
    return value.text || value.content || value.reasoning || value.reasoning_content || JSON.stringify(value);
  }
  return String(value);
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return res.status(500).json({ error: 'Supabase not configured' });

  const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  let sb;
  try {
    sb = createClient(url, key, { global: { headers: { Authorization: 'Bearer ' + token } } });
    const { data: { user } } = await sb.auth.getUser(token);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    const { data: admin, error: adminErr } = await sb.rpc('is_admin');
    if (adminErr) return res.status(500).json({ error: 'Admin check failed' });
    if (!admin) return res.status(403).json({ error: 'Forbidden' });
  } catch (e) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch (e) {
    body = {};
  }
  const { prompt, model, maxTokens, temperature, responseFormat } = body;
  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

  const AI_PROVIDER = process.env.AI_PROVIDER || 'groq';
  const AI_API_KEY = AI_PROVIDER === 'groq' ? process.env.GROQ_API_KEY : process.env.GEMINI_API_KEY;
  if (!AI_API_KEY) {
    return res.status(500).json({ error: `${AI_PROVIDER.toUpperCase()}_API_KEY not configured` });
  }

    try {
    let content;
    let finishReason = null;
    if (AI_PROVIDER === 'groq') {
      async function groqFetch(attempt = 1, customMaxTokens = null) {
        const isReasoningModel = (model || process.env.GROQ_MODEL || '').includes('gpt-oss');
        const body = {
          model: model || process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: customMaxTokens || maxTokens || 4000,
          temperature: temperature || 0.7,
          response_format: responseFormat || { type: 'text' }
        };
        if (isReasoningModel) {
          body.reasoning_effort = "low";
        }
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${AI_API_KEY}`
          },
          body: JSON.stringify(body)
        });
        if (!response.ok) {
          const error = await response.text();
          if (response.status === 429 && attempt === 1) {
            const retryMatch = error.match(/try again in (\d+(?:\.\d+)?)s/i);
            const waitSec = retryMatch ? Math.ceil(parseFloat(retryMatch[1])) + 1 : 15;
            await new Promise(r => setTimeout(r, waitSec * 1000));
            return groqFetch(2, customMaxTokens);
          }
          return res.status(response.status).json({ error: `Groq API error: ${error}` });
        }
        const data = await response.json();
        finishReason = data.choices?.[0]?.finish_reason;
        // gpt-oss may return content in choices[0].message.content or choices[0].message.reasoning
        // For reasoning models, content might be in reasoning field
        // Use toText to handle array/object/string formats safely
        let content = toText(data.choices?.[0]?.message?.content);
        const reasoning = toText(data.choices?.[0]?.message?.reasoning);
        const reasoningContent = toText(data.choices?.[0]?.message?.reasoning_content);
        const contentLength = content ? content.length : 0;
        const reasoningLength = reasoning ? reasoning.length : 0;
        console.log(`[Groq] finish_reason: ${finishReason}, content_length: ${contentLength}, reasoning_length: ${reasoningLength}, max_tokens: ${body.max_tokens}`);
        if (!content && reasoning) {
          content = reasoning;
        }
        if (!content && reasoningContent) {
          content = reasoningContent;
        }
        if (!content) {
          // If finish_reason is length, tokens ran out - retry with more tokens
          if (finishReason === 'length' && attempt === 1) {
            const increasedTokens = Math.min((customMaxTokens || maxTokens || 4000) + 2000, 8000);
            console.log(`[Groq] Tokens exhausted, retrying with ${increasedTokens} tokens`);
            return groqFetch(2, increasedTokens);
          }
          return res.status(502).json({ error: 'AI returned empty content', raw: JSON.stringify(data) });
        }
        return content;
      }
      content = await groqFetch();
    } else {
      return res.status(400).json({ error: `Unsupported AI_PROVIDER: ${AI_PROVIDER}` });
    }

    let parsedContent = content;
    if (responseFormat && responseFormat.type === 'json_object') {
      try {
        // content is already a string from toText, but ensure it's string
        const contentStr = String(content);
        const cleanContent = contentStr.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
        parsedContent = JSON.parse(cleanContent);
      } catch (e) {
        return res.status(502).json({ error: 'AI returned invalid JSON', raw: content });
      }
    }
    return res.status(200).json({ content: parsedContent });
  } catch (error) {
    console.error('AI API error:', error);
    return res.status(500).json({ error: error.message });
  }
};