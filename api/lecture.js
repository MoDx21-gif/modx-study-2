// Vercel Serverless Function: POST /api/lecture
// Structures raw lecture text (and optional base64 images via Gemini Vision) into:
// clean Book pages + smart Quiz questions, with Gemini -> Groq -> OpenRouter -> OpenAI fallback.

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
  const ded = cleanSecret(process.env.GEMINI_KEY_LECTURE || process.env.GEMINI_API_KEYS).split(',').map(cleanSecret).filter(Boolean);
  const single = cleanSecret(process.env.GEMINI_API_KEY);
  const seen = new Set();
  return [...ded, ...(single ? [single] : [])].filter(k => {
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function getTextModels() {
  const env = cleanSecret(process.env.GEMINI_MODELS || process.env.GEMINI_MODEL).split(',').map(m => m.trim()).filter(Boolean);
  return env.length ? env : ['gemini-helium', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
}

function fetchWithTimeout(url, options, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), Math.max(1500, timeoutMs));
  return fetch(url, { ...options, signal: ctrl.signal }).finally(() => clearTimeout(t));
}

function extractJson(text) {
  const s = String(text || '').trim();
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced ? fenced[1].trim() : s;
  const first = raw.indexOf('{');
  const last = raw.lastIndexOf('}');
  if (first === -1 || last === -1 || last <= first) throw new Error('no_json_object');
  return JSON.parse(raw.slice(first, last + 1));
}

function normalizeLecture(data, fallbackTitle) {
  const pages = Array.isArray(data?.pages) ? data.pages : [];
  const cleanPages = pages.slice(0, 12).map((p, idx) => ({
    title: String(p?.title || `صفحة ${idx + 1}`).trim(),
    layout: ['concept', 'code', 'table', 'diagram', 'trap'].includes(p?.layout) ? p.layout : 'concept',
    paragraphs: Array.isArray(p?.paragraphs) ? p.paragraphs.map(String).filter(Boolean).slice(0, 5) : [],
    bullets: Array.isArray(p?.bullets) ? p.bullets.map(String).filter(Boolean).slice(0, 6) : [],
    codeBlock: p?.codeBlock ? String(p.codeBlock).trim() : '',
    table: (p?.table && Array.isArray(p.table.headers) && Array.isArray(p.table.rows))
      ? {
          headers: p.table.headers.map(String).slice(0, 5),
          rows: p.table.rows.slice(0, 8).map(r => Array.isArray(r) ? r.map(String).slice(0, 5) : [String(r)])
        }
      : null,
    diagramNodes: Array.isArray(p?.diagramNodes) ? p.diagramNodes.map(String).filter(Boolean).slice(0, 6) : [],
    analogy: String(p?.analogy || '').trim(),
    examTrap: String(p?.examTrap || '').trim(),
    spokenScript: String(p?.spokenScript || '').trim()
  })).filter(p => p.paragraphs.length || p.bullets.length || p.codeBlock || p.table);

  const questions = Array.isArray(data?.questions) ? data.questions : [];
  const cleanQuestions = questions.slice(0, 18).map(q => {
    const opts = Array.isArray(q?.options) ? q.options.map(String).filter(Boolean).slice(0, 4) : [];
    const ci = Number(q?.correctIndex);
    return {
      difficulty: ['easy', 'medium', 'hard'].includes(q?.difficulty) ? q.difficulty : 'easy',
      q: String(q?.q || '').trim(),
      options: opts.length >= 2 ? opts : ['صح', 'خطأ'],
      correctIndex: Number.isInteger(ci) && ci >= 0 && ci < (opts.length >= 2 ? opts.length : 2) ? ci : 0,
      explanation: String(q?.explanation || '').trim()
    };
  }).filter(q => q.q.length > 5);

  return {
    title: String(data?.title || fallbackTitle || 'محاضرة جديدة').trim(),
    subject: String(data?.subject || 'مادة دراسية').trim(),
    summary: String(data?.summary || '').trim(),
    pages: cleanPages,
    questions: cleanQuestions
  };
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: { code: 'method_not_allowed' } });

  const deadline = Date.now() + 26000;
  const geminiKeys = getGeminiKeys();
  const groqKey = cleanSecret(process.env.GROQ_API_KEY);
  const openrouterKey = cleanSecret(process.env.OPENROUTER_API_KEY);
  const openaiKey = cleanSecret(process.env.OPENAI_API_KEY);

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const action = String(body.action || 'structure');
    const titleHint = String(body.title || '').trim();
    const rawText = String(body.text || '').trim().slice(0, 18000);
    const images = Array.isArray(body.images) ? body.images.slice(0, 3) : [];
    const lang = body.lang === 'en' ? 'en' : 'ar';

    // Mode 1: OCR / Read image page via Gemini Vision
    if (action === 'ocr') {
      if (!geminiKeys.length) return res.status(503).json({ error: { code: 'no_key', detail: 'GEMINI_API_KEY required for image OCR' } });
      if (!images.length) return res.status(400).json({ error: { code: 'no_images' } });

      const parts = [{ text: 'Extract all text, tables, SQL code, and diagram labels accurately from these study images in Arabic/English. Return plain clean text only.' }];
      for (const img of images) {
        const m = String(img || '').match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
        if (m) parts.push({ inlineData: { mimeType: m[1], data: m[2] } });
      }
      if (parts.length < 2) return res.status(400).json({ error: { code: 'invalid_image_data' } });

      for (const model of getTextModels()) {
        try {
          const r = await fetchWithTimeout(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKeys[0])}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ contents: [{ parts }] })
            },
            Math.min(16000, deadline - Date.now() - 1000)
          );
          if (!r.ok) continue;
          const d = await r.json();
          const txt = d?.candidates?.[0]?.content?.parts?.find(p => p?.text)?.text || '';
          if (txt.trim()) return res.status(200).json({ text: txt.trim(), provider: `gemini:${model}` });
        } catch (e) {}
      }
      return res.status(503).json({ error: { code: 'ocr_failed' } });
    }

    // Mode 2: Structure full lecture into pages + quiz questions
    if (!rawText && !images.length) {
      return res.status(400).json({ error: { code: 'empty_input', detail: 'لا يوجد نص أو صور لتحليلها.' } });
    }
    if (!geminiKeys.length && !groqKey && !openrouterKey && !openaiKey) {
      return res.status(503).json({
        error: {
          code: 'no_key',
          detail: 'لا يوجد مفتاح AI (Gemini / Groq / OpenRouter / OpenAI) مفعّل في هذه البيئة.'
        }
      });
    }

    const schemaPrompt = `أنت خبير تعليمي مصري متميز تصمم محتوى منصة "مودكس أكاديمي".
حلّل المحتوى الدراسي التالي وحوّله إلى كائن JSON صالح تماماً (بدون أي نص خارج JSON وبدون تعليقات) بالشكل التالي:
{
  "title": "عنوان دقيق وجذاب مستخلص من المحتوى${titleHint ? ` (قريب من: ${titleHint})` : ''}",
  "subject": "اسم المادة أو التخصص",
  "summary": "ملخص حقيقي ودقيق في جملتين بناءً على المحتوى نفسه وليس وصفاً عاماً",
  "pages": [
    {
      "title": "عنوان الصفحة",
      "layout": "concept أو code أو table أو diagram أو trap",
      "paragraphs": ["فقرة شرح واضحة ومنظمة (لغة عربية طبيعية سلسة)"],
      "bullets": ["نقطة مركزة ومفيدة"],
      "codeBlock": "كود SQL أو برمجة لو الصفحة فيها كود، وإلا فارغ",
      "table": { "headers": ["عمود 1", "عمود 2"], "rows": [["قيمة 1", "قيمة 2"]] },
      "diagramNodes": ["خطوة 1", "خطوة 2", "خطوة 3", "خطوة 4"],
      "analogy": "مثال عملي بسيط من الحياة اليومية في مصر",
      "examTrap": "أشهر مطب أو نقطة لخبطة في الامتحان تخص الصفحة",
      "spokenScript": "شرح صوتي مصري عامي نظيف وواضح في حدود 60 إلى 95 كلمة من غير أي رموز markdown"
    }
  ],
  "questions": [
    {
      "difficulty": "easy أو medium أو hard",
      "q": "نص السؤال الواضح المستخرج من المحتوى الفعلي",
      "options": ["اختيار 1", "اختيار 2", "اختيار 3", "اختيار 4"],
      "correctIndex": 0,
      "explanation": "تفسير مختصر ومقنع سبب الإجابة الصحيحة"
    }
  ]
}

الشروط:
- أنشئ من 4 إلى 8 صفحات تغطي **كل** الأفكار الرئيسية الموجودة في النص الفعلي.
- ضع table = null إلا عندما توجد مقارنة فعلية.
- أنشئ 9 أسئلة (3 easy + 3 medium + 3 hard) حقيقية ومتنوعة.
- حافظ على المصطلحات الإنجليزية المهمة كما هي (مثل ERD, Primary Key, SQL, Foreign Key).
- لغة الشرح: ${lang === 'en' ? 'English clear academic prose' : 'العربية السلسة مع عامية مصرية نظيفة في spokenScript فقط'}.

المحتوى الدراسي:
${rawText}`;

    const errors = [];

    // 1. Gemini
    if (geminiKeys.length) {
      const parts = [{ text: schemaPrompt }];
      for (const img of images) {
        const m = String(img || '').match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
        if (m) parts.push({ inlineData: { mimeType: m[1], data: m[2] } });
      }
      for (const model of getTextModels()) {
        for (const key of geminiKeys) {
          const rem = deadline - Date.now();
          if (rem < 5000) break;
          try {
            const r = await fetchWithTimeout(
              `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ role: 'user', parts }],
                  generationConfig: {
                    temperature: 0.35,
                    responseMimeType: 'application/json',
                    maxOutputTokens: 4096
                  }
                })
              },
              Math.min(18000, rem - 1000)
            );
            if (!r.ok) {
              errors.push(`gemini:${model}:${r.status}`);
              if (r.status === 401 || r.status === 403 || r.status === 404) break;
              continue;
            }
            const d = await r.json();
            const txt = d?.candidates?.[0]?.content?.parts?.find(p => p?.text)?.text;
            if (!txt) { errors.push(`gemini:${model}:empty`); continue; }
            const parsed = normalizeLecture(extractJson(txt), titleHint);
            if (parsed.pages.length >= 1) {
              return res.status(200).json({ ...parsed, sourceType: 'ai', provider: `gemini:${model}` });
            }
          } catch (e) {
            errors.push(`gemini:${model}:err:${sanitizeErr(e?.message || e)}`);
          }
        }
      }
    }

    // 2. Groq fallback
    if (groqKey && deadline - Date.now() > 4500) {
      try {
        const r = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
          body: JSON.stringify({
            model: cleanSecret(process.env.GROQ_MODEL) || 'openai/gpt-oss-120b',
            temperature: 0.3,
            response_format: { type: 'json_object' },
            messages: [{ role: 'user', content: schemaPrompt.slice(0, 14000) }]
          })
        }, Math.min(14000, deadline - Date.now() - 1000));
        if (r.ok) {
          const d = await r.json();
          const txt = d?.choices?.[0]?.message?.content;
          const parsed = normalizeLecture(extractJson(txt), titleHint);
          if (parsed.pages.length >= 1) {
            return res.status(200).json({ ...parsed, sourceType: 'ai', provider: 'groq' });
          }
        } else {
          errors.push(`groq:${r.status}`);
        }
      } catch (e) {
        errors.push(`groq:err:${sanitizeErr(e?.message || e)}`);
      }
    }

    // 3. OpenRouter fallback (Nemotron 3.5 Super VL)
    if (openrouterKey && deadline - Date.now() > 4500) {
      try {
        const r = await fetchWithTimeout('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openrouterKey}`,
            'X-Title': 'Modx Academy'
          },
          body: JSON.stringify({
            model: cleanSecret(process.env.OPENROUTER_MODEL) || 'nvidia/nemotron-3.5-super-vl:free',
            temperature: 0.3,
            response_format: { type: 'json_object' },
            messages: [{ role: 'user', content: schemaPrompt.slice(0, 14000) }]
          })
        }, Math.min(15000, deadline - Date.now() - 1000));
        if (r.ok) {
          const d = await r.json();
          const txt = d?.choices?.[0]?.message?.content;
          const parsed = normalizeLecture(extractJson(txt), titleHint);
          if (parsed.pages.length >= 1) {
            return res.status(200).json({ ...parsed, sourceType: 'ai', provider: 'openrouter' });
          }
        } else {
          errors.push(`openrouter:${r.status}`);
        }
      } catch (e) {
        errors.push(`openrouter:err:${sanitizeErr(e?.message || e)}`);
      }
    }

    // 4. OpenAI fallback
    if (openaiKey && deadline - Date.now() > 4500) {
      try {
        const r = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
          body: JSON.stringify({
            model: cleanSecret(process.env.OPENAI_MODEL) || 'gpt-4o-mini',
            temperature: 0.3,
            response_format: { type: 'json_object' },
            messages: [{ role: 'user', content: schemaPrompt.slice(0, 14000) }]
          })
        }, Math.min(15000, deadline - Date.now() - 1000));
        if (r.ok) {
          const d = await r.json();
          const txt = d?.choices?.[0]?.message?.content;
          const parsed = normalizeLecture(extractJson(txt), titleHint);
          if (parsed.pages.length >= 1) {
            return res.status(200).json({ ...parsed, sourceType: 'ai', provider: 'openai' });
          }
        } else {
          errors.push(`openai:${r.status}`);
        }
      } catch (e) {
        errors.push(`openai:err:${sanitizeErr(e?.message || e)}`);
      }
    }

    return res.status(503).json({
      error: {
        code: 'lecture_ai_failed',
        detail: errors[0] || 'all_ai_providers_failed',
        errors
      }
    });
  } catch (e) {
    return res.status(500).json({ error: { code: 'server', detail: sanitizeErr(e?.message || e) } });
  }
};
