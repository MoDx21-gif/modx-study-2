// Vercel Serverless Function: GET /api/health
// Safely inspects configured environment variables (NEVER exposes key values)

function cleanSecret(val) {
  return String(val || '').trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function sanitizeErr(msg) {
  return String(msg || '')
    .replace(/key=[^&\s"']+/gi, 'key=***')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '***')
    .slice(0, 220);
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

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'method_not_allowed' });

  const geminiKeys = getGeminiKeys();
  const hasAzureKey = !!cleanSecret(process.env.AZURE_SPEECH_KEY);
  const azureRegion = cleanSecret(process.env.AZURE_SPEECH_REGION);
  const hasEleven = !!cleanSecret(process.env.ELEVENLABS_API_KEY);
  const hasOpenai = !!cleanSecret(process.env.OPENAI_API_KEY);
  const hasGroq = !!cleanSecret(process.env.GROQ_API_KEY);
  const hasOpenrouter = !!cleanSecret(process.env.OPENROUTER_API_KEY);
  const hasFish = !!cleanSecret(process.env.FISH_API_KEY);
  const hasFishMale = !!cleanSecret(process.env.FISH_REFERENCE_ID);
  const hasFishFemale = !!cleanSecret(process.env.FISH_REFERENCE_ID_FEMALE);
  const hasSupabase = !!(cleanSecret(process.env.SUPABASE_URL) && cleanSecret(process.env.SUPABASE_ANON_KEY));

  const priority = cleanSecret(process.env.TTS_PRIORITY || 'azure,gemini,elevenlabs,openai,fish')
    .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

  const report = {
    ok: true,
    version: '2.0.1',
    vercelEnv: process.env.VERCEL_ENV || 'local',
    nodeVersion: process.version,
    ttsPriority: priority,
    providers: {
      gemini: {
        configured: geminiKeys.length > 0,
        keyCount: geminiKeys.length,
        ttsModels: cleanSecret(process.env.GEMINI_TTS_MODELS || process.env.GEMINI_TTS_MODEL) || 'gemini-2.5-flash-preview-tts',
        textModels: cleanSecret(process.env.GEMINI_MODELS || process.env.GEMINI_MODEL) || 'gemini-helium'
      },
      groq: {
        configured: hasGroq,
        model: cleanSecret(process.env.GROQ_MODEL) || 'openai/gpt-oss-120b'
      },
      openrouter: {
        configured: hasOpenrouter,
        model: cleanSecret(process.env.OPENROUTER_MODEL) || 'nvidia/nemotron-3.5-super-vl:free'
      },
      azureSpeech: {
        configured: !!(hasAzureKey && azureRegion),
        hasKey: hasAzureKey,
        hasRegion: !!azureRegion,
        region: azureRegion || null
      },
      elevenlabs: { configured: hasEleven },
      openai: { configured: hasOpenai },
      fish: {
        configured: !!(hasFish && (hasFishMale || hasFishFemale)),
        hasKey: hasFish,
        hasMaleRef: hasFishMale,
        hasFemaleRef: hasFishFemale
      },
      supabase: { configured: hasSupabase }
    },
    anyTtsConfigured: geminiKeys.length > 0 || (hasAzureKey && !!azureRegion) || hasEleven || hasOpenai || (hasFish && (hasFishMale || hasFishFemale)),
    anyAiConfigured: geminiKeys.length > 0 || hasGroq || hasOpenrouter || hasOpenai
  };

  if (req.query && String(req.query.testGemini) === '1') {
    if (!geminiKeys.length) {
      report.geminiLiveCheck = { ok: false, status: 0, reason: 'no_key_in_this_environment' };
    } else {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      try {
        const r = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(geminiKeys[0])}`,
          { signal: ctrl.signal }
        );
        if (!r.ok) {
          const body = await r.text().catch(() => '');
          report.geminiLiveCheck = { ok: false, status: r.status, reason: sanitizeErr(body) };
        } else {
          const data = await r.json();
          const names = (data?.models || []).map(m => String(m.name || '').replace(/^models\//, ''));
          report.geminiLiveCheck = {
            ok: true,
            status: 200,
            totalModels: names.length,
            ttsModelsAvailable: names.filter(n => n.toLowerCase().includes('tts')).slice(0, 10),
            flashModelsAvailable: names.filter(n => n.includes('gemini-helium') || n.includes('gemini-2.5-flash')).slice(0, 10)
          };
        }
      } catch (e) {
        report.geminiLiveCheck = { ok: false, status: 0, reason: sanitizeErr(e?.name || e?.message || e) };
      } finally {
        clearTimeout(timer);
      }
    }
  }

  return res.status(200).json(report);
};
