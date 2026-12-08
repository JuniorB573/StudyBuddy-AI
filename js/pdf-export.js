(function (global) {
  'use strict';

  let jsPdfPromise = null;

  function loadJsPdf() {
    if (global.jspdf && global.jspdf.jsPDF) return Promise.resolve(global.jspdf.jsPDF);
    if (jsPdfPromise) return jsPdfPromise;

    jsPdfPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      script.async = true;
      script.onload = () => {
        if (global.jspdf && global.jspdf.jsPDF) resolve(global.jspdf.jsPDF);
        else reject(new Error('jspdf unavailable'));
      };
      script.onerror = () => reject(new Error('jspdf load error'));
      document.head.appendChild(script);
    });
    return jsPdfPromise;
  }

  function pdfSafeText(str) {
    return String(str == null ? '' : str)
      .replace(/[’‘]/g, "'")
      .replace(/«\s*/g, '"')
      .replace(/\s*»/g, '"')
      .replace(/[“”]/g, '"')
      .replace(/œ/g, 'oe')
      .replace(/Œ/g, 'OE')
      .replace(/[–—]/g, '-')
      .replace(/→/g, '->')
      .replace(/←/g, '<-')
      .replace(/•/g, '-')
      .replace(/₀/g, '0')
      .replace(/₁/g, '1')
      .replace(/₂/g, '2')
      .replace(/₃/g, '3')
      .replace(/₄/g, '4')
      .replace(/₅/g, '5')
      .replace(/₆/g, '6')
      .replace(/₇/g, '7')
      .replace(/₈/g, '8')
      .replace(/₉/g, '9')
      .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function slugify(title) {
    return (
      String(title || 'study-set')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'study-set'
    );
  }

  function labelsFor(lang) {
    if (lang === 'fr') {
      return {
        kicker: 'STUDYBUDDY AI  |  FICHE DE REVISION ACADEMIQUE',
        level: 'Niveau',
        language: 'Langue',
        secOverview: "1. Vue d'ensemble",
        secConcepts: '2. Notions cles et definitions',
        secTakeaways: '3. Points essentiels a retenir',
        secCards: '4. Fiches de revision (Questions / Reponses)',
        secQuiz: "5. Quiz d'entrainement",
        secAnswers: '6. Corrige et explications',
        question: 'Question',
        answer: 'Reponse',
        correctChoice: 'Bonne reponse',
        page: 'Page'
      };
    }
    return {
      kicker: 'STUDYBUDDY AI  |  ACADEMIC STUDY SHEET',
      level: 'Level',
      language: 'Language',
      secOverview: '1. Executive Overview',
      secConcepts: '2. Key Concepts and Definitions',
      secTakeaways: '3. Key Takeaways',
      secCards: '4. Active Recall Flashcards',
      secQuiz: '5. Practice Quiz',
      secAnswers: '6. Answer Key and Explanations',
      question: 'Question',
      answer: 'Answer',
      correctChoice: 'Correct answer',
      page: 'Page'
    };
  }

  async function exportSessionPdf(session, { levelName, lang }) {
    const JsPDF = await loadJsPdf();
    const doc = new JsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const L = labelsFor(lang);

    const pageW = 210;
    const pageH = 297;
    const margin = 20;
    const maxW = pageW - margin * 2;
    let y = 20;

    function ensureSpace(neededMm) {
      if (y + neededMm > pageH - 22) {
        doc.addPage();
        y = 22;
      }
    }

    function drawSectionHeading(title) {
      ensureSpace(14);
      y += 3;
      doc.setFont('times', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(32, 30, 42);
      doc.text(pdfSafeText(title), margin, y);
      y += 2.2;
      doc.setDrawColor(116, 100, 220);
      doc.setLineWidth(0.45);
      doc.line(margin, y, pageW - margin, y);
      y += 5.5;
    }

    function drawParagraph(text, { italic = false, size = 10.5, indent = 0, color = [42, 40, 48] } = {}) {
      const clean = pdfSafeText(text);
      if (!clean) return;
      doc.setFont('times', italic ? 'italic' : 'normal');
      doc.setFontSize(size);
      doc.setTextColor(...color);
      const lines = doc.splitTextToSize(clean, maxW - indent);
      const lineHeight = size * 0.44;
      for (const line of lines) {
        ensureSpace(lineHeight + 2);
        doc.text(line, margin + indent, y);
        y += lineHeight;
      }
      y += 2;
    }

    // ---------- LaTeX-style \maketitle block ----------
    doc.setFont('times', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(116, 100, 220);
    doc.text(pdfSafeText(L.kicker), pageW / 2, y, { align: 'center' });
    y += 7;

    doc.setFont('times', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(25, 23, 30);
    const titleLines = doc.splitTextToSize(pdfSafeText(session.title), maxW - 10);
    for (const tl of titleLines) {
      doc.text(tl, pageW / 2, y, { align: 'center' });
      y += 7.2;
    }

    const dateStr = new Date().toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    doc.setFont('times', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(95, 92, 105);
    doc.text(
      pdfSafeText(`${L.level}: ${levelName}   |   ${L.language}: ${session.courseLang}   |   ${dateStr}`),
      pageW / 2,
      y,
      { align: 'center' }
    );
    y += 4;

    doc.setDrawColor(50, 48, 60);
    doc.setLineWidth(0.6);
    doc.line(margin, y, pageW - margin, y);
    doc.setLineWidth(0.2);
    doc.line(margin, y + 1.2, pageW - margin, y + 1.2);
    y += 8;

    // ---------- 1. Executive Overview ----------
    if (session.overview) {
      drawSectionHeading(L.secOverview);
      drawParagraph(session.overview, { size: 11 });
    }

    // ---------- 2. Key Concepts (tcolorbox style) ----------
    if (session.keyConcepts && session.keyConcepts.length) {
      drawSectionHeading(L.secConcepts);
      for (const item of session.keyConcepts) {
        const term = pdfSafeText(item.term);
        const def = pdfSafeText(item.definition);
        doc.setFont('times', 'normal');
        doc.setFontSize(10.5);
        const defLines = doc.splitTextToSize(def, maxW - 10);
        const boxH = 8 + defLines.length * 4.7 + 3;
        ensureSpace(boxH + 3);

        doc.setFillColor(247, 245, 253);
        doc.setDrawColor(224, 217, 246);
        doc.rect(margin, y, maxW, boxH, 'FD');

        doc.setFillColor(116, 100, 220);
        doc.rect(margin, y, 1.4, boxH, 'F');

        doc.setFont('times', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(72, 54, 175);
        doc.text(term, margin + 5, y + 5.5);

        doc.setFont('times', 'normal');
        doc.setFontSize(10.5);
        doc.setTextColor(36, 35, 38);
        let ly = y + 10.5;
        for (const dl of defLines) {
          doc.text(dl, margin + 5, ly);
          ly += 4.7;
        }
        y += boxH + 3.5;
      }
    }

    // ---------- 3. Key Takeaways ----------
    const points = session.summaryPoints || [];
    if (points.length) {
      drawSectionHeading(L.secTakeaways);
      points.forEach((pt, idx) => {
        drawParagraph(`${idx + 1}. ${pt}`, { indent: 2 });
      });
    }

    // ---------- 4. Flashcards ----------
    if (session.cards && session.cards.length) {
      drawSectionHeading(L.secCards);
      session.cards.forEach((c, idx) => {
        ensureSpace(18);
        doc.setFont('times', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(40, 36, 55);
        const qLines = doc.splitTextToSize(pdfSafeText(`${L.question} ${idx + 1}: ${c.q}`), maxW - 4);
        for (const ql of qLines) {
          ensureSpace(5);
          doc.text(ql, margin + 2, y);
          y += 4.7;
        }
        drawParagraph(`${L.answer}: ${c.a}`, { italic: true, indent: 6, color: [68, 64, 78] });
        y += 1;
      });
    }

    // ---------- 5 & 6. Quiz + Answer Key ----------
    if (session.quiz && session.quiz.length) {
      const letters = ['A', 'B', 'C', 'D'];
      drawSectionHeading(L.secQuiz);
      session.quiz.forEach((q, idx) => {
        ensureSpace(22);
        doc.setFont('times', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(30, 28, 36);
        const qLines = doc.splitTextToSize(pdfSafeText(`${idx + 1}. ${q.q}`), maxW);
        for (const ql of qLines) {
          ensureSpace(5);
          doc.text(ql, margin, y);
          y += 4.7;
        }
        (q.opts || []).forEach((opt, j) => {
          drawParagraph(`${letters[j] || j + 1}) ${opt}`, { indent: 6, size: 10 });
        });
        y += 1.5;
      });

      drawSectionHeading(L.secAnswers);
      session.quiz.forEach((q, idx) => {
        const rightOpt = (q.opts && q.opts[q.correct]) || '';
        const letter = letters[q.correct] || q.correct + 1;
        drawParagraph(
          `${idx + 1}. ${L.correctChoice}: ${letter}) ${rightOpt}` +
            (q.explanation ? ` - ${q.explanation}` : ''),
          { indent: 2, size: 10 }
        );
      });
    }

    // ---------- Page Numbers & Footer ----------
    const totalPages = doc.getNumberOfPages();
    const shortTitle = pdfSafeText(session.title).slice(0, 52);
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setDrawColor(215, 212, 224);
      doc.setLineWidth(0.25);
      doc.line(margin, pageH - 14, pageW - margin, pageH - 14);
      doc.setFont('times', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(125, 122, 134);
      doc.text(`StudyBuddy AI  -  ${shortTitle}`, margin, pageH - 9.5);
      doc.text(`${L.page} ${p} / ${totalPages}`, pageW - margin, pageH - 9.5, { align: 'right' });
    }

    doc.save(`${slugify(session.title)}.pdf`);
  }

  function texEscape(str) {
    return String(str == null ? '' : str)
      .replace(/\\/g, '\\textbackslash{}')
      .replace(/([&%$#_{}])/g, '\\$1')
      .replace(/~/g, '\\textasciitilde{}')
      .replace(/\^/g, '\\textasciicircum{}')
      .replace(/→/g, '$\\rightarrow$')
      .replace(/←/g, '$\\leftarrow$')
      .replace(/≤/g, '$\\leq$')
      .replace(/≥/g, '$\\geq$');
  }

  function exportSessionLatex(session, { levelName, lang }) {
    const L = labelsFor(lang);
    const letters = ['A', 'B', 'C', 'D'];
    const lines = [
      '\\documentclass[11pt,a4paper]{article}',
      '\\usepackage[utf8]{inputenc}',
      '\\usepackage[T1]{fontenc}',
      lang === 'fr' ? '\\usepackage[french]{babel}' : '\\usepackage[english]{babel}',
      '\\usepackage[margin=2.2cm]{geometry}',
      '\\usepackage{xcolor}',
      '\\usepackage{tcolorbox}',
      '\\usepackage{enumitem}',
      '\\definecolor{sbviolet}{HTML}{7464DC}',
      '\\definecolor{sblav}{HTML}{F5F2FF}',
      '',
      `\\title{\\textbf{${texEscape(session.title)}}}`,
      `\\author{StudyBuddy AI — ${texEscape(levelName)} (${texEscape(session.courseLang)})}`,
      '\\date{\\today}',
      '',
      '\\begin{document}',
      '\\maketitle',
      ''
    ];

    if (session.overview) {
      lines.push(`\\section*{${texEscape(L.secOverview)}}`, texEscape(session.overview), '');
    }

    if (session.keyConcepts && session.keyConcepts.length) {
      lines.push(`\\section*{${texEscape(L.secConcepts)}}`);
      session.keyConcepts.forEach((c) => {
        lines.push(
          `\\begin{tcolorbox}[colback=sblav,colframe=sbviolet,title=\\textbf{${texEscape(c.term)}}]`,
          texEscape(c.definition),
          '\\end{tcolorbox}',
          ''
        );
      });
    }

    if (session.summaryPoints && session.summaryPoints.length) {
      lines.push(`\\section*{${texEscape(L.secTakeaways)}}`, '\\begin{enumerate}[leftmargin=*]');
      session.summaryPoints.forEach((pt) => lines.push(`  \\item ${texEscape(pt)}`));
      lines.push('\\end{enumerate}', '');
    }

    if (session.cards && session.cards.length) {
      lines.push(`\\section*{${texEscape(L.secCards)}}`, '\\begin{enumerate}[leftmargin=*]');
      session.cards.forEach((c) => {
        lines.push(
          `  \\item \\textbf{${texEscape(c.q)}} \\\\ \\textit{${texEscape(L.answer)}:} ${texEscape(c.a)}`
        );
      });
      lines.push('\\end{enumerate}', '');
    }

    if (session.quiz && session.quiz.length) {
      lines.push(`\\section*{${texEscape(L.secQuiz)}}`, '\\begin{enumerate}[leftmargin=*]');
      session.quiz.forEach((q) => {
        lines.push(`  \\item \\textbf{${texEscape(q.q)}}`, '  \\begin{itemize}');
        (q.opts || []).forEach((opt, j) => {
          lines.push(`    \\item[${letters[j] || j + 1})] ${texEscape(opt)}`);
        });
        lines.push('  \\end{itemize}');
      });
      lines.push('\\end{enumerate}', '');

      lines.push(`\\section*{${texEscape(L.secAnswers)}}`, '\\begin{enumerate}[leftmargin=*]');
      session.quiz.forEach((q) => {
        const rightOpt = (q.opts && q.opts[q.correct]) || '';
        const letter = letters[q.correct] || q.correct + 1;
        lines.push(
          `  \\item \\textbf{${letter}) ${texEscape(rightOpt)}}${q.explanation ? ' — ' + texEscape(q.explanation) : ''}`
        );
      });
      lines.push('\\end{enumerate}', '');
    }

    lines.push('\\end{document}');

    const blob = new Blob([lines.join('\n')], { type: 'application/x-tex;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugify(session.title)}.tex`;
    a.click();
    URL.revokeObjectURL(url);
  }

  global.SB_PDF = {
    exportSessionPdf,
    exportSessionLatex
  };
})(window);
