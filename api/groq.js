export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Verify admin authentication
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized - No token provided' });
  }

  const token = authHeader.replace('Bearer ', '');
  
  // Verify token with Supabase
  const { createClient } = await import('@supabase/supabase-js');
  const sb = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
  );

  const { data: { user }, error: authError } = await sb.auth.getUser(token);
  if (authError || !user) {
    return res.status(401).json({ error: 'Unauthorized - Invalid token' });
  }

  // Check if user is admin
  const { data: isAdmin, error: adminError } = await sb.rpc('is_admin');
  if (adminError || !isAdmin) {
    return res.status(403).json({ error: 'Forbidden - Admin access required' });
  }

  const { prompt, model, maxTokens, temperature, responseFormat } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  // AI Provider configuration (easy to swap)
  const AI_PROVIDER = process.env.AI_PROVIDER || 'groq'; // 'groq' | 'gemini'
  const AI_API_KEY = AI_PROVIDER === 'groq' ? process.env.GROQ_API_KEY : process.env.GEMINI_API_KEY;
  
  if (!AI_API_KEY) {
    return res.status(500).json({ error: `${AI_PROVIDER.toUpperCase()}_API_KEY not configured` });
  }

  try {
    let content;
    
    if (AI_PROVIDER === 'groq') {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${AI_API_KEY}`
        },
        body: JSON.stringify({
          model: model || 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: maxTokens || 4000,
          temperature: temperature || 0.7,
          response_format: responseFormat || { type: 'text' }
        })
      });

      if (!response.ok) {
        const error = await response.text();
        return res.status(response.status).json({ error: `Groq API error: ${error}` });
      }

      const data = await response.json();
      content = data.choices[0].message.content;
    }
    // Add other providers here (Gemini, etc.) in the future
    // else if (AI_PROVIDER === 'gemini') { ... }

    // Parse JSON if response format is JSON
    let parsedContent = content;
    if (responseFormat?.type === 'json_object') {
      try {
        // Clean up markdown fences if present
        const cleanContent = content.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
        parsedContent = JSON.parse(cleanContent);
      } catch (e) {
        console.warn('Failed to parse JSON response:', e);
        parsedContent = { raw: content };
      }
    }

    return res.status(200).json({ content: parsedContent });
  } catch (error) {
    console.error('AI API error:', error);
    return res.status(500).json({ error: error.message });
  }
}