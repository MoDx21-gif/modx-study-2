// Vercel Serverless Function: POST /api/chat
// Contextual AI Tutor (دكتور مودكس / دكتورة جيسي) grounded in the active lecture page.

function cleanSecret(val) {
  return String(val || '').trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function sanitizeErr(msg) {
  return String(msg || '')
    .replace(/key=[^&\s"']+/gi, 'key=***')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '***')
    .slice(0, 200);
}

function getGeminiKeys() {
  const multi = cleanSecret(process.env.GEMINI_API_KEYS).split(',').map(cleanSecret).filter(Boolean);
  const single = cleanSecret(process.env.GEMINI_API_KEY);
  const seen = new Set();
  return [...multi, ...(single ? [single] : [])].filter(k => {
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function fetchWithTimeout(url, options, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), Math.max(1500, timeoutMs));
  return fetch(url, { ...options, signal: ctrl.signal }).finally(() => clearTimeout(t));
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: { code: 'method_not_allowed' } });

  const deadline = Date.now() + 20000;
  const geminiKeys = getGeminiKeys();
  const groqKey = cleanSecret(process.env.GROQ_API_KEY);
  const openaiKey = cleanSecret(process.env.OPENAI_API_KEY);

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const message = String(body.message || '').trim().slice(0, 2000);
    const context = String(body.context || '').trim().slice(0, 4500);
    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const persona = body.gender === 'female' ? 'دكتورة جيسي' : 'دكتور مودكس';
    const studentName = String(body.studentName || 'بطل').trim().split(/\s+/)[0];
    const lang = body.lang === 'en' ? 'en' : 'ar';

    if (!message) return res.status(400).json({ error: { code: 'empty_message' } });
    if (!geminiKeys.length && !groqKey && !openaiKey) {
      return res.status(503).json({ error: { code: 'no_key', detail: 'مفيش مفتاح AI مفعّل حالياً على Vercel.' } });
    }

    const systemPrompt = lang === 'en'
      ? `You are ${body.gender === 'female' ? 'Dr. Jessy' : 'Dr. MoDx'}, a clear, witty, concise university tutor helping ${studentName}. Answer based primarily on the lecture context below. Use plain clear paragraphs and short examples. No fluff.\n\nLecture context:\n${context}`
      : `أنت ${persona} — مدرّس جامعي مصري شاطر وعملي بتشرح لـ ${studentName} بأسلوب طبيعي وبسيط من غير حشو أو كلام مصطنع. اعتمد في إجابتك على محتوى المحاضرة اللي تحت، وادّي مثال عملي لو ينفع، ولو السؤال فيه مصطلح إنجليزي وضّحه بالعربي ببساطة. خليك مركز في حدود 4 إلى 8 جمل مفيدة إلا لو الطالب طلب تفصيل أكتر.\n\nسياق المحاضرة الحالية:\n${context}`;

    const errors = [];

    // 1. Groq (fast chat)
    if (groqKey) {
      try {
        const msgs = [
          { role: 'system', content: systemPrompt },
          ...history.map(h => ({ role: h.role === 'assistant' ? 'assistant' : 'user', content: String(h.content || '').slice(0, 1000) })),
          { role: 'user', content: message }
        ];
        const r = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
          body: JSON.stringify({ model: cleanSecret(process.env.GROQ_MODEL) || 'llama-3.3-70b-versatile', temperature: 0.6, messages: msgs })
        }, Math.min(10000, deadline - Date.now() - 800));
        if (r.ok) {
          const d = await r.json();
          const reply = d?.choices?.[0]?.message?.content;
          if (reply && reply.trim()) return res.status(200).json({ reply: reply.trim(), provider: 'groq' });
        } else errors.push(`groq:${r.status}`);
      } catch (e) { errors.push(`groq:err:${sanitizeErr(e?.message || e)}`); }
    }

    // 2. Gemini
    if (geminiKeys.length) {
      const models = cleanSecret(process.env.GEMINI_MODELS || 'gemini-2.5-flash,gemini-2.5-flash-lite,gemini-2.0-flash')
        .split(',').map(s => s.trim()).filter(Boolean);
      const contents = [
        ...history.map(h => ({ role: h.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(h.content || '').slice(0, 1000) }] })),
        { role: 'user', parts: [{ text: message }] }
      ];
      for (const model of models) {
        const rem = deadline - Date.now();
        if (rem < 3000) break;
        try {
          const r = await fetchWithTimeout(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKeys[0])}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemPrompt }] },
                contents,
                generationConfig: { temperature: 0.6, maxOutputTokens: 900 }
              })
            },
            Math.min(12000, rem - 800)
          );
          if (!r.ok) { errors.push(`gemini:${model}:${r.status}`); continue; }
          const d = await r.json();
          const reply = d?.candidates?.[0]?.content?.parts?.find(p => p?.text)?.text;
          if (reply && reply.trim()) return res.status(200).json({ reply: reply.trim(), provider: `gemini:${model}` });
        } catch (e) { errors.push(`gemini:${model}:err:${sanitizeErr(e?.message || e)}`); }
      }
    }

    // 3. OpenAI
    if (openaiKey && deadline - Date.now() > 3500) {
      try {
        const msgs = [
          { role: 'system', content: systemPrompt },
          ...history.map(h => ({ role: h.role === 'assistant' ? 'assistant' : 'user', content: String(h.content || '').slice(0, 1000) })),
          { role: 'user', content: message }
        ];
        const r = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
          body: JSON.stringify({ model: cleanSecret(process.env.OPENAI_MODEL) || 'gpt-4o-mini', temperature: 0.6, messages: msgs })
        }, Math.min(10000, deadline - Date.now() - 800));
        if (r.ok) {
          const d = await r.json();
          const reply = d?.choices?.[0]?.message?.content;
          if (reply && reply.trim()) return res.status(200).json({ reply: reply.trim(), provider: 'openai' });
        } else errors.push(`openai:${r.status}`);
      } catch (e) { errors.push(`openai:err:${sanitizeErr(e?.message || e)}`); }
    }

    return res.status(503).json({ error: { code: 'chat_failed', detail: errors[0] || 'all_failed', errors } });
  } catch (e) {
    return res.status(500).json({ error: { code: 'server', detail: sanitizeErr(e?.message || e) } });
  }
};
