// Vercel Serverless Function: /api/generate
// Matches MoDx Smart Study Platform index.html contract exactly.

function cleanSecret(val) {
  return String(val || '').trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function sendErr(res, status, code) {
  return res.status(status).json({ error: { code } });
}

function getGeminiKeys() {
  const ded = cleanSecret(process.env.GEMINI_KEY_GENERATE || process.env.GEMINI_KEYS_GENERATE).split(',').map(cleanSecret).filter(Boolean);
  const multi = cleanSecret(process.env.GEMINI_API_KEYS).split(',').map(cleanSecret).filter(Boolean);
  const single = cleanSecret(process.env.GEMINI_API_KEY);
  const seen = new Set();
  return [...ded, ...multi, ...(single ? [single] : [])].filter(k => {
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function getGeminiModels() {
  const env = cleanSecret(process.env.GEMINI_MODELS || process.env.GEMINI_MODEL)
    .split(',').map(m => m.trim()).filter(Boolean);
  return env.length ? env : ['gemini-helium', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
}

function extractJson(raw) {
  if (!raw) return null;
  const clean = String(raw).replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  const m = clean.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch (e) { return null; }
}

function normalizeReview(obj, fallbackFile) {
  const lectures = (Array.isArray(obj.lectures) ? obj.lectures : []).map(l => ({
    file: String(l.file || fallbackFile || ''),
    title: String(l.title || fallbackFile || 'Lecture'),
    summary: String(l.summary || ''),
    concepts: Array.isArray(l.concepts) ? l.concepts.map(String) : [],
    definitions: (Array.isArray(l.definitions) ? l.definitions : []).map(d => ({
      term: String(d.term || ''),
      meaning: String(d.meaning || '')
    })).filter(d => d.term || d.meaning),
    formulas: Array.isArray(l.formulas) ? l.formulas.map(String) : [],
    traps: Array.isArray(l.traps) ? l.traps.map(String) : []
  }));
  const flashcards = (Array.isArray(obj.flashcards) ? obj.flashcards : []).map(c => ({
    lecture: Number(c.lecture) || 0,
    q: String(c.q || ''),
    a: String(c.a || '')
  })).filter(c => c.q && c.a);
  const quiz = (Array.isArray(obj.quiz) ? obj.quiz : []).map(q => {
    if (q.type === 'mcq' && Array.isArray(q.options) && q.options.length >= 2) {
      return {
        type: 'mcq',
        q: String(q.q || ''),
        options: q.options.map(String),
        answer: Math.min(q.options.length - 1, Math.max(0, Number(q.answer) || 0)),
        explanation: String(q.explanation || '')
      };
    }
    return {
      type: 'tf',
      q: String(q.q || ''),
      answer: Boolean(q.answer),
      explanation: String(q.explanation || '')
    };
  }).filter(q => q.q);
  const sources = (Array.isArray(obj.sources) ? obj.sources : []).filter(s => s && s.title).map(s => ({
    title: String(s.title),
    url: typeof s.url === 'string' && /^https:\/\//.test(s.url) ? s.url : ''
  }));
  return { lectures, flashcards, quiz, sources };
}

async function fetchMultiSources(query, lang) {
  const q = String(query || '').trim();
  if (!q) return { text: '', sources: [] };
  const results = [];
  const seenUrls = new Set();
  const pushSrc = (title, url, extract) => {
    if (!title || (url && seenUrls.has(url))) return;
    if (url) seenUrls.add(url);
    results.push({ title, url: url || '', extract: extract ? String(extract).slice(0, 750) : '' });
  };

  const langs = lang === 'ar' ? ['ar', 'en'] : ['en', 'ar'];
  await Promise.all([
    ...langs.map(async (lg) => {
      try {
        const sRes = await fetch(`https://${lg}.wikipedia.org/w/rest.php/v1/search/page?limit=5&q=${encodeURIComponent(q)}`, {
          headers: { 'User-Agent': 'MoDxSmartStudy/2.0' }
        });
        if (!sRes.ok) return;
        const found = await sRes.json();
        for (const page of (found.pages || []).slice(0, 3)) {
          try {
            const sumRes = await fetch(`https://${lg}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(page.key)}`, {
              headers: { 'User-Agent': 'MoDxSmartStudy/2.0' }
            });
            if (!sumRes.ok) continue;
            const sum = await sumRes.json();
            if (!sum.extract || sum.type === 'disambiguation') continue;
            pushSrc(
              `${lg === 'ar' ? 'ويكيبيديا العربية: ' : 'English Wikipedia: '}${sum.title}`,
              `https://${lg}.wikipedia.org/wiki/${encodeURIComponent(page.key)}`,
              sum.extract
            );
          } catch (e) {}
        }
      } catch (e) {}
    }),
    (async () => {
      try {
        const bRes = await fetch(`
