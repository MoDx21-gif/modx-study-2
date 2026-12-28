// Vercel Serverless Function: POST /api/tts
// Multi-Provider Studio Arabic Voice Engine for Modx Academy v2
// Supports: Azure AI Speech (ar-EG Neural), Gemini TTS, ElevenLabs, OpenAI TTS, Fish Audio

function cleanSecret(val) {
  return String(val || '').trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function sanitizeErr(msg) {
  return String(msg || '')
    .replace(/key=[^&\s"']+/gi, 'key=***')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '***')
    .replace(/sk-[0-9A-Za-z_-]{16,}/g, '***')
    .slice(0, 200);
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getGeminiKeys() {
  const ded = cleanSecret(process.env.GEMINI_KEY_TTS || process.env.GEMINI_KEYS_TTS)
    .split(',').map(cleanSecret).filter(Boolean);
  const multi = cleanSecret(process.env.GEMINI_API_KEYS)
    .split(',').map(cleanSecret).filter(Boolean);
  const single = cleanSecret(process.env.GEMINI_API_KEY);
  const seen = new Set();
  return [...ded, ...multi, ...(single ? [single] : [])].filter(k => {
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function fetchWithTimeout(url, options, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), Math.max(1200, timeoutMs));
  return fetch(url, { ...options, signal: ctrl.signal }).finally(() => clearTimeout(t));
}

function cleanForSpeech(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/[*#_`>•~|]+/g, ' ')
    .replace(/(^|\s)[-–—]+\s+/g, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

function smartTruncate(text, maxLen) {
  const s = String(text || '').trim();
  if (s.length <= maxLen) return s;
  const slice = s.slice(0, maxLen);
  const cut = Math.max(
    slice.lastIndexOf('.'),
    slice.lastIndexOf('؟'),
    slice.lastIndexOf('!'),
    slice.lastIndexOf('،'),
    slice.lastIndexOf(' ')
  );
  return (cut > maxLen * 0.55 ? slice.slice(0, cut) : slice).trim();
}

function parseSampleRate(mimeType) {
  const m = String(mimeType || '').match(/rate=(\d+)/i);
  const rate = m ? Number(m[1]) : 24000;
  return rate >= 8000 && rate <= 48000 ? rate : 24000;
}

function pcm16ToWav(pcmBuffer, sampleRate = 24000) {
  const evenLen = pcmBuffer.length - (pcmBuffer.length % 2);
  const data = evenLen === pcmBuffer.length ? pcmBuffer : pcmBuffer.subarray(0, evenLen);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

function getTtsModels() {
  const env = cleanSecret(process.env.GEMINI_TTS_MODELS || process.env.GEMINI_TTS_MODEL)
    .split(',').map(m => m.trim()).filter(Boolean);
  const out = [...env];
  if (!out.includes('gemini-2.5-flash-preview-tts')) out.push('gemini-2.5-flash-preview-tts');
  return out;
}

function getTextModels() {
  const env = cleanSecret(process.env.GEMINI_MODELS || process.env.GEMINI_MODEL)
    .split(',').map(m => m.trim()).filter(Boolean);
  return env.length ? env : ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
}

async function generateSpokenScript(rawText, { name, studentGender, voiceGender, age, lang }, keys, deadline) {
  const who = name ? name.trim().split(/\s+/)[0] : (studentGender === 'female' ? 'شاطرة' : 'بطل');
  const isF = voiceGender === 'female';
  const prompt = lang === 'en'
    ? `You are ${isF ? 'Dr. Jessy' : 'Dr. MoDx'}, a clear, warm professor talking to ${who}${age ? ` (age ${age})` : ''}. Rewrite the lecture text below into a crisp spoken script (110 to 160 words). Natural prose, zero markdown, zero bullets:\n\n${rawText.slice(0, 4500)}`
    : `${isF ? 'أنتِ دكتورة جيسي — أستاذة جامعية مصرية شاطرة وواضحة' : 'أنت دكتور مودكس — أستاذ جامعي مصري شاطر وواضح'}.
حوّل المحتوى التالي لشرح صوتي مصري عامي نظيف وممتع ومفهوم لـ ${who} (${studentGender === 'female' ? 'مؤنث' : 'مذكر'}) في حدود 110 إلى 160 كلمة فقط.
ممنوع أي رموز (* # - •) أو عناوين أو قوائم. جمل قصيرة ومباشرة مع مثال واحد بسيط ونقطة امتحان.

المحتوى:
${rawText.slice(0, 4500)}`;

  const groqKey = cleanSecret(process.env.GROQ_API_KEY);
  if (groqKey && deadline - Date.now() > 4500) {
    try {
      const r = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
        body: JSON.stringify({
          model: cleanSecret(process.env.GROQ_MODEL) || 'llama-3.3-70b-versatile',
          temperature: 0.65,
          messages: [{ role: 'user', content: prompt }]
        })
      }, Math.min(8000, deadline - Date.now() - 1000));
      if (r.ok) {
        const d = await r.json();
        const t = d?.choices?.[0]?.message?.content;
        if (t && t.trim().length > 40) return cleanForSpeech(t);
      }
    } catch (e) {}
  }

  if (keys.length && deadline - Date.now() > 4500) {
    for (const model of getTextModels()) {
      const rem = deadline - Date.now();
      if (rem < 4000) break;
      try {
        const r = await fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(keys[0])}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.65, maxOutputTokens: 500 }
            })
          },
          Math.min(9000, rem - 1000)
        );
        if (!r.ok) continue;
        const d = await r.json();
        const txt = d?.candidates?.[0]?.content?.parts?.find(p => p?.text)?.text;
        if (txt && txt.trim().length > 40) return cleanForSpeech(txt);
      } catch (e) {}
    }
  }
  return smartTruncate(cleanForSpeech(rawText), 900);
}

// 1. Azure AI Speech Neural (Egyptian Arabic: ar-EG-ShakirNeural / ar-EG-SalmaNeural)
async function callAzureTts(text, gender, isArabic, timeoutMs) {
  const key = cleanSecret(process.env.AZURE_SPEECH_KEY);
  const region = cleanSecret(process.env.AZURE_SPEECH_REGION);
  if (!key || !region) return { buffer: null, error: null, skipped: true };

  const voice = isArabic
    ? (gender === 'female'
        ? (cleanSecret(process.env.AZURE_VOICE_FEMALE) || 'ar-EG-SalmaNeural')
        : (cleanSecret(process.env.AZURE_VOICE_MALE) || 'ar-EG-ShakirNeural'))
    : (gender === 'female' ? 'en-US-AriaNeural' : 'en-US-AndrewNeural');

  const xmlLang = isArabic ? 'ar-EG' : 'en-US';
  const safeText = escapeXml(smartTruncate(text, 1600));
  const ssml = `<speak version="1.0" xml:lang="${xmlLang}"><voice name="${voice}"><prosody rate="0%" pitch="0%">${safeText}</prosody></voice></speak>`;

  try {
    const r = await fetchWithTimeout(
      `https://${encodeURIComponent(region)}.tts.speech.microsoft.com/cognitiveservices/v1`,
      {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': key,
          'Content-Type': 'application/ssml+xml',
          'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3',
          'User-Agent': 'ModxAcademy/2.0'
        },
        body: ssml
      },
      timeoutMs
    );
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      return { buffer: null, error: `azure:${r.status}:${sanitizeErr(body)}` };
    }
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 500) {
      return { buffer: buf, contentType: 'audio/mpeg', provider: `azure:${voice}`, error: null };
    }
    return { buffer: null, error: 'azure:empty_audio' };
  } catch (e) {
    return { buffer: null, error: `azure:err:${sanitizeErr(e?.name || e?.message || e)}` };
  }
}

// 2. Gemini TTS (with fallback voice names)
async function callGeminiTts(text, gender, isArabic, keys, deadline) {
  if (!keys.length) return { buffer: null, error: null, skipped: true };

  const primaryVoice = gender === 'female'
    ? (cleanSecret(process.env.GEMINI_VOICE_FEMALE) || 'Sulafat')
    : (cleanSecret(process.env.GEMINI_VOICE_MALE) || 'Iapetus');
  const fallbackVoice = gender === 'female' ? 'Kore' : 'Orus';
  const voices = primaryVoice === fallbackVoice ? [primaryVoice] : [primaryVoice, fallbackVoice];

  const cleanText = smartTruncate(text, 950);
  const stylePrompt = isArabic
    ? `Read only the transcript below in warm, natural, clear Cairo Egyptian Arabic (ar-EG) like a friendly university teacher. Pronounce English technical terms naturally:\n\n${cleanText}`
    : `Read only the transcript below warmly and clearly like a university professor:\n\n${cleanText}`;

  const models = getTtsModels();
  const errors = [];
  const start = Math.floor(Math.random() * keys.length);

  for (const model of models) {
    for (let i = 0; i < keys.length; i++) {
      const key = keys[(start + i) % keys.length];
      for (const voiceName of voices) {
        const rem = deadline - Date.now();
        if (rem < 3500) {
          errors.push('gemini:time_budget_exhausted');
          return { buffer: null, error: errors.join(' | ') };
        }
        try {
          const r = await fetchWithTimeout(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: stylePrompt }] }],
                generationConfig: {
                  responseModalities: ['AUDIO'],
                  speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
                }
              })
            },
            Math.min(16000, rem - 1000)
          );
          if (!r.ok) {
            const errBody = await r.text().catch(() => '');
            errors.push(`gemini:${model}:${voiceName}:${r.status}:${sanitizeErr(errBody)}`);
            // If key/quota/model failed (not voice name), don't retry second voice on same key+model
            if (r.status === 401 || r.status === 403 || r.status === 404 || r.status === 429) break;
            continue;
          }
          const d = await r.json();
          const parts = d?.candidates?.[0]?.content?.parts || [];
          const audioPart = parts.find(p => p?.inlineData?.data);
          const b64 = audioPart?.inlineData?.data;
          if (!b64) {
            const reason = d?.promptFeedback?.blockReason || d?.candidates?.[0]?.finishReason || 'empty_audio';
            errors.push(`gemini:${model}:${voiceName}:${reason}`);
            continue;
          }
          const sampleRate = parseSampleRate(audioPart?.inlineData?.mimeType);
          const wav = pcm16ToWav(Buffer.from(b64, 'base64'), sampleRate);
          return { buffer: wav, contentType: 'audio/wav', provider: `gemini:${model}:${voiceName}`, error: null };
        } catch (e) {
          errors.push(`gemini:${model}:${voiceName}:err:${sanitizeErr(e?.name || e?.message || e)}`);
          break;
        }
      }
    }
  }
  return { buffer: null, error: errors.join(' | ') || 'gemini:failed' };
}

// 3. ElevenLabs Multilingual v2
async function callElevenLabsTts(text, gender, timeoutMs) {
  const elKey = cleanSecret(process.env.ELEVENLABS_API_KEY);
  if (!elKey) return { buffer: null, error: null, skipped: true };
  const voiceId = gender === 'female'
    ? (cleanSecret(process.env.ELEVENLABS_VOICE_FEMALE) || 'EXAVITQu4vr4xnSDxMaL')
    : (cleanSecret(process.env.ELEVENLABS_VOICE_MALE) || 'TxGEqnHWrfWFTfGW9XjX');
  const modelId = cleanSecret(process.env.ELEVENLABS_MODEL) || 'eleven_multilingual_v2';

  try {
    const r = await fetchWithTimeout(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'xi-api-key': elKey },
        body: JSON.stringify({
          text: smartTruncate(text, 1400),
          model_id: modelId,
          voice_settings: { stability: 0.45, similarity_boost: 0.78 }
        })
      },
      timeoutMs
    );
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      return { buffer: null, error: `eleven:${r.status}:${sanitizeErr(body)}` };
    }
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 500) {
      return { buffer: buf, contentType: 'audio/mpeg', provider: `elevenlabs:${modelId}`, error: null };
    }
    return { buffer: null, error: 'eleven:empty_audio' };
  } catch (e) {
    return { buffer: null, error: `eleven:err:${sanitizeErr(e?.name || e?.message || e)}` };
  }
}

// 4. OpenAI Audio Speech (tts-1 or gpt-4o-mini-tts)
async function callOpenAiTts(text, gender, isArabic, timeoutMs) {
  const key = cleanSecret(process.env.OPENAI_API_KEY);
  if (!key) return { buffer: null, error: null, skipped: true };
  const model = cleanSecret(process.env.OPENAI_TTS_MODEL) || 'tts-1';
  const voice = gender === 'female'
    ? (cleanSecret(process.env.OPENAI_VOICE_FEMALE) || 'nova')
    : (cleanSecret(process.env.OPENAI_VOICE_MALE) || 'onyx');

  const payload = {
    model,
    voice,
    input: smartTruncate(text, 1400),
    response_format: 'mp3'
  };
  if (model.includes('gpt-4o-mini-tts')) {
    payload.instructions = isArabic
      ? 'Speak in clear, warm Egyptian Arabic like a helpful university professor.'
      : 'Speak warmly and clearly like a university professor.';
  }

  try {
    const r = await fetchWithTimeout('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`
      },
      body: JSON.stringify(payload)
    }, timeoutMs);
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      return { buffer: null, error: `openai:${r.status}:${sanitizeErr(body)}` };
    }
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 500) {
      return { buffer: buf, contentType: 'audio/mpeg', provider: `openai:${model}:${voice}`, error: null };
    }
    return { buffer: null, error: 'openai:empty_audio' };
  } catch (e) {
    return { buffer: null, error: `openai:err:${sanitizeErr(e?.name || e?.message || e)}` };
  }
}

// 5. Fish Audio
async function callFishTts(text, gender, timeoutMs) {
  const key = cleanSecret(process.env.FISH_API_KEY);
  if (!key) return { buffer: null, error: null, skipped: true };
  const refId = gender === 'female'
    ? cleanSecret(process.env.FISH_REFERENCE_ID_FEMALE)
    : cleanSecret(process.env.FISH_REFERENCE_ID);
  if (!refId) return { buffer: null, error: 'fish:missing_reference_id' };

  const models = cleanSecret(process.env.FISH_MODELS || 's2.1-pro-free,s3-pro-free')
    .split(',').map(m => m.trim()).filter(Boolean);
  let lastErr = '';
  for (const model of models) {
    try {
      const r = await fetchWithTimeout('https://api.fish.audio/v1/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}`, model },
        body: JSON.stringify({
          text: smartTruncate(text, 1400),
          reference_id: refId,
          format: 'mp3',
          normalize: true
        })
      }, timeoutMs);
      if (!r.ok) {
        const body = await r.text().catch(() => '');
        lastErr = `fish:${model}:${r.status}:${sanitizeErr(body)}`;
        continue;
      }
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > 500) {
        return { buffer: buf, contentType: 'audio/mpeg', provider: `fish:${model}`, error: null };
      }
      lastErr = `fish:${model}:empty_audio`;
    } catch (e) {
      lastErr = `fish:${model}:err:${sanitizeErr(e?.name || e?.message || e)}`;
    }
  }
  return { buffer: null, error: lastErr || 'fish:failed' };
}

function sendAudio(res, { buffer, contentType, provider, isLectureMode, script, errors, startedAt }) {
  const latency = Date.now() - startedAt;
  if (isLectureMode) {
    const dataUrl = `data:${contentType};base64,${buffer.toString('base64')}`;
    if (dataUrl.length > 3900000) {
      return res.status(200).json({ script, audioUrl: null, provider, latencyMs: latency, ttsErrors: [...errors, 'audio_too_large'] });
    }
    return res.status(200).json({ script, audioUrl: dataUrl, provider, latencyMs: latency });
  }
  res.setHeader('Content-Type', contentType);
  res.setHeader('X-TTS-Provider', provider);
  res.setHeader('X-TTS-Latency-Ms', String(latency));
  res.setHeader('Access-Control-Expose-Headers', 'X-TTS-Provider, X-TTS-Latency-Ms');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  return res.status(200).send(buffer);
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: { code: 'method_not_allowed' } });

  const startedAt = Date.now();
  const budgetMs = Number(process.env.TTS_BUDGET_MS) || 26000;
  const deadline = startedAt + budgetMs;
  const keys = getGeminiKeys();

  const configured = {
    azure: !!(cleanSecret(process.env.AZURE_SPEECH_KEY) && cleanSecret(process.env.AZURE_SPEECH_REGION)),
    gemini: keys.length > 0,
    elevenlabs: !!cleanSecret(process.env.ELEVENLABS_API_KEY),
    openai: !!cleanSecret(process.env.OPENAI_API_KEY),
    fish: !!(cleanSecret(process.env.FISH_API_KEY) && (cleanSecret(process.env.FISH_REFERENCE_ID) || cleanSecret(process.env.FISH_REFERENCE_ID_FEMALE)))
  };

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const rawText = String(body.text || '').trim();
    const gender = body.gender === 'female' ? 'female' : 'male';
    const studentGender = body.studentGender === 'female' ? 'female' : 'male';
    const studentName = String(body.studentName || '').trim();
    const studentAge = String(body.studentAge || '').trim();
    const lang = body.lang === 'en' ? 'en' : 'ar';
    const isLectureMode = body.mode === 'lecture';
    const isScriptOnly = body.mode === 'script_only';
    const preferred = String(body.provider || 'auto').toLowerCase().trim();

    if (!rawText) return res.status(400).json({ error: { code: 'empty_text', detail: 'النص المطلوب تحويله لصوت فارغ.' } });

    if (isScriptOnly) {
      const script = await generateSpokenScript(rawText, { name: studentName, studentGender, voiceGender: gender, age: studentAge, lang }, keys, deadline);
      return res.status(200).json({ script });
    }

    const anyConfigured = Object.values(configured).some(Boolean);
    if (!anyConfigured) {
      return res.status(503).json({
        error: {
          code: 'no_key',
          vercelEnv: process.env.VERCEL_ENV || 'local',
          detail: 'مفيش أي مفتاح TTS واصل للبيئة دي على Vercel. اتأكد من تفعيل Production و Preview ثم اعمل Redeploy.',
          configured
        }
      });
    }

    const spokenText = isLectureMode
      ? await generateSpokenScript(rawText, { name: studentName, studentGender, voiceGender: gender, age: studentAge, lang }, keys, deadline)
      : smartTruncate(cleanForSpeech(rawText), 1000);

    if (!spokenText) return res.status(400).json({ error: { code: 'empty_after_clean', detail: 'مفيش كلام واضح بعد تنظيف النص.' } });
    const isArabic = /[\u0600-\u06FF]/.test(spokenText);

    const envOrder = cleanSecret(process.env.TTS_PRIORITY || 'azure,gemini,elevenlabs,openai,fish')
      .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    const validProviders = ['azure', 'gemini', 'elevenlabs', 'openai', 'fish'];
    let order = [...new Set([...envOrder, ...validProviders])].filter(p => validProviders.includes(p));
    if (preferred !== 'auto' && validProviders.includes(preferred)) {
      order = [preferred, ...order.filter(p => p !== preferred)];
    }

    const errors = [];
    for (const p of order) {
      const rem = deadline - Date.now();
      if (rem < 3000) {
        errors.push('time_budget_exhausted');
        break;
      }
      let out = null;
      if (p === 'azure') out = await callAzureTts(spokenText, gender, isArabic, Math.min(10000, rem - 800));
      else if (p === 'gemini') out = await callGeminiTts(spokenText, gender, isArabic, keys, deadline);
      else if (p === 'elevenlabs') out = await callElevenLabsTts(spokenText, gender, Math.min(11000, rem - 800));
      else if (p === 'openai') out = await callOpenAiTts(spokenText, gender, isArabic, Math.min(11000, rem - 800));
      else if (p === 'fish') out = await callFishTts(spokenText, gender, Math.min(11000, rem - 800));

      if (out && out.buffer) {
        return sendAudio(res, {
          buffer: out.buffer,
          contentType: out.contentType,
          provider: out.provider,
          isLectureMode,
          script: spokenText,
          errors,
          startedAt
        });
      }
      if (out && out.error) errors.push(out.error);
    }

    if (isLectureMode) {
      return res.status(200).json({ script: spokenText, audioUrl: null, ttsErrors: errors, vercelEnv: process.env.VERCEL_ENV || 'local' });
    }
    return res.status(503).json({
      error: {
        code: 'tts_busy',
        vercelEnv: process.env.VERCEL_ENV || 'local',
        detail: errors[0] || 'all_providers_failed',
        errors,
        configured
      }
    });
  } catch (e) {
    return res.status(500).json({ error: { code: 'server', detail: sanitizeErr(e?.message || e) } });
  }
};
