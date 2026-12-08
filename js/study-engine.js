(function (global) {
  'use strict';

  const SAMPLES = [
    {
      id: 'photosynthesis_fr',
      lang: 'fr',
      courseLang: 'Français',
      title: 'La photosynthèse',
      body: 'La photosynthèse est le processus biochimique par lequel les plantes vertes convertissent l’énergie lumineuse en énergie chimique. Elle se déroule principalement dans les chloroplastes grâce à la chlorophylle. La plante absorbe du dioxyde de carbone et de l’eau, puis synthétise du glucose et libère du dioxygène. L’équation bilan s’écrit : 6 CO₂ + 6 H₂O + lumière → C₆H₁₂O₆ + 6 O₂. Ce mécanisme soutient la vie sur Terre en produisant l’oxygène atmosphérique et en formant la base des réseaux trophiques.'
    },
    {
      id: 'revolution_fr',
      lang: 'fr',
      courseLang: 'Français',
      title: 'La Révolution française',
      body: 'La Révolution française débute en 1789 dans un contexte de crise financière et d’inégalités entre les trois ordres. La prise de la Bastille, le 14 juillet, symbolise la chute de l’absolutisme royal. La Déclaration des droits de l’homme et du citoyen proclame la souveraineté nationale, la liberté et l’égalité devant la loi. En 1792, la monarchie est abolie et la Première République est instaurée. Cette rupture transforme durablement les institutions politiques en Europe.'
    },
    {
      id: 'affine_fr',
      lang: 'fr',
      courseLang: 'Français',
      title: 'Les fonctions affines',
      body: 'Une fonction affine est définie sur ℝ par f(x) = ax + b, où a désigne le coefficient directeur et b l’ordonnée à l’origine. Sa représentation graphique est une droite qui coupe l’axe des ordonnées au point (0, b). Le signe du coefficient directeur détermine le sens de variation : la fonction est croissante si a > 0, décroissante si a < 0, et constante si a = 0. Pour déterminer l’antécédent d’un réel y, on résout l’équation ax + b = y.'
    },
    {
      id: 'photosynthesis_en',
      lang: 'en',
      courseLang: 'English',
      title: 'Photosynthesis',
      body: 'Photosynthesis is the biochemical process by which green plants convert light energy into chemical energy. It occurs inside chloroplasts using the pigment chlorophyll. Plants absorb carbon dioxide and water to synthesize glucose and release oxygen as a byproduct. The balanced equation is 6 CO₂ + 6 H₂O + light → C₆H₁₂O₆ + 6 O₂. This mechanism sustains life on Earth by supplying atmospheric oxygen and forming the foundation of food webs.'
    },
    {
      id: 'cell_en',
      lang: 'en',
      courseLang: 'English',
      title: 'Cellular Respiration',
      body: 'Cellular respiration is the metabolic pathway that oxidizes glucose to produce adenosine triphosphate (ATP), the primary energy carrier in cells. Glycolysis takes place in the cytoplasm and breaks glucose into pyruvate. Inside the mitochondria, the citric acid cycle and oxidative phosphorylation generate most ATP molecules. Oxygen serves as the final electron acceptor in aerobic respiration, producing water and carbon dioxide.'
    },
    {
      id: 'linear_en',
      lang: 'en',
      courseLang: 'English',
      title: 'Linear Functions',
      body: 'A linear function follows the equation f(x) = mx + b, where m represents the slope and b denotes the y-intercept. Its graph forms a straight line on the Cartesian plane passing through (0, b). When the slope m is positive, the function increases; when m is negative, it decreases. To calculate the x-intercept, set f(x) equal to zero and solve mx + b = 0.'
    }
  ];

  // Structural, generic & instructional words that should never become flashcards or quiz concepts
  const STOPWORDS = new Set([
    // French structural / filler
    'exercice', 'exercices', 'chapitre', 'chapitres', 'section', 'sections', 'partie', 'parties',
    'paragraphe', 'exemple', 'exemples', 'remarque', 'remarques', 'figure', 'figures', 'tableau',
    'tableaux', 'question', 'questions', 'reponse', 'reponses', 'solution', 'solutions', 'corrige',
    'corriges', 'probleme', 'problemes', 'application', 'applications', 'activite', 'activites',
    'definition', 'definitions', 'theoreme', 'theoremes', 'propriete', 'proprietes', 'demonstration',
    'preuve', 'introduction', 'conclusion', 'sommaire', 'universite', 'lycee', 'college', 'suivant',
    'suivante', 'precedent', 'precedente', 'donnee', 'donnees', 'resultat', 'resultats', 'methode',
    'methodes', 'document', 'documents', 'cours', 'lecon', 'fiche', 'resume', 'objectif', 'objectifs',
    'processus', 'plusieurs', 'permettent', 'egalement', 'principalement', 'comme', 'entre', 'dans',
    'avec', 'pour', 'cette', 'celui', 'celle', 'leurs', 'notre', 'votre', 'lorsque', 'pendant',
    'apres', 'avant', 'toujours', 'souvent', 'beaucoup', 'peuvent', 'faire', 'devient', 'affirme',
    'constitue', 'transforme', 'inspire', 'determine', 'remplace', 'resout', 'nombre', 'nombres',
    'periode', 'contexte', 'autres', 'toutes', 'chaque', 'niveau', 'etudiant', 'etudiants', 'eleve',
    'eleves', 'professeur', 'enonce', 'consigne', 'consignes', 'numero', 'schema', 'schemas',
    'calculer', 'montrer', 'deduire', 'verifier', 'determiner', 'justifier', 'expliquer', 'trouver',
    'utiliser', 'ecrire', 'comparer', 'analyser', 'etudier', 'completer', 'tracer', 'construire',
    'quelle', 'quelles', 'quels', 'quel', 'autre', 'certain', 'certaine', 'certains', 'certaines',
    'suivent', 'premier', 'premiere', 'premiers', 'deuxieme', 'livre', 'collection', 'fascicule',
    'annee', 'niveaux', 'petit', 'titre', 'publie', 'obtenir', 'avoir', 'entre', 'apres',
    // English structural / filler
    'exercise', 'exercises', 'chapter', 'chapters', 'section', 'sections', 'example', 'examples',
    'remark', 'remarks', 'figure', 'figures', 'table', 'tables', 'question', 'questions', 'answer',
    'answers', 'solution', 'solutions', 'problem', 'problems', 'activity', 'activities', 'definition',
    'definitions', 'theorem', 'theorems', 'property', 'properties', 'proof', 'introduction', 'conclusion',
    'summary', 'university', 'college', 'school', 'following', 'previous', 'given', 'result', 'results',
    'method', 'methods', 'document', 'documents', 'lesson', 'course', 'objective', 'objectives',
    'process', 'because', 'through', 'between', 'during', 'before', 'after', 'always', 'usually',
    'several', 'another', 'without', 'inside', 'outside', 'around', 'which', 'where', 'while',
    'their', 'these', 'those', 'there', 'about', 'using', 'occurs', 'follows', 'represents',
    'denotes', 'forms', 'acting', 'called', 'being', 'having', 'calculate', 'explain', 'determine',
    'justify', 'verify', 'compare', 'analyze', 'complete', 'student', 'students', 'teacher'
  ]);

  function fixLatexPdfAccents(text) {
    return String(text || '')
      .replace(/´\s*([eEaAiIoOuUyY])/g, (_, ch) => ({ e: 'é', E: 'É', a: 'á', A: 'Á', i: 'í', I: 'Í', o: 'ó', O: 'Ó', u: 'ú', U: 'Ú', y: 'ý', Y: 'Ý' }[ch] || ch))
      .replace(/`\s*([aAeEuUiIoO])/g, (_, ch) => ({ a: 'à', A: 'À', e: 'è', E: 'È', u: 'ù', U: 'Ù', i: 'ì', I: 'Ì', o: 'ò', O: 'Ò' }[ch] || ch))
      .replace(/\^\s*([aAeEiIoOuU])/g, (_, ch) => ({ a: 'â', A: 'Â', e: 'ê', E: 'Ê', i: 'î', I: 'Î', o: 'ô', O: 'Ô', u: 'û', U: 'Û' }[ch] || ch))
      .replace(/¨\s*([aAeEiIoOuUy])/g, (_, ch) => ({ a: 'ä', A: 'Ä', e: 'ë', E: 'Ë', i: 'ï', I: 'Ï', o: 'ö', O: 'Ö', u: 'ü', U: 'Ü', y: 'ÿ' }[ch] || ch))
      .replace(/¸\s*([cC])/g, (_, ch) => (ch === 'C' ? 'Ç' : 'ç'))
      .replace(/([a-zA-ZÀ-ÿ])-\s+([a-zA-ZÀ-ÿ])/g, '$1$2')
      .replace(/[♥♦♣♠]/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function normalizeForRecall(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function splitSentences(text) {
    return String(text || '')
      .replace(/\s+/g, ' ')
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 26);
  }

  function extractTitle(text, courseLang) {
    const lines = String(text || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of lines.slice(0, 4)) {
      const clean = line.replace(/^(chapitre|chapter|leçon|lesson|cours|section)\s*\d*[:.\-–—\s]*/i, '').trim();
      const norm = normalizeForRecall(clean);
      if (clean.length >= 4 && clean.length <= 64 && !/[.!?]$/.test(clean) && !STOPWORDS.has(norm)) {
        return clean;
      }
    }
    const match = String(text || '').match(/[A-ZÀ-ÖØ-Þ][\p{L}]+(?:\s+[\p{L}'’-]+){0,3}/u);
    if (match && match[0].length >= 4 && !STOPWORDS.has(normalizeForRecall(match[0]))) {
      return match[0];
    }
    return courseLang === 'Français' ? 'Synthèse de cours' : 'Study Notes';
  }

  function extractDefinitionConcepts(text, sentences, limit = 6) {
    const concepts = [];
    const seen = new Set();

    // 1. Prioritize explicit definitions ("X est ...", "X désigne ...", "X is ...")
    const defPatterns = [
      /\b((?:[\p{L}'’-]+\s+){0,1}[\p{L}'’-]{4,24})\s+(?:est un|est une|est le|est la|est l'|désigne|correspond à|représente|permet de)\b/giu,
      /\b([A-Z][\p{L}'’-]{3,24}(?:\s+[\p{L}'’-]{3,20})?)\s+(?:is a|is an|is the|refers to|denotes|means)\b/gu
    ];

    for (const s of sentences) {
      for (const re of defPatterns) {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(s)) !== null) {
          const cand = m[1].trim().replace(/^(le|la|les|un|une|des|ce|cette|ces|the|a|an)\s+/i, '').trim();
          const norm = normalizeForRecall(cand);
          if (/\b(dont|que|qui|quoi|quel|quelle|quels|plus|moins|autre|deux|trois)\b/i.test(norm)) {
            continue;
          }
          if (cand.length >= 4 && !STOPWORDS.has(norm) && !seen.has(norm)) {
            seen.add(norm);
            concepts.push({ term: cand, definition: s });
            if (concepts.length >= limit) return concepts;
          }
        }
      }
    }

    // 2. Frequency-ranked domain words (excluding stopwords)
    const freq = new Map();
    const originalForm = new Map();
    const words = String(text || '').match(/[\p{L}]{5,}/gu) || [];
    for (const w of words) {
      const norm = normalizeForRecall(w);
      if (STOPWORDS.has(norm)) continue;
      freq.set(norm, (freq.get(norm) || 0) + 1);
      if (!originalForm.has(norm)) originalForm.set(norm, w);
    }

    const ranked = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([norm]) => originalForm.get(norm));

    for (const term of ranked) {
      const norm = normalizeForRecall(term);
      if (seen.has(norm)) continue;
      const defSentence =
        sentences.find((s) => normalizeForRecall(s).includes(norm)) || sentences[0] || '';
      if (!defSentence) continue;
      seen.add(norm);
      concepts.push({ term, definition: defSentence });
      if (concepts.length >= limit) break;
    }

    return concepts;
  }

  function shuffleWithAnswer(options, correctValue) {
    const arr = options.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return {
      opts: arr,
      correct: arr.indexOf(correctValue)
    };
  }

  function levelGuidance(level, isEn) {
    if (level === 'middle') {
      return isEn
        ? 'Middle school level: use clear, accessible language, concrete examples, and step-by-step explanations.'
        : 'Niveau Collège : utilise un langage simple et clair, des exemples concrets et des explications étape par étape.';
    }
    if (level === 'university') {
      return isEn
        ? 'University level: emphasize rigorous definitions, mechanisms, precision, analytical depth, and edge cases.'
        : 'Niveau Université : privilégie des définitions rigoureuses, les mécanismes précis, l’analyse approfondie et les nuances.';
    }
    return isEn
      ? 'High school level: focus on structured definitions, key formulas/arguments, and exam readiness.'
      : 'Niveau Lycée : structure les définitions clés, les méthodes, formules ou arguments essentiels pour les contrôles et le bac.';
  }

  function buildStudySession({ rawText, courseLang, level, titleOverride, photos }) {
    const cleanText = fixLatexPdfAccents(String(rawText || '').trim());
    let sentences = splitSentences(cleanText);
    if (!sentences.length) sentences = [cleanText];

    const isEn = courseLang === 'English';
    const title = titleOverride || extractTitle(cleanText, courseLang);
    const keyConcepts = extractDefinitionConcepts(cleanText, sentences, 6);
    const summaryPoints = sentences.slice(0, 5);
    const overview = sentences.slice(0, 2).join(' ');

    const cards = (keyConcepts.length ? keyConcepts : [{ term: title, definition: sentences[0] }])
      .slice(0, 6)
      .map((item) => {
        let q;
        if (level === 'middle') {
          q = isEn
            ? `In simple terms, what does “${item.term}” mean in this lesson?`
            : `En termes simples, à quoi correspond « ${item.term} » dans ce cours ?`;
        } else if (level === 'university') {
          q = isEn
            ? `Give the precise definition or mechanism associated with “${item.term}”.`
            : `Donne la définition précise ou le mécanisme associé à « ${item.term} ».`;
        } else {
          q = isEn
            ? `What is the role and key definition of “${item.term}” to remember for the exam?`
            : `Quel est le rôle et la définition clé de « ${item.term} » à retenir ?`;
        }
        return {
          term: item.term,
          q,
          a: item.definition,
          mastered: false
        };
      });

    const quiz = [];
    const q1Correct = sentences[0];
    const q1 = shuffleWithAnswer(
      [
        q1Correct,
        isEn
          ? 'The lesson states that all described phenomena occur independently with no cause-and-effect link.'
          : 'Le cours explique que les phénomènes décrits sont totalement indépendants sans lien de cause à effet.',
        isEn
          ? 'None of the concepts introduced here have practical or scientific applications.'
          : 'Aucune des notions présentées n’a d’application scientifique ou pratique.',
        isEn
          ? 'The opening section only lists historical anecdotes unrelated to the topic.'
          : 'Le début du chapitre ne présente que des anecdotes sans rapport avec la notion étudiée.'
      ],
      q1Correct
    );
    quiz.push({
      q: isEn
        ? 'Which statement accurately summarizes the core idea of this lesson?'
        : 'Quelle affirmation résume fidèlement l’idée centrale de ce cours ?',
      opts: q1.opts,
      correct: q1.correct,
      explanation: q1Correct,
      sourceQuote: q1Correct
    });

    if (keyConcepts.length >= 1) {
      const c0 = keyConcepts[0];
      const otherTerms = keyConcepts
        .slice(1, 4)
        .map((c) => c.term)
        .filter((t) => t !== c0.term);
      const distractors = [
        otherTerms[0] || (isEn ? 'Unrelated side note' : 'Une notion hors-sujet'),
        otherTerms[1] || (isEn ? 'Random numerical constant' : 'Une constante numérique arbitraire'),
        isEn ? 'Opposite mechanism not found in this chapter' : 'Un mécanisme inverse absent du chapitre'
      ];
      const q2 = shuffleWithAnswer([c0.term, ...distractors], c0.term);
      quiz.push({
        q: isEn
          ? `Which concept corresponds to this description: “${c0.definition}”?`
          : `Quelle notion correspond à cette explication : « ${c0.definition} » ?`,
        opts: q2.opts,
        correct: q2.correct,
        explanation: c0.definition,
        sourceQuote: c0.definition
      });
    }

    if (sentences.length >= 2) {
      const s2 = sentences[Math.min(2, sentences.length - 1)];
      const q3 = shuffleWithAnswer(
        [
          s2,
          isEn
            ? 'The document concludes that the main rule never applies in real situations.'
            : 'Le document conclut que la règle principale ne s’applique jamais en pratique.',
          isEn
            ? 'Every parameter in this section must remain constant and zero.'
            : 'Tous les paramètres étudiés ici sont toujours nuls et constants.',
          isEn
            ? 'The author advises skipping this definition during revision.'
            : 'L’auteur recommande d’ignorer cette propriété lors des révisions.'
        ],
        s2
      );
      quiz.push({
        q: isEn
          ? 'Which key point from the lesson should you retain?'
          : 'Quel point important du cours faut-il retenir ?',
        opts: q3.opts,
        correct: q3.correct,
        explanation: s2,
        sourceQuote: s2
      });
    }

    return {
      id: 'set_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      title,
      rawText: cleanText,
      photos: Array.isArray(photos) ? photos : [],
      courseLang,
      level,
      generatedBy: 'local',
      createdAt: new Date().toISOString(),
      overview,
      keyConcepts,
      summaryPoints,
      cards,
      quiz,
      bestQuizScore: null,
      lastRecalledAt: null
    };
  }

  /* ---------- Real AI Generation (Gemini & OpenAI-compatible) ---------- */
  function buildAiPrompt({ rawText, courseLang, level }) {
    const isEn = courseLang === 'English';
    const guide = levelGuidance(level, isEn);
    const trimmedText = String(rawText || '').slice(0, 22000);

    return (
      `You are StudyBuddy AI, an expert tutor creating high-craft revision materials.\n` +
      `Output language: ${courseLang || 'Français'}.\n` +
      `Target student level: ${guide}\n\n` +
      `STRICT RULES:\n` +
      `1. Write EVERY field ("title", "overview", "keyConcepts", "summaryPoints", "cards", "quiz" options, "explanation", and "sourceQuote") strictly in ${courseLang || 'Français'}. If the source text is in another language, translate the title, concepts, and quotes into ${courseLang || 'Français'}.\n` +
      `2. Ignore document metadata, page numbers, headers like "Exercice 1", "Chapitre", "Tableau", "Figure", "Question", etc.\n` +
      `3. Extract ONLY genuine subject-matter concepts, formulas, dates, mechanisms, or principles from the lesson.\n` +
      `4. Tailor vocabulary, depth, and examples specifically to the target student level (${level}).\n` +
      `5. Return ONLY valid JSON matching this exact schema (no markdown fences):\n` +
      `{\n` +
      `  "title": "Concise, descriptive lesson title (max 60 chars)",\n` +
      `  "overview": "2-3 sentence clear synthesis adapted to the student level",\n` +
      `  "keyConcepts": [{"term": "Real concept name", "definition": "Clear, level-adapted explanation"}],\n` +
      `  "summaryPoints": ["4 to 6 structured, high-value bullet points"],\n` +
      `  "cards": [{"term": "Core term", "q": "Thoughtful active-recall question", "a": "Clear, accurate answer"}],\n` +
      `  "quiz": [{"q": "Substantive multiple-choice question", "opts": ["Option A", "Option B", "Option C", "Option D"], "correct": 0, "explanation": "Why the right answer is right", "sourceQuote": "Short relevant excerpt from notes"}]\n` +
      `}\n` +
      `Create 4-6 keyConcepts, 5-6 flashcards, and 4-5 four-option quiz questions.\n\n` +
      `COURSE CONTENT:\n${trimmedText}`
    );
  }

  function parseAiJson(rawOutput) {
    const cleaned = String(rawOutput || '')
      .trim()
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned);
  }

  function normalizeAiSession(aiData, { rawText, courseLang, level, titleOverride, photos, provider }) {
    const fallback = buildStudySession({ rawText, courseLang, level, titleOverride, photos });
    const title = (aiData.title && String(aiData.title).trim()) || fallback.title;
    const overview = (aiData.overview && String(aiData.overview).trim()) || fallback.overview;

    const keyConcepts = Array.isArray(aiData.keyConcepts) && aiData.keyConcepts.length
      ? aiData.keyConcepts
          .filter((c) => c && c.term && c.definition)
          .slice(0, 6)
          .map((c) => ({ term: String(c.term).trim(), definition: String(c.definition).trim() }))
      : fallback.keyConcepts;

    const summaryPoints = Array.isArray(aiData.summaryPoints) && aiData.summaryPoints.length
      ? aiData.summaryPoints.map((s) => String(s).trim()).filter(Boolean).slice(0, 7)
      : fallback.summaryPoints;

    const cards = Array.isArray(aiData.cards) && aiData.cards.length
      ? aiData.cards
          .filter((c) => c && c.q && c.a)
          .slice(0, 8)
          .map((c) => ({
            term: String(c.term || '').trim() || title,
            q: String(c.q).trim(),
            a: String(c.a).trim(),
            mastered: false
          }))
      : fallback.cards;

    const quiz = Array.isArray(aiData.quiz) && aiData.quiz.length
      ? aiData.quiz
          .filter((q) => q && q.q && Array.isArray(q.opts) && q.opts.length >= 2)
          .slice(0, 6)
          .map((q) => {
            const opts = q.opts.map((o) => String(o).trim()).slice(0, 4);
            const rawIdx = Number(q.correct);
            const correctVal = opts[rawIdx >= 0 && rawIdx < opts.length ? rawIdx : 0];
            const shuffled = shuffleWithAnswer(opts, correctVal);
            return {
              q: String(q.q).trim(),
              opts: shuffled.opts,
              correct: shuffled.correct,
              explanation: String(q.explanation || '').trim(),
              sourceQuote: String(q.sourceQuote || '').trim()
            };
          })
      : fallback.quiz;

    return {
      ...fallback,
      title,
      overview,
      keyConcepts,
      summaryPoints,
      cards,
      quiz,
      generatedBy: provider
    };
  }

  async function generateStudySession({ rawText, courseLang, level, titleOverride, photos, aiConfig }) {
    const cfg = aiConfig || (global.SB_STORAGE ? global.SB_STORAGE.getAiConfig() : {});
    const workerUrl = cfg && cfg.workerUrl ? cfg.workerUrl.trim() : '';
    const apiKey = cfg && cfg.apiKey ? cfg.apiKey.trim() : '';

    // 1. Prefer Cloudflare Worker backend (keeps API key strictly secret)
    if (workerUrl) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 65000);
      try {
        const res = await fetch(workerUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            rawText: String(rawText || '').slice(0, 14000),
            courseLang,
            level,
            photos: Array.isArray(photos) ? photos.slice(0, 2) : []
          })
        });
        const payload = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error((payload && payload.error) || `Worker HTTP ${res.status}`);
        }
        if (!payload || !payload.ok || !payload.data) {
          throw new Error((payload && payload.error) || 'Invalid worker response');
        }
        const session = normalizeAiSession(payload.data, {
          rawText,
          courseLang,
          level,
          titleOverride,
          photos,
          provider: payload.provider || 'cloudflare-worker'
        });
        return { ok: true, usedAi: true, session };
      } catch (err) {
        if (!apiKey) {
          return {
            ok: true,
            usedAi: false,
            aiError: err && err.message ? err.message : 'worker_error',
            session: buildStudySession({ rawText, courseLang, level, titleOverride, photos })
          };
        }
      } finally {
        clearTimeout(timer);
      }
    }

    if (!apiKey) {
      return {
        ok: true,
        usedAi: false,
        session: buildStudySession({ rawText, courseLang, level, titleOverride, photos })
      };
    }

    const prompt = buildAiPrompt({ rawText, courseLang, level });

    try {
      let parsed;
      if (cfg.provider === 'openai') {
        const base = (cfg.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
        const model = cfg.model || 'gpt-4o-mini';
        const res = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model,
            temperature: 0.35,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: 'You output strict valid JSON only.' },
              { role: 'user', content: prompt }
            ]
          })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const textOut = json?.choices?.[0]?.message?.content;
        parsed = parseAiJson(textOut);
      } else {
        const model = cfg.model || 'gemini-3.5-flash-lite';
        const parts = [{ text: prompt }];
        if (Array.isArray(photos) && photos.length) {
          photos.slice(0, 2).forEach((dataUrl) => {
            const m = String(dataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
            if (m) {
              parts.push({ inlineData: { mimeType: m[1], data: m[2] } });
            }
          });
        }
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              temperature: 0.35,
              responseMimeType: 'application/json'
            }
          })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const textOut = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        parsed = parseAiJson(textOut);
      }

      const session = normalizeAiSession(parsed, {
        rawText,
        courseLang,
        level,
        titleOverride,
        photos,
        provider: cfg.provider || 'gemini'
      });
      return { ok: true, usedAi: true, session };
    } catch (err) {
      return {
        ok: true,
        usedAi: false,
        aiError: err && err.message ? err.message : 'ai_error',
        session: buildStudySession({ rawText, courseLang, level, titleOverride, photos })
      };
    }
  }

  function evaluateRecall(session, userResponse) {
    const normResponse = normalizeForRecall(userResponse);
    const sentences = splitSentences(session.rawText);
    const terms = (session.cards || []).map((c) => c.term).filter(Boolean);

    const hits = [];
    const misses = [];

    for (const term of terms) {
      const normTerm = normalizeForRecall(term);
      const stem = normTerm.length > 6 ? normTerm.slice(0, 6) : normTerm;
      if (normResponse.includes(normTerm) || (stem.length >= 5 && normResponse.includes(stem))) {
        hits.push(term);
      } else {
        const quote =
          sentences.find((s) => normalizeForRecall(s).includes(normTerm)) ||
          sentences[0] ||
          session.rawText;
        misses.push({ term, quote });
      }
    }

    return {
      total: terms.length,
      hits,
      misses
    };
  }

  let pdfJsPromise = null;
  function loadPdfJs() {
    if (global.pdfjsLib) return Promise.resolve(global.pdfjsLib);
    if (pdfJsPromise) return pdfJsPromise;

    pdfJsPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.async = true;
      script.onload = () => {
        if (global.pdfjsLib) {
          global.pdfjsLib.GlobalWorkerOptions.workerSrc =
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          resolve(global.pdfjsLib);
        } else {
          reject(new Error('pdfjs unavailable'));
        }
      };
      script.onerror = () => reject(new Error('pdfjs load error'));
      document.head.appendChild(script);
    });
    return pdfJsPromise;
  }

  async function openPdfDocument(file) {
    const pdfjs = await loadPdfJs();
    const buf = await file.arrayBuffer();
    try {
      return await pdfjs.getDocument({ data: buf }).promise;
    } catch (_) {
      return await pdfjs.getDocument({ data: buf, disableWorker: true }).promise;
    }
  }

  async function inspectPdfPageCount(file) {
    const name = (file && file.name ? file.name : '').toLowerCase();
    if (!name.endsWith('.pdf') && file.type !== 'application/pdf') return null;
    try {
      const pdf = await openPdfDocument(file);
      return pdf.numPages || null;
    } catch (_) {
      return null;
    }
  }

  async function renderPdfPageToDataUrl(pdf, pageNum, scale = 1.65, quality = 0.85) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    return canvas.toDataURL('image/jpeg', quality);
  }

  function cleanExtractedBookNoise(text) {
    const rawLines = String(text || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const filtered = rawLines.filter((line) => {
      const low = line.toLowerCase();
      if (/isbn|©|tous droits réservés|dépôt légal|www\.|http|malakoff|dunod|rue paul bert/i.test(low)) {
        return false;
      }
      if (/\.{4,}\s*\d+\s*$/.test(line)) return false;
      if (/^(table des matières|sommaire|avant-propos|préface)\s*$/i.test(low)) return false;
      return true;
    });

    return filtered.join('\n').trim();
  }

  async function extractFileText(file, opts = {}) {
    const name = (file && file.name ? file.name : '').toLowerCase();
    if (name.endsWith('.txt') || name.endsWith('.md') || file.type === 'text/plain') {
      const text = await file.text();
      return { ok: true, text: text.trim(), title: file.name.replace(/\.[^.]+$/, '') };
    }

    if (name.endsWith('.pdf') || file.type === 'application/pdf') {
      try {
        const pdf = await openPdfDocument(file);
        const start = Math.max(1, Math.min(pdf.numPages, Number(opts.startPage) || 1));
        const requestedEnd = Number(opts.endPage) || Math.min(pdf.numPages, start + 3);
        const end = Math.max(start, Math.min(pdf.numPages, requestedEnd));

        // Read selectable text, automatically skipping cover/TOC pages if user started at page 1
        const textLimit = Math.min(pdf.numPages, Math.max(end, start + 34));
        const rawChunks = [];
        const cleanChunks = [];
        for (let p = start; p <= textLimit; p++) {
          const page = await pdf.getPage(p);
          const content = await page.getTextContent();
          const line = content.items.map((it) => it.str).join(' ').trim();
          if (!line) continue;
          rawChunks.push(line);
          const cleanedLine = cleanExtractedBookNoise(line.replace(/\s{2,}/g, '\n'));
          if (cleanedLine.length >= 120 && !/^(table des matières|sommaire)/i.test(cleanedLine)) {
            cleanChunks.push(cleanedLine);
          }
          const totalClean = cleanChunks.join('\n').length;
          if (p >= end && totalClean >= 2500) break;
        }

        const bestText = fixLatexPdfAccents(
          cleanChunks.join('\n').trim().length >= 200
            ? cleanChunks.join('\n')
            : rawChunks.join('\n')
        );

        if (bestText.length >= 30) {
          return {
            ok: true,
            text: bestText,
            title: file.name.replace(/\.pdf$/i, ''),
            usedOcr: false,
            totalPages: pdf.numPages
          };
        }

        const ocrEnd = Math.min(end, start + 5);
        const totalOcr = ocrEnd - start + 1;
        const ocrChunks = [];
        const previewPhotos = [];
        for (let p = start; p <= ocrEnd; p++) {
          if (opts.onOcrProgress) opts.onOcrProgress(p - start + 1, totalOcr);
          const pageImg = await renderPdfPageToDataUrl(pdf, p, 1.6, 0.85);
          if (previewPhotos.length < 1) {
            previewPhotos.push(await renderPdfPageToDataUrl(pdf, p, 0.75, 0.72));
          }
          const ocrRes = await extractImageText(pageImg, opts.uiLang || 'en');
          if (ocrRes.ok && ocrRes.text) ocrChunks.push(ocrRes.text);
        }

        const ocrCombined = ocrChunks.join('\n\n').trim();
        if (ocrCombined.length < 25) {
          return { ok: false, reason: 'empty_pdf', totalPages: pdf.numPages };
        }
        return {
          ok: true,
          text: ocrCombined,
          title: file.name.replace(/\.pdf$/i, ''),
          usedOcr: true,
          totalPages: pdf.numPages,
          photos: previewPhotos
        };
      } catch (_) {
        return { ok: false, reason: 'pdf_error' };
      }
    }

    return { ok: false, reason: 'unsupported' };
  }

  let tesseractPromise = null;
  function loadTesseract() {
    if (global.Tesseract) return Promise.resolve(global.Tesseract);
    if (tesseractPromise) return tesseractPromise;
    tesseractPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      script.async = true;
      script.onload = () => {
        if (global.Tesseract) resolve(global.Tesseract);
        else reject(new Error('tesseract unavailable'));
      };
      script.onerror = () => reject(new Error('tesseract load error'));
      document.head.appendChild(script);
    });
    return tesseractPromise;
  }

  async function extractImageText(imageDataUrl, uiLang) {
    try {
      const Tesseract = await loadTesseract();
      const ocrLang = uiLang === 'fr' ? 'fra+eng' : 'eng+fra';
      const result = await Tesseract.recognize(imageDataUrl, ocrLang);
      const text = (result && result.data && result.data.text ? result.data.text : '').trim();
      if (text.length < 15) return { ok: false, text: '' };
      return { ok: true, text };
    } catch (_) {
      return { ok: false, text: '' };
    }
  }

  global.SB_ENGINE = {
    SAMPLES,
    splitSentences,
    buildStudySession,
    generateStudySession,
    evaluateRecall,
    inspectPdfPageCount,
    extractFileText,
    extractImageText
  };
})(window);
