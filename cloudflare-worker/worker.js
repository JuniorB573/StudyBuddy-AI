/**
 * StudyBuddy AI — Cloudflare Worker Backend Proxy
 *
 * Keeps your AI API key strictly secret on Cloudflare's edge while serving
 * structured, level-adapted study sets to your Vercel front-end.
 *
 * Environment Secrets / Variables to configure in Cloudflare Workers:
 *   - GEMINI_API_KEY   (recommended, Google AI Studio key)
 *   - GEMINI_MODEL     (optional, defaults to "gemini-3.5-flash-lite")
 *   - OPENAI_API_KEY   (optional fallback / alternative if using OpenAI or Groq)
 *   - OPENAI_BASE_URL  (optional, defaults to "https://api.openai.com/v1")
 *   - OPENAI_MODEL     (optional, defaults to "gpt-4o-mini")
 *   - ALLOWED_ORIGIN   (optional, defaults to "*")
 */

export default {
  async fetch(request, env) {
    const corsHeaders = buildCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);

    if (request.method === 'GET') {
      const activeProvider = env.GEMINI_API_KEY
        ? 'gemini'
        : env.OPENAI_API_KEY
          ? 'openai'
          : 'unconfigured';
      const availableModels =
        env.GEMINI_API_KEY && url.searchParams.get('models') === '1'
          ? await discoverGeminiModels(env.GEMINI_API_KEY)
          : undefined;
      return jsonResponse(
        {
          ok: true,
          service: 'studybuddy-ai-worker',
          provider: activeProvider,
          path: url.pathname,
          ...(availableModels ? { availableModels } : {})
        },
        200,
        corsHeaders
      );
    }

    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Method not allowed' }, 405, corsHeaders);
    }

    try {
      const body = await request.json();
      const rawText = String(body.rawText || '').trim();
      const courseLang = String(body.courseLang || 'Français').trim();
      const level = normalizeLevel(body.level);
      const photos = Array.isArray(body.photos) ? body.photos.slice(0, 2) : [];

      if (rawText.length < 20 && photos.length === 0) {
        return jsonResponse(
          { ok: false, error: 'Course content is too short (minimum 20 characters).' },
          400,
          corsHeaders
        );
      }

      const prompt = buildPrompt({ rawText, courseLang, level });

      let data;
      let providerUsed;
      let modelUsed;

      if (env.GEMINI_API_KEY) {
        providerUsed = 'gemini';
        const gemRes = await callGemini(env, prompt, photos);
        data = gemRes.data;
        modelUsed = gemRes.model;
      } else if (env.OPENAI_API_KEY) {
        providerUsed = 'openai';
        data = await callOpenAI(env, prompt);
        modelUsed = env.OPENAI_MODEL || 'gpt-4o-mini';
      } else {
        return jsonResponse(
          {
            ok: false,
            error: 'No API key secret configured in Cloudflare Worker (set GEMINI_API_KEY or OPENAI_API_KEY).'
          },
          500,
          corsHeaders
        );
      }

      return jsonResponse(
        {
          ok: true,
          provider: providerUsed,
          model: modelUsed,
          data
        },
        200,
        corsHeaders
      );
    } catch (err) {
      return jsonResponse(
        {
          ok: false,
          error: err && err.message ? err.message : 'Worker processing failed'
        },
        500,
        corsHeaders
      );
    }
  }
};

function buildCorsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowedConfigured = (env.ALLOWED_ORIGIN || '').trim();

  let allowOrigin = '*';
  if (allowedConfigured) {
    const allowedList = allowedConfigured.split(',').map((s) => s.trim());
    if (allowedList.includes(origin)) {
      allowOrigin = origin;
    } else if (origin.startsWith('http://127.0.0.1:') || origin.startsWith('http://localhost:')) {
      allowOrigin = origin;
    } else {
      allowOrigin = allowedList[0];
    }
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400'
  };
}

function jsonResponse(payload, status, corsHeaders) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders
    }
  });
}

function normalizeLevel(level) {
  const v = String(level || '').toLowerCase();
  if (v === 'middle' || v === 'collège' || v === 'college') return 'middle';
  if (v === 'university' || v === 'université' || v === 'universite') return 'university';
  return 'high';
}

function levelInstructions(level, courseLang) {
  const isEn = courseLang.toLowerCase().startsWith('en');
  if (level === 'middle') {
    return isEn
      ? 'Middle school (Collège): use simple, encouraging language, clear everyday examples, and step-by-step explanations.'
      : 'Niveau Collège : utilise un langage simple, accessible et encourageant, avec des exemples concrets et des explications étape par étape.';
  }
  if (level === 'university') {
    return isEn
      ? 'University level: prioritize rigorous academic definitions, underlying mechanisms, analytical precision, and common exam pitfalls.'
      : 'Niveau Université : privilégie des définitions rigoureuses, les mécanismes précis, les formules ou démonstrations clés et les pièges d’examen.';
  }
  return isEn
    ? 'High school (Lycée): focus on structured exam-ready concepts, clear definitions, formulas, and key arguments.'
    : 'Niveau Lycée : structure les notions essentielles, définitions précises, formules et méthodes attendues aux contrôles et au bac.';
}

function buildPrompt({ rawText, courseLang, level }) {
  const guidance = levelInstructions(level, courseLang);
  const clipped = rawText.slice(0, 12000);

  return `You are StudyBuddy AI, an elite academic tutor creating high-craft study materials.
Target output language: ${courseLang}
Pedagogical level: ${guidance}

STRICT QUALITY RULES:
1. Write EVERY single field ("title", "overview", "keyConcepts", "summaryPoints", "cards", "quiz" options, "explanation", and "sourceQuote") strictly in ${courseLang}. If the source material is in another language, translate the title, concepts, and quotes cleanly into ${courseLang}.
2. NEVER turn structural words or headings ("Exercice", "Chapitre", "Exemple", "Tableau", "Figure", "Question", "Réponse", "Introduction", "Université") into flashcards or quiz questions.
3. Extract ONLY authentic concepts, definitions, formulas, historical facts, or mechanisms from the lesson.
4. Keep every explanation accurate, concise, and tailored to the student's level (${level}).
5. Output ONLY valid JSON matching this exact structure:
{
  "title": "Clear, descriptive title for this lesson (max 60 chars)",
  "overview": "2-3 sentence executive synthesis tailored to the target level",
  "keyConcepts": [
    { "term": "Concept name", "definition": "Clear, level-adapted explanation" }
  ],
  "summaryPoints": [
    "4 to 6 structured, high-value takeaways"
  ],
  "cards": [
    { "term": "Concept term", "q": "Thoughtful active-recall question", "a": "Clear, complete answer" }
  ],
  "quiz": [
    {
      "q": "Substantive multiple-choice question",
      "opts": ["Option A", "Option B", "Option C", "Option D"],
      "correct": 0,
      "explanation": "Short explanation of why the correct option is right",
      "sourceQuote": "Short relevant excerpt from the lesson"
    }
  ]
}
Produce 4-6 keyConcepts, 5-6 flashcards, and 4-5 four-option quiz questions.

COURSE MATERIAL:
${clipped}`;
}

function parseJsonSafe(raw) {
  let cleaned = String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(cleaned);
  } catch (_) {
    // Strip trailing commas before } or ] as a defensive cleanup
    const fixed = cleaned.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(fixed);
  }
}

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: ['title', 'overview', 'keyConcepts', 'summaryPoints', 'cards', 'quiz'],
  properties: {
    title: { type: 'STRING' },
    overview: { type: 'STRING' },
    keyConcepts: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['term', 'definition'],
        properties: {
          term: { type: 'STRING' },
          definition: { type: 'STRING' }
        }
      }
    },
    summaryPoints: {
      type: 'ARRAY',
      items: { type: 'STRING' }
    },
    cards: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['term', 'q', 'a'],
        properties: {
          term: { type: 'STRING' },
          q: { type: 'STRING' },
          a: { type: 'STRING' }
        }
      }
    },
    quiz: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['q', 'opts', 'correct', 'explanation', 'sourceQuote'],
        properties: {
          q: { type: 'STRING' },
          opts: { type: 'ARRAY', items: { type: 'STRING' } },
          correct: { type: 'INTEGER' },
          explanation: { type: 'STRING' },
          sourceQuote: { type: 'STRING' }
        }
      }
    }
  }
};

async function discoverGeminiModels(apiKey) {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) return [];
    const json = await res.json();
    const models = (json.models || [])
      .filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent')
      )
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter(
        (name) =>
          name && !/(embedding|imagen|image|veo|tts|audio|robotics|computer-use|omni)/i.test(name)
      );

    const flashModels = models.filter((n) => /flash/i.test(n)).reverse();
    const otherModels = models.filter((n) => !/flash/i.test(n)).reverse();
    return [...flashModels, ...otherModels].slice(0, 8);
  } catch (_) {
    return [];
  }
}

async function callGemini(env, prompt, photos) {
  const preferred = env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const fastCandidates = Array.from(
    new Set([preferred, 'gemini-3.5-flash-lite', 'gemini-3.5-flash'])
  ).slice(0, 2);
  const parts = [{ text: prompt }];

  for (const dataUrl of photos) {
    const match = String(dataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (match) {
      parts.push({
        inlineData: {
          mimeType: match[1],
          data: match[2]
        }
      });
    }
  }

  const tryModels = async (modelList) => {
    let lastError = 'Gemini request failed';
    for (const model of modelList) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 24000);

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 2048,
              responseMimeType: 'application/json',
              responseSchema: GEMINI_RESPONSE_SCHEMA
            }
          })
        });

        if (res.ok) {
          const payload = await res.json();
          const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!rawText) continue;
          try {
            return { ok: true, model, data: parseJsonSafe(rawText) };
          } catch (parseErr) {
            lastError = `JSON parse error [${model}]: ${parseErr.message}`;
            continue;
          }
        }

        const errText = await res.text();
        lastError = `Gemini API error (${res.status}) [${model}]: ${errText.slice(0, 180)}`;
        if (res.status !== 404 && res.status !== 503 && res.status !== 429 && res.status !== 400) {
          throw new Error(lastError);
        }
      } catch (fetchErr) {
        if (fetchErr && fetchErr.name === 'AbortError') {
          lastError = `Timeout [${model}]`;
          continue;
        }
        throw fetchErr;
      } finally {
        clearTimeout(timer);
      }
    }
    return { ok: false, error: lastError };
  };

  const firstAttempt = await tryModels(fastCandidates);
  if (firstAttempt.ok) return firstAttempt;

  const discovered = await discoverGeminiModels(env.GEMINI_API_KEY);
  const remaining = discovered.filter((m) => !fastCandidates.includes(m)).slice(0, 1);
  if (remaining.length) {
    const secondAttempt = await tryModels(remaining);
    if (secondAttempt.ok) return secondAttempt;
    throw new Error(secondAttempt.error);
  }

  throw new Error(firstAttempt.error);
}

async function callOpenAI(env, prompt) {
  const baseUrl = (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = env.OPENAI_MODEL || 'gpt-4o-mini';

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.35,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Return strict valid JSON only.' },
        { role: 'user', content: prompt }
      ]
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 180)}`);
  }

  const payload = await res.json();
  const rawText = payload?.choices?.[0]?.message?.content;
  if (!rawText) throw new Error('Empty response from OpenAI-compatible provider');
  return parseJsonSafe(rawText);
}
