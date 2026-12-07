(function (global) {
  'use strict';

  const SAMPLES = [
    {
      id: 'photosynthesis_fr',
      lang: 'fr',
      courseLang: 'Français',
      title: 'La photosynthèse',
      body: 'La photosynthèse est le processus par lequel les plantes vertes convertissent l’énergie lumineuse en énergie chimique. Elle se déroule principalement dans les chloroplastes, grâce à la chlorophylle. La plante absorbe du dioxyde de carbone et de l’eau, puis produit du glucose et libère de l’oxygène. L’équation simplifiée est : 6 CO₂ + 6 H₂O + lumière → C₆H₁₂O₆ + 6 O₂. Ce mécanisme est essentiel à la vie sur Terre car il fournit de l’oxygène et constitue la base des chaînes alimentaires.'
    },
    {
      id: 'revolution_fr',
      lang: 'fr',
      courseLang: 'Français',
      title: 'La Révolution française',
      body: 'La Révolution française commence en 1789 dans un contexte de crise financière et d’inégalités entre les ordres. La prise de la Bastille, le 14 juillet, devient un symbole de la fin de l’absolutisme. La Déclaration des droits de l’homme et du citoyen affirme la liberté et l’égalité. En 1792, la monarchie est abolie et la République proclamée. Cette période transforme durablement les institutions françaises et inspire les mouvements démocratiques en Europe.'
    },
    {
      id: 'affine_fr',
      lang: 'fr',
      courseLang: 'Français',
      title: 'Les fonctions affines',
      body: 'Une fonction affine s’écrit f(x) = ax + b, où a est le coefficient directeur et b l’ordonnée à l’origine. Sa représentation graphique est une droite. Le signe de a détermine le sens de variation : si a est positif, la fonction est croissante ; s’il est négatif, elle est décroissante. Pour trouver l’image d’un nombre, on remplace x par sa valeur. Pour déterminer l’antécédent d’un nombre y, on résout l’équation ax + b = y.'
    },
    {
      id: 'photosynthesis_en',
      lang: 'en',
      courseLang: 'English',
      title: 'Photosynthesis',
      body: 'Photosynthesis is the biological process by which green plants convert light energy into chemical energy. It takes place inside chloroplasts using the pigment chlorophyll. Plants absorb carbon dioxide and water to produce glucose and release oxygen as a byproduct. The balanced equation is 6 CO₂ + 6 H₂O + light → C₆H₁₂O₆ + 6 O₂. This mechanism sustains life on Earth by supplying atmospheric oxygen and forming the foundation of food webs.'
    },
    {
      id: 'cell_en',
      lang: 'en',
      courseLang: 'English',
      title: 'Cellular Respiration',
      body: 'Cellular respiration is the metabolic pathway that breaks down glucose to generate adenosine triphosphate (ATP), the energy currency of cells. Glycolysis occurs in the cytoplasm and splits glucose into pyruvate. Inside the mitochondria, the Krebs cycle and oxidative phosphorylation produce the majority of ATP molecules. Oxygen acts as the final electron acceptor in aerobic respiration, forming water and releasing carbon dioxide.'
    },
    {
      id: 'linear_en',
      lang: 'en',
      courseLang: 'English',
      title: 'Linear Functions',
      body: 'A linear function follows the equation f(x) = mx + b, where m represents the slope and b denotes the y-intercept. Its graph always forms a straight line on the Cartesian plane. When the slope m is positive, the function increases from left to right; when m is negative, it decreases. To compute the output for a given input, substitute x directly into the formula, and to find the x-intercept set f(x) equal to zero.'
    }
  ];

  const STOPWORDS = new Set([
    'processus', 'plusieurs', 'permettent', 'egalement', 'principalement', 'comme', 'entre',
    'dans', 'avec', 'pour', 'cette', 'celui', 'celle', 'leurs', 'notre', 'votre', 'lorsque',
    'pendant', 'apres', 'avant', 'toujours', 'souvent', 'beaucoup', 'peuvent', 'faire',
    'devient', 'affirme', 'constitue', 'transforme', 'inspire', 'determine', 'remplace',
    'resout', 'nombre', 'periode', 'contexte', 'exemple', 'autres', 'toutes', 'chaque',
    'process', 'because', 'through', 'between', 'during', 'before', 'after', 'always',
    'usually', 'several', 'another', 'without', 'inside', 'outside', 'around', 'which',
    'where', 'while', 'their', 'these', 'those', 'there', 'about', 'using', 'occurs',
    'follows', 'represents', 'denotes', 'forms', 'acting', 'called', 'being', 'having'
  ]);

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
      .filter((s) => s.length > 24);
  }

  function extractTitle(text, courseLang) {
    const firstLine = String(text || '').trim().split(/\r?\n/)[0] || '';
    if (firstLine.length >= 4 && firstLine.length <= 54 && !/[.!?]$/.test(firstLine)) {
      return firstLine;
    }
    const match = String(text || '').match(/[A-ZÀ-ÖØ-Þ][\p{L}]+(?:\s+[\p{L}'’-]+){0,3}/u);
    if (match && match[0].length >= 4) return match[0];
    return courseLang === 'Français' ? 'Notes de cours' : 'Lesson Notes';
  }

  function extractKeywords(text, limit = 6) {
    const words = String(text || '').match(/[\p{L}]{6,}/gu) || [];
    const seen = new Set();
    const out = [];

    for (const w of words) {
      const norm = normalizeForRecall(w);
      if (STOPWORDS.has(norm) || seen.has(norm)) continue;
      seen.add(norm);
      out.push(w);
      if (out.length >= limit) break;
    }
    return out;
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

  function buildStudySession({ rawText, courseLang, level, titleOverride, photos }) {
    const cleanText = String(rawText || '').trim();
    let sentences = splitSentences(cleanText);
    if (!sentences.length) sentences = [cleanText];

    const isEn = courseLang === 'English';
    const title = titleOverride || extractTitle(cleanText, courseLang);
    const keywords = extractKeywords(cleanText, 6);

    const cards = (keywords.length ? keywords : [title]).slice(0, 5).map((term, i) => {
      const matchingSentence =
        sentences.find((s) => normalizeForRecall(s).includes(normalizeForRecall(term))) ||
        sentences[i % sentences.length];
      return {
        term,
        q: isEn
          ? `What is the role or definition of “${term}” in this lesson?`
          : `Quel est le rôle ou la définition de « ${term} » dans ce cours ?`,
        a: matchingSentence,
        mastered: false
      };
    });

    const summaryPoints = sentences.slice(0, 4);

    const q1Correct = sentences[0];
    const q1 = shuffleWithAnswer(
      isEn
        ? [
            q1Correct,
            'This chapter argues that the main mechanisms are unrelated to one another.',
            'None of the described processes affect the final outcome.'
          ]
        : [
            q1Correct,
            'Ce chapitre montre que les mécanismes présentés sont totalement indépendants.',
            'Aucun des phénomènes décrits n’a d’effet sur le résultat final.'
          ],
      q1Correct
    );

    const q2Term = keywords[1] || keywords[0] || title;
    const q2Correct = q2Term;
    const q2 = shuffleWithAnswer(
      isEn
        ? [
            q2Correct,
            'Quantum entanglement in deep-sea volcanoes',
            'Medieval maritime taxation systems'
          ]
        : [
            q2Correct,
            'L’intrication quantique dans les volcans sous-marins',
            'La fiscalité maritime au Moyen Âge'
          ],
      q2Correct
    );

    const q3Correct = sentences[Math.min(1, sentences.length - 1)];
    const q3 = shuffleWithAnswer(
      isEn
        ? [
            q3Correct,
            'The lesson explicitly states the opposite conclusion.',
            'This section contains only biographical anecdotes without definitions.'
          ]
        : [
            q3Correct,
            'Le cours affirme exactement la conclusion inverse.',
            'Ce passage ne contient que des anecdotes sans notion clé.'
          ],
      q3Correct
    );

    const quiz = [
      {
        q: isEn
          ? 'Which statement accurately reflects the opening idea of this lesson?'
          : 'Quelle affirmation résume fidèlement l’idée principale de ce cours ?',
        opts: q1.opts,
        correct: q1.correct,
        sourceIndex: 0
      },
      {
        q: isEn
          ? 'Which concept is explicitly covered in your notes?'
          : 'Quelle notion est explicitement abordée dans ton cours ?',
        opts: q2.opts,
        correct: q2.correct,
        sourceIndex: Math.min(1, sentences.length - 1)
      },
      {
        q: isEn
          ? 'Which takeaway should you retain for revision?'
          : 'Quel point essentiel faut-il retenir pour réviser ce chapitre ?',
        opts: q3.opts,
        correct: q3.correct,
        sourceIndex: Math.min(1, sentences.length - 1)
      }
    ];

    return {
      id: 'set_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      title,
      rawText: cleanText,
      photos: Array.isArray(photos) ? photos : [],
      courseLang,
      level,
      createdAt: new Date().toISOString(),
      summaryPoints,
      cards,
      quiz,
      bestQuizScore: null,
      lastRecalledAt: null
    };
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

  async function extractFileText(file) {
    const name = (file && file.name ? file.name : '').toLowerCase();
    if (name.endsWith('.txt') || name.endsWith('.md') || file.type === 'text/plain') {
      const text = await file.text();
      return { ok: true, text: text.trim(), title: file.name.replace(/\.[^.]+$/, '') };
    }

    if (name.endsWith('.pdf') || file.type === 'application/pdf') {
      try {
        const pdfjs = await loadPdfJs();
        const buf = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data: buf }).promise;
        const maxPages = Math.min(pdf.numPages, 25);
        const chunks = [];
        for (let p = 1; p <= maxPages; p++) {
          const page = await pdf.getPage(p);
          const content = await page.getTextContent();
          const line = content.items.map((it) => it.str).join(' ');
          if (line.trim()) chunks.push(line.trim());
        }
        const combined = chunks.join('\n').trim();
        if (combined.length < 30) {
          return { ok: false, reason: 'empty_pdf' };
        }
        return { ok: true, text: combined, title: file.name.replace(/\.pdf$/i, '') };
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
    evaluateRecall,
    extractFileText,
    extractImageText
  };
})(window);
