// Vercel Serverless Function: /api/tts (Diagnostic + Resilient Engine — Dr. MoDx / Dr. Jessy)

function cleanSecret(val) {
  return String(val || '').trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function sanitizeErr(msg) {
  return String(msg || '')
    .replace(/key=[^&\s"']+/gi, 'key=***')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '***')
    .slice(0, 180);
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
  const t = setTimeout(() => ctrl.abort(), Math.max(1000, timeoutMs));
  return fetch(url, { ...options, signal: ctrl.signal }).finally(() => clearTimeout(t));
}

function cleanForSpeech(text) {
  return String(text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/[*#_`>•~]+/g, ' ')
    .replace(/(^|\s)[-–—]+\s+/g, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

function smartTruncate(text, maxLen) {
  const s = String(text || '').trim();
  if (s.length <= maxLen) return s;
  const slice = s.slice(0, maxLen);
  const lastBreak = Math.max(
    slice.lastIndexOf('.'),
    slice.lastIndexOf('؟'),
    slice.lastIndexOf('!'),
    slice.lastIndexOf('،'),
    slice.lastIndexOf(' ')
  );
  return (lastBreak > maxLen * 0.6 ? slice.slice(0, lastBreak) : slice).trim();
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

function getTextModels() {
  const env = cleanSecret(process.env.GEMINI_MODELS || process.env.GEMINI_MODEL)
    .split(',').map(m => m.trim()).filter(Boolean);
  return env.length ? env : ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
}

function getTtsModels() {
  const env = cleanSecret(process.env.GEMINI_TTS_MODELS || process.env.GEMINI_TTS_MODEL)
    .split(',').map(m => m.trim()).filter(Boolean);
  // يمكنك إضافة موديلات أخرى من Vercel عبر GEMINI_TTS_MODELS مفصولة بفاصلة
  return env.length ? env : ['gemini-2.5-flash-preview-tts'];
}

async function callFastScriptBackup(prompt, deadline) {
  const groqKey = cleanSecret(process.env.GROQ_API_KEY);
  if (groqKey && deadline - Date.now() > 4000) {
    try {
      const r = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
        body: JSON.stringify({
          model: cleanSecret(process.env.GROQ_MODEL) || 'llama-3.3-70b-versatile',
          temperature: 0.72,
          messages: [{ role: 'user', content: prompt }]
        })
      }, Math.min(10000, deadline - Date.now() - 1000));
      if (r.ok) {
        const d = await r.json();
        const t = d?.choices?.[0]?.message?.content;
        if (t && t.trim().length > 60) return cleanForSpeech(t);
      }
    } catch (e) {}
  }

  const openaiKey = cleanSecret(process.env.OPENAI_API_KEY);
  if (openaiKey && deadline - Date.now() > 4000) {
    try {
      const r = await fetchWithTimeout('https://api.openai.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model: cleanSecret(process.env.OPENAI_MODEL) || 'gpt-4o-mini',
          temperature: 0.72,
          messages: [{ role: 'user', content: prompt }]
        })
      }, Math.min(12000, deadline - Date.now() - 1000));
      if (r.ok) {
        const d = await r.json();
        const t = d?.choices?.[0]?.message?.content;
        if (t && t.trim().length > 60) return cleanForSpeech(t);
      }
    } catch (e) {}
  }
  return null;
}

async function callFishAudioTts(text, gender, timeoutMs) {
  const fishKey = cleanSecret(process.env.FISH_API_KEY);
  if (!fishKey) return { buffer: null, error: null };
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
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${fishKey}`,
          model
        },
        body: JSON.stringify({
          text: smartTruncate(text, 1500),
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
      if (buf.length > 500) return { buffer: buf, error: null };
      lastErr = `fish:${model}:empty_audio`;
    } catch (e) {
      lastErr = `fish:${model}:err:${sanitizeErr(e?.name || e?.message || e)}`;
    }
  }
  return { buffer: null, error: lastErr || 'fish:failed' };
}

async function callElevenLabsTts(text, gender, timeoutMs) {
  const elKey = cleanSecret(process.env.ELEVENLABS_API_KEY);
  if (!elKey) return { buffer: null, error: null };
  const voiceId = gender === 'female'
    ? (cleanSecret(process.env.ELEVENLABS_VOICE_FEMALE) || 'EXAVITQu4vr4xnSDxMaL')
    : (cleanSecret(process.env.ELEVENLABS_VOICE_MALE) || 'TxGEqnHWrfWFTfGW9XjX');
  try {
    const r = await fetchWithTimeout(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'xi-api-key': elKey },
        body: JSON.stringify({
          text: smartTruncate(text, 1400),
          model_id: cleanSecret(process.env.ELEVENLABS_MODEL) || 'eleven_multilingual_v2'
        })
      },
      timeoutMs
    );
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      return { buffer: null, error: `eleven:${r.status}:${sanitizeErr(body)}` };
    }
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 500) return { buffer: buf, error: null };
    return { buffer: null, error: 'eleven:empty_audio' };
  } catch (e) {
    return { buffer: null, error: `eleven:err:${sanitizeErr(e?.name || e?.message || e)}` };
  }
}

async function generateFullEgyptianLecture(rawText, name, studentGender, voiceGender, age, lang, keys, deadline) {
  const who = name ? name.trim().split(/\s+/)[0] : (studentGender === 'female' ? 'شاطرة' : 'بطل');
  const isF = voiceGender === 'female';
  const ageHint = age ? `سن الطالب ${age} سنة — اختار أسلوب وتشبيهات تناسب سنه.` : '';

  const prompt = lang === 'en'
    ? `You are ${isF ? 'Dr. Jessy' : 'Dr. MoDx'}, a warm, clear professor talking directly to ${who}.
${age ? `Student age: ${age}.` : ''}
Turn the lecture below into a focused, engaging spoken lecture (160 to 220 words). Do NOT skip key concepts or exam traps. Plain spoken prose only (no markdown):

${rawText.slice(0, 6000)}`
    : `${isF ? 'أنتِ دكتورة جيسي — أستاذة جامعية مصرية شاطرة جداً وبتبسط أصعب المواضيع' : 'أنت دكتور مودكس — أستاذ جامعي مصري شاطر جداً وبتبسط أصعب المواضيع'}.
${ageHint}
اشرح المحاضرة اللي تحت لطالب مصري اسمه ${who} (${studentGender === 'female' ? 'بصيغة المؤنث' : 'بصيغة المذكر'}) بحيث يفهمها من أول مرة.

اكتب الشرح بسلاسة طبيعية (من 160 إلى 220 كلمة، من غير عناوين أو نجوم أو أرقام قوائم):
1. افتتاحية قصيرة جداً تقول المحاضرة دي عن إيه وليه مهمة.
2. شرح أهم المفاهيم بالترتيب مع مثال واحد بسيط من الحياة اليومية.
3. توضيح المصطلحات الإنجليزية ببساطة.
4. ختام بمطب امتحان مشهور وملخص في جملة واحدة.

قواعد: عامية مصرية نظيفة، جمل قصيرة سهلة النطق، وممنوع أي رموز (* # - •).

محتوى المحاضرة:
${rawText.slice(0, 6000)}`;

  const fastBackup = await callFastScriptBackup(prompt, deadline);
  if (fastBackup) return fastBackup;

  const models = getTextModels();
  if (keys.length) {
    const start = Math.floor(Math.random() * keys.length);
    for (const model of models) {
      for (let i = 0; i < keys.length; i++) {
        const remaining = deadline - Date.now();
        if (remaining < 4000) break;
        const key = keys[(start + i) % keys.length];
        try {
          const r = await fetchWithTimeout(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: { temperature: 0.7, maxOutputTokens: 700 }
              })
            },
            Math.min(12000, remaining - 1000)
          );
          if (!r.ok) continue;
          const d = await r.json();
          const txt = d?.candidates?.[0]?.content?.parts?.find(p => p?.text)?.text;
          if (txt && txt.trim().length > 60) return cleanForSpeech(txt);
        } catch (e) {}
      }
    }
  }
  return smartTruncate(cleanForSpeech(rawText), 1100);
}

function sendAudio(res, { buffer, contentType, provider, isLectureMode, script, errors }) {
  if (isLectureMode) {
    const dataUrl = `data:${contentType};base64,${buffer.toString('base64')}`;
    if (dataUrl.length > 3_900_000) {
      return res.status(200).json({
        script,
        audioUrl: null,
        ttsProvider: provider,
        ttsErrors: [...errors, 'audio_too_large_for_json']
      });
    }
    return res.status(200).json({ script, audioUrl: dataUrl, ttsProvider: provider });
  }
  res.setHeader('Content-Type', contentType);
  res.setHeader('X-TTS-Provider', provider);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(buffer);
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: { code: 'bad_request' } });

  // حد زمني آمن عشان Vercel ميفصلش من غير رسالة خطأ واضحة (ارفع TTS_BUDGET_MS لو زودت maxDuration)
  const budgetMs = Number(process.env.TTS_BUDGET_MS) || 25000;
  const deadline = Date.now() + budgetMs;

  const keys = getGeminiKeys();
  const hasFish = !!(cleanSecret(process.env.FISH_API_KEY));
  const hasEleven = !!(cleanSecret(process.env.ELEVENLABS_API_KEY));
  const hasGroq = !!(cleanSecret(process.env.GROQ_API_KEY));
  const hasOpenai = !!(cleanSecret(process.env.OPENAI_API_KEY));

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
    const isFast = body.fast === true;

    if (!rawText) return res.status(400).json({ error: { code: 'bad_request' } });

    if (isScriptOnly) {
      if (!keys.length && !hasGroq && !hasOpenai) {
        return res.status(503).json({
          error: { code: 'no_key', providers: { geminiKeys: 0, groq: false, openai: false } }
        });
      }
      const script = await generateFullEgyptianLecture(
        rawText, studentName, studentGender, gender, studentAge, lang, keys, deadline
      );
      return res.status(200).json({ script });
    }

    if (!keys.length && !hasFish && !hasEleven) {
      return res.status(503).json({
        error: {
          code: 'no_key',
          detail: 'missing_GEMINI_API_KEY_in_vercel_env_or_redeploy_needed',
          providers: { geminiKeys: 0, fishConfigured: false, elevenConfigured: false }
        }
      });
    }

    const spokenText = isLectureMode
      ? await generateFullEgyptianLecture(rawText, studentName, studentGender, gender, studentAge, lang, keys, deadline)
      : smartTruncate(cleanForSpeech(rawText), 1000);

    const isArabic = /[\u0600-\u06FF]/.test(spokenText);
    const voiceName = gender === 'female'
      ? (cleanSecret(process.env.GEMINI_VOICE_FEMALE) || 'Sulafat')
      : (cleanSecret(process.env.GEMINI_VOICE_MALE) || 'Iapetus');

    // برومبت قصير وواضح عشان الموديل ميتأخرش وميقرأش التعليمات بصوت عالي
    const stylePrompt = isArabic
      ? `Speak naturally in Cairo Egyptian Arabic (ar-EG) as a ${gender === 'female' ? 'warm, gentle, clear female' : 'clear, calm, confident male'} university teacher with natural pauses. Pronounce English technical terms accurately. Read only the transcript below.\n\nTranscript:\n${spokenText}`
      : `Speak warmly and clearly like a university professor with natural breathing pauses. Read only the transcript below.\n\nTranscript:\n${spokenText}`;

    const errors = [];
    const useFishFirst = process.env.FISH_PRIORITY === 'true';

    if (useFishFirst && hasFish && deadline - Date.now() > 3500) {
      const fishRes = await callFishAudioTts(spokenText, gender, Math.min(12000, deadline - Date.now() - 1000));
      if (fishRes.buffer) {
        return sendAudio(res, { buffer: fishRes.buffer, contentType: 'audio/mpeg', provider: 'fish', isLectureMode, script: spokenText, errors });
      }
      if (fishRes.error) errors.push(fishRes.error);
    }

    if (keys.length) {
      const models = getTtsModels();
      const start = Math.floor(Math.random() * keys.length);
      for (const model of models) {
        for (let i = 0; i < keys.length; i++) {
          const remaining = deadline - Date.now();
          if (remaining < 3500) {
            errors.push('time_budget_exhausted');
            break;
          }
          const key = keys[(start + i) % keys.length];
          try {
            const gRes = await fetchWithTimeout(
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
              Math.min(isFast ? 12000 : 15000, remaining - 1000)
            );
            if (!gRes.ok) {
              const errBody = await gRes.text().catch(() => '');
              errors.push(`gemini:${model}:${gRes.status}:${sanitizeErr(errBody)}`);
              continue;
            }
            const d = await gRes.json();
            const parts = d?.candidates?.[0]?.content?.parts || [];
            const audioPart = parts.find(p => p?.inlineData?.data);
            const b64 = audioPart?.inlineData?.data;
            if (!b64) {
              const blockReason = d?.promptFeedback?.blockReason || d?.candidates?.[0]?.finishReason || 'empty_audio';
              errors.push(`gemini:${model}:${blockReason}`);
              continue;
            }
            const sampleRate = parseSampleRate(audioPart?.inlineData?.mimeType);
            const wav = pcm16ToWav(Buffer.from(b64, 'base64'), sampleRate);
            return sendAudio(res, {
              buffer: wav,
              contentType: 'audio/wav',
              provider: `gemini:${model}:${voiceName}`,
              isLectureMode,
              script: spokenText,
              errors
            });
          } catch (e) {
            errors.push(`gemini:${model}:err:${sanitizeErr(e?.name || e?.message || e)}`);
          }
        }
      }
    } else {
      errors.push('gemini:no_key');
    }

    if (!useFishFirst && hasFish && deadline - Date.now() > 3500) {
      const fishBackup = await callFishAudioTts(spokenText, gender, Math.min(10000, deadline - Date.now() - 1000));
      if (fishBackup.buffer) {
        return sendAudio(res, { buffer: fishBackup.buffer, contentType: 'audio/mpeg', provider: 'fish', isLectureMode, script: spokenText, errors });
      }
      if (fishBackup.error) errors.push(fishBackup.error);
    }

    if (hasEleven && deadline - Date.now() > 3500) {
      const elRes = await callElevenLabsTts(spokenText, gender, Math.min(10000, deadline - Date.now() - 1000));
      if (elRes.buffer) {
        return sendAudio(res, { buffer: elRes.buffer, contentType: 'audio/mpeg', provider: 'elevenlabs', isLectureMode, script: spokenText, errors });
      }
      if (elRes.error) errors.push(elRes.error);
    }

    if (isLectureMode) {
      return res.status(200).json({ script: spokenText, audioUrl: null, ttsErrors: errors });
    }
    return res.status(503).json({
      error: {
        code: 'tts_busy',
        detail: errors[0] || 'all_providers_failed',
        errors,
        providers: {
          geminiKeys: keys.length,
          fishConfigured: hasFish,
          elevenConfigured: hasEleven
        }
      }
    });
  } catch (e) {
    return res.status(500).json({
      error: { code: 'server', detail: sanitizeErr(e?.message || e) }
    });
  }
};
