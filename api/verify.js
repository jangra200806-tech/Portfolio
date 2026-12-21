const { createClient } = require('@supabase/supabase-js');

async function verifyAdmin(req) {
  const header = String(req.headers.authorization || '');
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return { status: 401, error: 'Login token missing hai.' };
  const token = match[1].trim();
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return { status: 500, error: 'SUPABASE_URL ya SUPABASE_KEY missing hai.' };

  let userRes;
  try {
    userRes = await fetch(url + '/auth/v1/user', {
      headers: { apikey: key, Authorization: 'Bearer ' + token },
    }, { signal: AbortSignal.timeout(15000) });
  } catch (e) {
    return { status: 502, error: 'Supabase auth check nahi hua.' };
  }
  if (userRes.status === 401 || userRes.status === 403) return { status: 401, error: 'Token invalid ya expire ho gaya.' };
  if (!userRes.ok) return { status: 502, error: 'Supabase auth check failed.' };
  const user = await userRes.json().catch(() => null);
  if (!user || !user.id) return { status: 401, error: 'Login user verify nahi hua.' };

  let rpcRes;
  try {
    rpcRes = await fetch(url + '/rest/v1/rpc/is_admin', {
      method: 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: '{}',
    }, { signal: AbortSignal.timeout(15000) });
  } catch (e) {
    return { status: 502, error: 'Admin check nahi hua.' };
  }
  if (rpcRes.status === 401 || rpcRes.status === 403) return { status: 403, error: 'Aap admin nahi ho.' };
  if (!rpcRes.ok) return { status: 502, error: 'Admin check failed.' };
  const isAdmin = await rpcRes.json().catch(() => false);
  if (isAdmin !== true && isAdmin !== 'true') return { status: 403, error: 'Aap admin nahi ho.' };
  return { user, token };
}

function send(res, status, body) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  return res.status(status).json(body);
}

async function wikipediaSearch(query) {
  const url = 'https://en.wikipedia.org/w/api.php?' +
    'action=query&list=search&srsearch=' + encodeURIComponent(query) +
    '&format=json&srlimit=5';
  const res = await fetch(url, {
    headers: { 'Accept': 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error('Wikipedia ' + res.status);
  const data = await res.json();
  return (data.query && data.query.search || []).map(item => ({
    title: item.title || '',
    snippet: item.snippet || '',
    pageid: item.pageid || 0,
  }));
}

async function fetchWikipediaExtract(title) {
  const url = 'https://en.wikipedia.org/w/api.php?' +
    'action=query&prop=extracts&exintro=1&explaintext=1&titles=' +
    encodeURIComponent(title) + '&format=json';
  const res = await fetch(url, {
    headers: { 'Accept': 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) return null;
  const data = await res.json();
  const pages = data.query && data.query.pages;
  if (!pages) return null;
  const key = Object.keys(pages)[0];
  return pages[key] && pages[key].extract ? pages[key].extract : null;
}

async function checkDuplicate(client, title, content, excludeId) {
  const { data } = await client.from('blog_posts')
    .select('id, title, content')
    .eq('status', 'published');
  const existing = data || [];
  let duplicates = [];

  const tLower = String(title || '').toLowerCase();
  const cLower = String(content || '').toLowerCase();

  for (const p of existing) {
    if (excludeId && String(p.id) === String(excludeId)) continue;
    const pt = String(p.title || '').toLowerCase();
    const pc = String(p.content || '').toLowerCase();

    if (tLower === pt || tLower.includes(pt) || pt.includes(tLower)) {
      duplicates.push({ id: p.id, title: p.title, reason: 'Same or overlapping title', similarity: 'high' });
      continue;
    }

    const pTitleWords = new Set(pt.split(/\s+/).filter(Boolean));
    const tWords = new Set(tLower.split(/\s+/).filter(Boolean));
    let common = 0;
    for (const w of tWords) if (pTitleWords.has(w)) common++;
    const titleSim = tWords.size ? common / tWords.size : 0;

    if (titleSim >= 0.7) {
      duplicates.push({ id: p.id, title: p.title, reason: 'Title similarity >= 70%', similarity: 'medium' });
      continue;
    }

    const pWords = new Set(pc.split(/\s+/).filter(Boolean));
    const cWords = new Set(cLower.split(/\s+/).filter(Boolean));
    let cCommon = 0;
    for (const w of cWords) if (pWords.has(w)) cCommon++;
    const contentSim = cWords.size ? cCommon / cWords.size : 0;

    if (contentSim >= 0.6) {
      duplicates.push({ id: p.id, title: p.title, reason: 'Content similarity >= 60%', similarity: 'medium' });
    }
  }
  return duplicates;
}

async function verifyFacts(factsToCheck) {
  const results = [];
  if (!Array.isArray(factsToCheck) || factsToCheck.length === 0) {
    return results;
  }
  for (const fact of factsToCheck.slice(0, 10)) {
    const f = String(fact || '').trim();
    if (!f) continue;
    let matched = false;
    let wikiSnippets = [];
    try {
      const search = await wikipediaSearch(f);
      if (search.length > 0) {
        matched = true;
        wikiSnippets = search.slice(0, 3);
      }
    } catch (e) {}
    results.push({
      fact: f,
      wikipedia_match: matched,
      snippets: wikiSnippets,
      confidence: matched ? 'likely_present' : 'not_found_on_wikipedia',
    });
  }
  return results;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();

  const auth = await verifyAdmin(req);
  if (auth.status) return send(res, auth.status, { error: auth.error });

  const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

  const action = String(req.query.action || (req.body && req.body.action) || '');

  try {
    switch (action) {
      case 'check': {
        let body;
        try {
          body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
        } catch (_) {
          body = {};
        }
        const { title, content, facts_to_check, exclude_id } = body;

        const duplicates = await checkDuplicate(client, title || '', content || '', exclude_id || null);
        const factResults = await verifyFacts(Array.isArray(facts_to_check) ? facts_to_check : []);

        const hasHighDupe = duplicates.some(d => d.similarity === 'high');
        const blocked = hasHighDupe;
        const factsAllOk = factResults.length > 0 ? factResults.every(r => r.wikipedia_match) : true;

        return send(res, 200, {
          ok: true,
          blocked,
          duplicates,
          fact_checks: factResults,
          facts_all_likely: factsAllOk,
          can_publish: !blocked && factsAllOk,
          summary: {
            duplicate_count: duplicates.length,
            high_similarity: blocked ? 1 : 0,
            facts_checked: factResults.length,
            facts_matched: factResults.filter(r => r.wikipedia_match).length,
          },
        });
      }

      case 'post_verify': {
        const postId = req.query.post_id || (req.body && req.body.post_id);
        if (!postId) return send(res, 400, { ok: false, error: 'post_id chahiye.' });
        const { data: post } = await client.from('blog_posts').select('*').eq('id', postId).maybeSingle();
        if (!post) return send(res, 404, { ok: false, error: 'Post nahi mila.' });

        const facts = post.facts_to_check ? (() => { try { return JSON.parse(post.facts_to_check); } catch (_) { return []; } })() : [];
        const factResults = await verifyFacts(facts);

        return send(res, 200, {
          ok: true,
          post_id: postId,
          title: post.title,
          status: post.status,
          fact_checks: factResults,
          facts_all_likely: factResults.length > 0 ? factResults.every(r => r.wikipedia_match) : true,
        });
      }

      case 'gate': {
        let body;
        try {
          body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
        } catch (_) {
          body = {};
        }
        const { title, content, facts_to_check, auto_publish, exclude_id } = body;

        const duplicates = await checkDuplicate(client, title || '', content || '', exclude_id || null);
        const factResults = await verifyFacts(Array.isArray(facts_to_check) ? facts_to_check : []);

        const hasHighDupe = duplicates.some(d => d.similarity === 'high');
        const factsAllOk = factResults.length > 0 ? factResults.every(r => r.wikipedia_match) : true;
        const canPublish = auto_publish ? (!hasHighDupe && factsAllOk) : true;

        return send(res, 200, {
          ok: true,
          can_publish: canPublish,
          blocked: !canPublish,
          duplicates,
          fact_checks: factResults,
          gate_reason: canPublish ? null : (hasHighDupe ? 'Duplicate post detected' : 'Facts not verified on Wikipedia'),
        });
      }

      case 'status': {
        return send(res, 200, {
          ok: true,
          wikipedia_available: true,
          duplicate_check_enabled: true,
          fact_gate_enabled: true,
          message: 'Verification layer active. Duplicate + Wikipedia fact checking available.',
        });
      }

      default:
        return send(res, 400, { error: 'Unknown action. Use: check, post_verify, gate, status' });
    }
  } catch (e) {
    console.error('verify error:', e && e.message);
    return send(res, 500, { ok: false, error: e.message || 'Verification failed.' });
  }
};
