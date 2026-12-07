(function (global) {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const state = {
    lang: global.SB_STORAGE.getLang(),
    authMode: 'signup',
    user: null,
    workspace: null,
    activeNav: 'overview',
    inputMode: 'text',
    modalTab: 'recall',
    selectedFile: null,
    searchQuery: ''
  };

  function t() {
    return global.SB_I18N.DICT[state.lang] || global.SB_I18N.DICT.en;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str == null ? '' : str);
    return div.innerHTML;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function persistWorkspace() {
    if (!state.user || !state.workspace) return;
    global.SB_STORAGE.saveWorkspace(state.user.id, state.workspace);
  }

  function recordWeeklyProgress() {
    if (!state.workspace) return;
    const wk = global.SB_STORAGE.currentWeekKey();
    if (!state.workspace.weekly || state.workspace.weekly.weekKey !== wk) {
      state.workspace.weekly = { weekKey: wk, count: 0 };
    }
    state.workspace.weekly.count += 1;
    persistWorkspace();
    renderWeeklyGoal();
  }

  function levelLabel(code) {
    const copy = t();
    if (code === 'middle') return copy.middle;
    if (code === 'university') return copy.university;
    return copy.high;
  }

  /* ---------- Modals ---------- */
  function openModal(title, html) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = html;
    $('#modalBack').classList.add('open');
  }

  function closeModal() {
    $('#modalBack').classList.remove('open');
  }

  /* ---------- Locale Application ---------- */
  function applyLocale(lang) {
    state.lang = lang;
    global.SB_STORAGE.setLang(lang);
    document.documentElement.lang = lang;

    const copy = t();
    $('#langEN').classList.toggle('active', lang === 'en');
    $('#langFR').classList.toggle('active', lang === 'fr');
    $('#helpBtn').textContent = copy.help;

    // Auth view copy
    $('#authBadge').textContent = copy.authBadge;
    $('#authHeadline').textContent = copy.authHeadline;
    $('#authSub').textContent = copy.authSub;
    $('#authFeat1Title').textContent = copy.authFeat1Title;
    $('#authFeat1Desc').textContent = copy.authFeat1Desc;
    $('#authFeat2Title').textContent = copy.authFeat2Title;
    $('#authFeat2Desc').textContent = copy.authFeat2Desc;
    $('#authFeat3Title').textContent = copy.authFeat3Title;
    $('#authFeat3Desc').textContent = copy.authFeat3Desc;
    $('#authTrust').textContent = copy.authTrust;
    $('#tabSignup').textContent = copy.tabSignup;
    $('#tabSignin').textContent = copy.tabSignin;
    $('#labelName').textContent = copy.labelName;
    $('#authName').placeholder = copy.phName;
    $('#labelEmail').textContent = copy.labelEmail;
    $('#authEmail').placeholder = copy.phEmail;
    $('#labelPassword').textContent = copy.labelPassword;
    $('#authPassword').placeholder = copy.phPassword;
    $('#labelAuthLevel').textContent = copy.labelLevel;
    $('#labelAuthGoal').textContent = copy.labelGoal;

    const authLevelSel = $('#authLevel');
    authLevelSel.options[0].text = copy.middle;
    authLevelSel.options[1].text = copy.high;
    authLevelSel.options[2].text = copy.university;

    const authGoalSel = $('#authGoal');
    authGoalSel.options[0].text = copy.goalOpt3;
    authGoalSel.options[1].text = copy.goalOpt5;
    authGoalSel.options[2].text = copy.goalOpt7;

    $('#authSubmit').textContent = state.authMode === 'signup' ? copy.btnSignup : copy.btnSignin;
    $('#orDivider').textContent = copy.orDivider;
    $('#demoBtn').textContent = copy.btnDemo;
    $('#authLocalNote').textContent = copy.authLocalNote;
    const pwInput = $('#authPassword');
    $('#pwToggle').textContent = pwInput.type === 'password' ? copy.showPw : copy.hidePw;

    // Topbar menu copy
    $('#menuProfileBtn').textContent = '⚙ ' + copy.menuProfile;
    $('#menuExportBtn').textContent = '↓ ' + copy.menuExport;
    $('#menuSignoutBtn').textContent = '↪ ' + copy.menuSignout;

    // Workspace copy
    $('#sideTitle').textContent = copy.space;
    $('#navOverviewLabel').textContent = copy.overview;
    $('#navCardsLabel').textContent = copy.cards;
    $('#navQuizzesLabel').textContent = copy.quizzes;
    $('#navHistoryLabel').textContent = copy.history;
    $('#mobOverview').textContent = copy.overview;
    $('#mobCards').textContent = copy.cards;
    $('#mobQuizzes').textContent = copy.quizzes;
    $('#mobHistory').textContent = copy.history;

    $('#goalTitle').textContent = copy.goal;
    $('#todayEyebrow').textContent = global.SB_I18N.formatToday(lang);
    $('#welcomeSub').textContent = copy.welcome;
    $('#dateBadge').textContent = copy.dateBadge;
    $('#heroTitle').textContent = copy.hero;
    $('#heroSub').textContent = copy.heroText;
    $('#textTab').textContent = copy.paste;
    $('#pdfTab').textContent = copy.upload;
    $('#quickTryLabel').textContent = copy.quickTry;
    $('#courseText').placeholder = copy.placeholder;
    $('#fileTitle').textContent = state.selectedFile ? state.selectedFile.name : copy.drop;
    $('#pdfHint').textContent = copy.pdfHint;
    $('#chooseFile').textContent = copy.browse;
    $('#clearFile').textContent = copy.clearFile;
    $('#courseLangLabel').textContent = copy.courseLang;
    $('#courseLevelLabel').textContent = copy.level;

    const levSel = $('#level');
    levSel.options[0].text = copy.middle;
    levSel.options[1].text = copy.high;
    levSel.options[2].text = copy.university;

    $('#language').value = lang === 'fr' ? 'Français' : 'English';
    $('#generate').textContent = copy.create;

    $('#methodTitle').textContent = copy.recallTitle;
    $('#methodText').textContent = copy.recallText;
    $('#methodCta').textContent = copy.recallCta;

    $('#statSummaryLabel').textContent = copy.summaries;
    $('#statCardsLabel').textContent = copy.flashcards;
    $('#statQuizzesLabel').textContent = copy.quizzesDone;
    $('#viewAll').textContent = copy.all;
    $('#searchInput').placeholder = copy.searchPh;
    $('#reviewsHeading').textContent = copy.reviewsTitle;
    $('#footerNote').textContent = copy.privacy;

    renderSamplePills();
    if (state.user) {
      renderUserHeader();
      renderWorkspace();
    }
  }

  /* ---------- Auth UI ---------- */
  function setAuthMode(mode) {
    state.authMode = mode;
    const isSignup = mode === 'signup';
    $('#tabSignup').classList.toggle('active', isSignup);
    $('#tabSignin').classList.toggle('active', !isSignup);
    $('#signupOnlyFields').classList.toggle('hidden', !isSignup);
    $('#signupExtras').classList.toggle('hidden', !isSignup);
    $('#authError').classList.add('hidden');
    $('#authSubmit').textContent = isSignup ? t().btnSignup : t().btnSignin;
  }

  function showAuthError(msg) {
    const box = $('#authError');
    box.textContent = msg;
    box.classList.remove('hidden');
  }

  function enterApp(user) {
    state.user = user;
    state.workspace = global.SB_STORAGE.getWorkspace(user.id);
    $('#level').value = user.level || 'high';
    $('#authScreen').classList.add('hidden');
    $('#workspaceView').classList.remove('hidden');
    $('#userMenuWrap').classList.remove('hidden');
    renderUserHeader();
    setActiveNav('overview');
    renderWorkspace();
  }

  function renderUserHeader() {
    if (!state.user) return;
    const first = global.SB_AUTH.getFirstName(state.user);
    const initials = global.SB_AUTH.getInitials(state.user);
    $('#headerAvatar').textContent = initials;
    $('#headerUserName').textContent = first;
    $('#dropdownFullName').textContent = state.user.name;
    $('#dropdownEmail').textContent = state.user.email;
    $('#greetingTitle').innerHTML =
      escapeHtml(global.SB_I18N.greetingForHour(state.lang)) +
      ', ' +
      escapeHtml(first) +
      ' <span>👋</span>';
  }

  function showAuthScreen() {
    state.user = null;
    state.workspace = null;
    $('#workspaceView').classList.add('hidden');
    $('#userMenuWrap').classList.add('hidden');
    $('#userDropdown').classList.add('hidden');
    $('#authScreen').classList.remove('hidden');
    const users = global.SB_STORAGE.getUsers().filter((u) => !u.isDemo);
    setAuthMode(users.length ? 'signin' : 'signup');
  }

  /* ---------- Hero Sample Chips & Input Mode ---------- */
  function renderSamplePills() {
    const container = $('#samplePills');
    if (!container) return;
    const list = global.SB_ENGINE.SAMPLES.filter((s) => s.lang === state.lang);
    container.innerHTML = '';
    list.forEach((sample) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sample-chip';
      btn.textContent = sample.title;
      btn.onclick = () => {
        setInputMode('text');
        $('#courseText').value = sample.body;
        $('#language').value = sample.courseLang;
        updateCharCounter();
        $('#courseText').focus();
      };
      container.appendChild(btn);
    });
  }

  function setInputMode(mode) {
    state.inputMode = mode;
    $('#textTab').classList.toggle('sel', mode === 'text');
    $('#pdfTab').classList.toggle('sel', mode === 'file');
    $('#textPane').classList.toggle('hidden', mode !== 'text');
    $('#pdfPane').classList.toggle('hidden', mode !== 'file');
  }

  function updateCharCounter() {
    const len = $('#courseText').value.trim().length;
    $('#charCounter').textContent = len + ' ' + (state.lang === 'fr' ? 'caractères' : 'chars');
  }

  /* ---------- Navigation & Rendering ---------- */
  function setActiveNav(nav) {
    state.activeNav = nav;
    $$('[data-nav]').forEach((b) => b.classList.toggle('active', b.dataset.nav === nav));
    $$('[data-mnav]').forEach((b) => b.classList.toggle('active', b.dataset.mnav === nav));
    renderWorkspace();
  }

  function renderWeeklyGoal() {
    if (!state.user || !state.workspace) return;
    const copy = t();
    const target = Number(state.user.weeklyGoal) || 5;
    const count = (state.workspace.weekly && state.workspace.weekly.count) || 0;
    const pct = Math.min(100, Math.round((count / target) * 100));
    $('#goalProgressBar').style.width = pct + '%';
    $('#goalDesc').textContent = count >= target ? copy.goalReached : copy.goalText;
    $('#goalMeta').textContent = `${count} ${copy.goalSessions} ${target} ${copy.goalWeek}`;
  }

  function renderStats() {
    const sessions = state.workspace.sessions || [];
    const totalCards = sessions.reduce((acc, s) => acc + (s.cards ? s.cards.length : 0), 0);
    const completedQuizzes = sessions.filter((s) => s.bestQuizScore !== null && s.bestQuizScore !== undefined).length;
    $('#statSummary').textContent = String(sessions.length);
    $('#statCards').textContent = String(totalCards);
    $('#statQuizzes').textContent = String(completedQuizzes);
    $('#navCountAll').textContent = String(sessions.length);
    $('#navCountCards').textContent = String(totalCards);
    $('#navCountQuizzes').textContent = String(completedQuizzes);
  }

  function renderReviewsQueue() {
    const box = $('#reviewsBox');
    const listEl = $('#reviewList');
    const reviews = state.workspace.reviews || [];
    const showInView = state.activeNav === 'overview' || state.activeNav === 'history';
    if (!reviews.length || !showInView) {
      box.classList.add('hidden');
      return;
    }

    box.classList.remove('hidden');
    const copy = t();
    listEl.innerHTML = '';

    reviews.slice().reverse().forEach((rev) => {
      const row = document.createElement('div');
      row.className = 'review-item';

      const info = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = rev.title;
      const meta = document.createElement('span');
      const gapsPreview = (rev.gaps || []).slice(0, 3).join(', ');
      meta.textContent = `${copy.dueLabel} ${rev.due}` + (gapsPreview ? ` · ${gapsPreview}` : '');
      info.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'review-actions';

      const matchingSession = state.workspace.sessions.find((s) => s.id === rev.sessionId);
      if (matchingSession) {
        const goBtn = document.createElement('button');
        goBtn.className = 'upload-action';
        goBtn.textContent = copy.reviewNow;
        goBtn.onclick = () => openSession(matchingSession, 'recall');
        actions.appendChild(goBtn);
      }

      const doneBtn = document.createElement('button');
      doneBtn.className = 'upload-action';
      doneBtn.textContent = copy.markDone;
      doneBtn.onclick = () => {
        state.workspace.reviews = state.workspace.reviews.filter((r) => r.id !== rev.id);
        persistWorkspace();
        renderReviewsQueue();
      };
      actions.appendChild(doneBtn);

      row.append(info, actions);
      listEl.appendChild(row);
    });
  }

  function renderSessionCards() {
    const copy = t();
    const grid = $('#results');
    const allSessions = state.workspace.sessions || [];
    const q = state.searchQuery.trim().toLowerCase();

    let filtered = allSessions.slice().reverse();
    if (q && state.activeNav === 'history') {
      filtered = filtered.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          (s.rawText || '').toLowerCase().includes(q)
      );
    }
    if (state.activeNav === 'overview') {
      filtered = filtered.slice(0, 6);
    }

    grid.innerHTML = '';
    if (!allSessions.length) {
      grid.innerHTML =
        `<div class="empty-state">${escapeHtml(copy.empty)}<br>` +
        `<span style="display:inline-block;margin-top:6px">${escapeHtml(copy.emptyHint)}</span></div>`;
      return;
    }

    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state">${escapeHtml(copy.noMatches)}</div>`;
      return;
    }

    const icons = ['▤', '▣', '☷'];
    filtered.forEach((s, idx) => {
      const card = document.createElement('article');
      card.className = 'result-card';
      card.tabIndex = 0;

      const masteredCount = (s.cards || []).filter((c) => c.mastered).length;
      const badgeText =
        state.activeNav === 'quizzes' && s.bestQuizScore !== null
          ? `${s.bestQuizScore}/${s.quiz.length}`
          : state.activeNav === 'cards'
            ? `${masteredCount}/${s.cards.length}`
            : s.lastRecalledAt
              ? copy.reviewed
              : copy.ready;

      const badgeClass =
        state.activeNav === 'quizzes' && s.bestQuizScore === null ? 'badge badge-warn' : 'badge';

      card.innerHTML =
        `<div class="card-top">` +
        `<div class="card-emoji">${icons[idx % icons.length]}</div>` +
        `<div class="card-top-right">` +
        `<span class="${badgeClass}">${escapeHtml(badgeText)}</span>` +
        `<button class="card-del" type="button" aria-label="Delete">×</button>` +
        `</div>` +
        `</div>` +
        `<h3>${escapeHtml(s.title)}</h3>` +
        `<p>${escapeHtml(levelLabel(s.level))} · ${escapeHtml(s.courseLang)}</p>` +
        `<div class="meta">${escapeHtml(copy.summary)} · ${s.cards.length} ${escapeHtml(copy.flashcard.toLowerCase())} · ${s.quiz.length} questions</div>`;

      const delBtn = card.querySelector('.card-del');
      delBtn.onclick = (e) => {
        e.stopPropagation();
        if (!global.confirm(copy.confirmDelete)) return;
        state.workspace.sessions = state.workspace.sessions.filter((item) => item.id !== s.id);
        state.workspace.reviews = state.workspace.reviews.filter((r) => r.sessionId !== s.id);
        persistWorkspace();
        renderWorkspace();
      };

      const preferredTab =
        state.activeNav === 'cards' ? 'cards' : state.activeNav === 'quizzes' ? 'quiz' : 'recall';
      card.onclick = () => openSession(s, preferredTab);
      card.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openSession(s, preferredTab);
        }
      };

      grid.appendChild(card);
    });
  }

  function renderWorkspace() {
    if (!state.user || !state.workspace) return;
    const copy = t();
    const isOverview = state.activeNav === 'overview';
    $('#heroSection').classList.toggle('hidden', !isOverview);
    $('#methodBanner').classList.toggle('hidden', !isOverview);
    $('#statsRow').classList.toggle('hidden', !isOverview);
    $('#historyToolbar').classList.toggle('hidden', state.activeNav !== 'history');
    $('#viewAll').classList.toggle('hidden', !isOverview || (state.workspace.sessions || []).length <= 6);

    const headingMap = {
      overview: copy.resume,
      cards: copy.cards,
      quizzes: copy.quizzes,
      history: copy.history
    };
    $('#sectionHeading').textContent = headingMap[state.activeNav] || copy.resume;

    renderWeeklyGoal();
    renderStats();
    renderSessionCards();
    renderReviewsQueue();
  }

  /* ---------- Study Session Modal ---------- */
  function openSession(session, initialTab = 'recall') {
    const copy = t();
    state.modalTab = initialTab;

    openModal(
      session.title,
      `<div class="source-tabs">
        <button type="button" data-kind="recall">${escapeHtml(copy.recallTab)}</button>
        <button type="button" data-kind="summary">${escapeHtml(copy.summary)}</button>
        <button type="button" data-kind="cards">${escapeHtml(copy.flashcard)} (${session.cards.length})</button>
        <button type="button" data-kind="quiz">${escapeHtml(copy.quiz)}</button>
      </div>
      <div id="contentBody"></div>`
    );

    const body = $('#contentBody');

    function renderRecallTab() {
      body.innerHTML =
        `<p>${escapeHtml(copy.recallPrompt)}</p>` +
        `<textarea class="recall-area" id="recallInput" placeholder="${escapeHtml(copy.recallPh)}"></textarea>` +
        `<button class="primary" id="checkRecall" style="margin-top:10px">${escapeHtml(copy.checkRecall)}</button>` +
        `<div id="recallOutput"></div>`;

      $('#checkRecall').onclick = () => {
        const res = global.SB_ENGINE.evaluateRecall(session, $('#recallInput').value);
        if (!session.lastRecalledAt) {
          recordWeeklyProgress();
        }
        session.lastRecalledAt = new Date().toISOString();
        persistWorkspace();
        renderWorkspace();

        const box = $('#recallOutput');
        box.className = 'recall-result';
        box.innerHTML = '';

        const score = document.createElement('strong');
        score.textContent = `${copy.recalled} ${res.hits.length} ${copy.of} ${res.total} ${copy.concepts}.`;
        box.appendChild(score);

        const gapsHead = document.createElement('h3');
        gapsHead.textContent = copy.gaps;
        box.appendChild(gapsHead);

        if (!res.misses.length) {
          const p = document.createElement('p');
          p.textContent =
            state.lang === 'en'
              ? 'Great recall! Try the quiz to lock in your understanding.'
              : 'Excellent rappel ! Lance le quiz pour valider ta compréhension.';
          box.appendChild(p);
        } else {
          res.misses.slice(0, 4).forEach(({ term, quote }) => {
            const p = document.createElement('p');
            p.textContent = '• ' + term;
            box.appendChild(p);
            const qBox = document.createElement('div');
            qBox.className = 'source-quote';
            qBox.textContent = `${copy.source}: “${quote}”`;
            box.appendChild(qBox);
          });
        }

        const schedBtn = document.createElement('button');
        schedBtn.type = 'button';
        schedBtn.className = 'upload-action';
        schedBtn.style.marginTop = '12px';
        schedBtn.textContent = copy.tomorrow;
        schedBtn.onclick = () => {
          const due = new Date();
          due.setDate(due.getDate() + 1);
          const dueDate = due.toISOString().slice(0, 10);
          state.workspace.reviews.push({
            id: 'rev_' + Date.now().toString(36),
            sessionId: session.id,
            title: session.title,
            due: dueDate,
            gaps: res.misses.map((m) => m.term)
          });
          persistWorkspace();
          renderReviewsQueue();
          schedBtn.textContent = copy.saved;
          schedBtn.disabled = true;
        };
        box.appendChild(schedBtn);
      };
    }

    function renderSummaryTab() {
      const points = session.summaryPoints && session.summaryPoints.length
        ? session.summaryPoints
        : global.SB_ENGINE.splitSentences(session.rawText).slice(0, 4);
      body.innerHTML =
        `<h3>${escapeHtml(copy.remember)}</h3><ul>` +
        points.map((x) => `<li>${escapeHtml(x)}</li>`).join('') +
        `</ul>`;
    }

    function renderCardsTab() {
      let cardIndex = 0;
      let revealed = false;

      function paintDeck() {
        const cards = session.cards || [];
        if (!cards.length) {
          body.innerHTML = '';
          return;
        }
        const card = cards[cardIndex];
        const masteredCount = cards.filter((c) => c.mastered).length;
        body.innerHTML =
          `<div class="flashcard-deck">` +
          `<div class="deck-bar"><span>${cardIndex + 1} / ${cards.length}</span><span>${masteredCount} / ${cards.length} ${escapeHtml(copy.gotIt.replace('✓ ', ''))}</span></div>` +
          `<div class="flashcard-stage">` +
          `<div>` +
          `<div class="flashcard-label">${escapeHtml(copy.question)} ${cardIndex + 1}</div>` +
          `<div class="flashcard-text">${escapeHtml(card.q)}</div>` +
          `</div>` +
          (revealed
            ? `<div class="flashcard-answer">${escapeHtml(card.a)}</div>`
            : `<button type="button" class="upload-action" id="revealCardBtn" style="align-self:flex-start">${escapeHtml(copy.answer)}</button>`) +
          `</div>` +
          `<div class="deck-controls">` +
          `<div style="display:flex;gap:8px">` +
          `<button type="button" class="upload-action" id="prevCardBtn" ${cardIndex === 0 ? 'disabled' : ''}>${escapeHtml(copy.prevCard)}</button>` +
          `<button type="button" class="upload-action" id="nextCardBtn" ${cardIndex === cards.length - 1 ? 'disabled' : ''}>${escapeHtml(copy.nextCard)}</button>` +
          `</div>` +
          `<div style="display:flex;gap:8px">` +
          `<button type="button" class="upload-action" id="needReviewBtn">${escapeHtml(copy.reviewAgain)}</button>` +
          `<button type="button" class="primary" id="masteredBtn" style="padding:8px 13px;font-size:12px">${escapeHtml(copy.gotIt)}</button>` +
          `</div>` +
          `</div>` +
          `</div>`;

        const revBtn = $('#revealCardBtn');
        if (revBtn) {
          revBtn.onclick = () => {
            revealed = true;
            paintDeck();
          };
        }
        $('#prevCardBtn').onclick = () => {
          if (cardIndex > 0) {
            cardIndex -= 1;
            revealed = false;
            paintDeck();
          }
        };
        $('#nextCardBtn').onclick = () => {
          if (cardIndex < cards.length - 1) {
            cardIndex += 1;
            revealed = false;
            paintDeck();
          }
        };
        $('#needReviewBtn').onclick = () => {
          card.mastered = false;
          persistWorkspace();
          renderWorkspace();
          if (cardIndex < cards.length - 1) cardIndex += 1;
          revealed = false;
          paintDeck();
        };
        $('#masteredBtn').onclick = () => {
          card.mastered = true;
          persistWorkspace();
          renderWorkspace();
          if (cardIndex < cards.length - 1) cardIndex += 1;
          revealed = false;
          paintDeck();
        };
      }

      paintDeck();
    }

    function renderQuizTab() {
      const quiz = session.quiz || [];
      const sentences = global.SB_ENGINE.splitSentences(session.rawText);
      let answeredCount = 0;
      let scoreCount = 0;

      body.innerHTML =
        quiz
          .map(
            (q, i) =>
              `<div class="question" data-q="${i}">` +
              `<strong>${escapeHtml(copy.question)} ${i + 1} / ${quiz.length}</strong>` +
              `<p>${escapeHtml(q.q)}</p>` +
              `<div class="answers">` +
              q.opts
                .map(
                  (opt, j) =>
                    `<button type="button" class="answer" data-correct="${j === q.correct}">${escapeHtml(opt)}</button>`
                )
                .join('') +
              `</div></div>`
          )
          .join('') +
        `<div id="quizSummary"></div>`;

      body.querySelectorAll('.answer').forEach((btn) => {
        btn.onclick = () => {
          const wrap = btn.closest('.question');
          const all = wrap.querySelectorAll('.answer');
          all.forEach((b) => {
            b.disabled = true;
          });

          const qIndex = Number(wrap.dataset.q);
          const qObj = quiz[qIndex];
          const isCorrect = btn.dataset.correct === 'true';
          btn.classList.add(isCorrect ? 'correct' : 'wrong');
          if (!isCorrect) {
            wrap.querySelector('[data-correct="true"]')?.classList.add('correct');
          } else {
            scoreCount += 1;
          }

          const quote = sentences[qObj.sourceIndex] || sentences[0] || session.rawText;
          const fb = document.createElement('div');
          fb.className = 'feedback-box';
          fb.textContent = `${isCorrect ? copy.correct : copy.missed} “${quote}”`;
          wrap.appendChild(fb);

          answeredCount += 1;
          if (answeredCount === quiz.length) {
            const firstCompletion = session.bestQuizScore === null || session.bestQuizScore === undefined;
            session.bestQuizScore = Math.max(session.bestQuizScore || 0, scoreCount);
            persistWorkspace();
            if (firstCompletion) recordWeeklyProgress();
            renderWorkspace();

            const sum = $('#quizSummary');
            sum.className = 'quiz-score-banner';
            sum.innerHTML =
              `<strong>${escapeHtml(copy.quizScoreTitle)} ${scoreCount} / ${quiz.length}</strong>` +
              `<button type="button" class="upload-action" id="retryQuizBtn">${escapeHtml(copy.retryQuiz)}</button>`;
            $('#retryQuizBtn').onclick = renderQuizTab;
          }
        };
      });
    }

    function showTab(kind) {
      state.modalTab = kind;
      $$('[data-kind]').forEach((b) => b.classList.toggle('sel', b.dataset.kind === kind));
      if (kind === 'recall') renderRecallTab();
      else if (kind === 'summary') renderSummaryTab();
      else if (kind === 'cards') renderCardsTab();
      else if (kind === 'quiz') renderQuizTab();
    }

    $$('[data-kind]').forEach((b) => {
      b.onclick = () => showTab(b.dataset.kind);
    });
    showTab(initialTab);
  }

  /* ---------- Profile & Export ---------- */
  function openProfileModal() {
    if (!state.user) return;
    const copy = t();
    openModal(
      copy.profileTitle,
      `<form id="profileForm" class="auth-form">
        <div class="field">
          <label for="profName">${escapeHtml(copy.labelName)}</label>
          <input id="profName" type="text" required minlength="2" value="${escapeHtml(state.user.name)}">
        </div>
        <div class="field-row">
          <div class="field">
            <label for="profLevel">${escapeHtml(copy.labelLevel)}</label>
            <select id="profLevel">
              <option value="middle">${escapeHtml(copy.middle)}</option>
              <option value="high">${escapeHtml(copy.high)}</option>
              <option value="university">${escapeHtml(copy.university)}</option>
            </select>
          </div>
          <div class="field">
            <label for="profGoal">${escapeHtml(copy.labelGoal)}</label>
            <select id="profGoal">
              <option value="3">${escapeHtml(copy.goalOpt3)}</option>
              <option value="5">${escapeHtml(copy.goalOpt5)}</option>
              <option value="7">${escapeHtml(copy.goalOpt7)}</option>
            </select>
          </div>
        </div>
        <button type="submit" class="primary">${escapeHtml(copy.saveProfile)}</button>
      </form>`
    );

    $('#profLevel').value = state.user.level || 'high';
    $('#profGoal').value = String(state.user.weeklyGoal || 5);
    $('#profileForm').onsubmit = (e) => {
      e.preventDefault();
      const name = $('#profName').value.trim();
      if (name.length < 2) {
        showToast(copy.errName);
        return;
      }
      const updated = global.SB_AUTH.updateProfile(state.user.id, {
        name,
        level: $('#profLevel').value,
        weeklyGoal: Number($('#profGoal').value)
      });
      if (updated) {
        state.user = updated;
        $('#level').value = updated.level;
        renderUserHeader();
        renderWeeklyGoal();
        closeModal();
        showToast(copy.profileSaved);
      }
    };
  }

  function exportWorkspaceJson() {
    if (!state.user || !state.workspace) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      user: { name: state.user.name, email: state.user.email, level: state.user.level },
      workspace: state.workspace
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'studybuddy-data.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast(t().exportedToast);
  }

  /* ---------- Event Wiring ---------- */
  function handleFileSelection(file) {
    if (!file) return;
    state.selectedFile = file;
    $('#fileTitle').textContent = file.name;
    $('#clearFile').classList.remove('hidden');
  }

  function clearSelectedFile() {
    state.selectedFile = null;
    $('#fileInput').value = '';
    $('#fileTitle').textContent = t().drop;
    $('#clearFile').classList.add('hidden');
  }

  async function handleGenerate() {
    const copy = t();
    const btn = $('#generate');
    let rawText = '';
    let titleOverride = null;

    if (state.inputMode === 'file') {
      if (!state.selectedFile) {
        showToast(copy.chooseFileMsg);
        return;
      }
      btn.disabled = true;
      btn.textContent = copy.preparing;
      const extracted = await global.SB_ENGINE.extractFileText(state.selectedFile);
      if (!extracted.ok) {
        btn.disabled = false;
        btn.textContent = copy.create;
        showToast(copy.pdfEmptyMsg);
        return;
      }
      rawText = extracted.text;
      titleOverride = extracted.title;
    } else {
      rawText = $('#courseText').value.trim();
      if (rawText.length < 50) {
        showToast(copy.minChars);
        $('#courseText').focus();
        return;
      }
      btn.disabled = true;
      btn.textContent = copy.preparing;
    }

    setTimeout(() => {
      const session = global.SB_ENGINE.buildStudySession({
        rawText,
        courseLang: $('#language').value,
        level: $('#level').value,
        titleOverride
      });
      state.workspace.sessions.push(session);
      recordWeeklyProgress();
      persistWorkspace();
      renderWorkspace();

      btn.disabled = false;
      btn.textContent = copy.create;
      showToast(copy.readyToast);
    }, 350);
  }

  function bindEvents() {
    $('#langEN').onclick = () => applyLocale('en');
    $('#langFR').onclick = () => applyLocale('fr');
    $('#helpBtn').onclick = () => openModal(t().help, t().how);
    $('#closeModal').onclick = closeModal;
    $('#modalBack').onclick = (e) => {
      if (e.target === $('#modalBack')) closeModal();
    };
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
        $('#userDropdown').classList.add('hidden');
      }
    });

    // Auth events
    $('#tabSignup').onclick = () => setAuthMode('signup');
    $('#tabSignin').onclick = () => setAuthMode('signin');
    $('#pwToggle').onclick = () => {
      const pw = $('#authPassword');
      const nextType = pw.type === 'password' ? 'text' : 'password';
      pw.type = nextType;
      $('#pwToggle').textContent = nextType === 'password' ? t().showPw : t().hidePw;
    };

    $('#authForm').onsubmit = async (e) => {
      e.preventDefault();
      $('#authError').classList.add('hidden');
      const email = $('#authEmail').value;
      const password = $('#authPassword').value;

      if (state.authMode === 'signup') {
        const res = await global.SB_AUTH.register(
          {
            name: $('#authName').value,
            email,
            password,
            level: $('#authLevel').value,
            weeklyGoal: $('#authGoal').value
          },
          t()
        );
        if (!res.ok) {
          showAuthError(res.error);
          return;
        }
        enterApp(res.user);
      } else {
        const res = await global.SB_AUTH.login({ email, password }, t());
        if (!res.ok) {
          showAuthError(res.error);
          return;
        }
        enterApp(res.user);
      }
    };

    $('#demoBtn').onclick = () => {
      const demo = global.SB_AUTH.enterDemoMode(state.lang);
      enterApp(demo);
    };

    // User dropdown menu
    $('#userPillBtn').onclick = (e) => {
      e.stopPropagation();
      $('#userDropdown').classList.toggle('hidden');
    };
    document.addEventListener('click', () => {
      $('#userDropdown').classList.add('hidden');
    });
    $('#menuProfileBtn').onclick = () => {
      $('#userDropdown').classList.add('hidden');
      openProfileModal();
    };
    $('#menuExportBtn').onclick = () => {
      $('#userDropdown').classList.add('hidden');
      exportWorkspaceJson();
    };
    $('#menuSignoutBtn').onclick = () => {
      global.SB_AUTH.logout();
      showAuthScreen();
    };

    // Navigation
    $$('[data-nav]').forEach((b) => {
      b.onclick = () => setActiveNav(b.dataset.nav);
    });
    $$('[data-mnav]').forEach((b) => {
      b.onclick = () => setActiveNav(b.dataset.mnav);
    });
    $('#viewAll').onclick = () => setActiveNav('history');

    // Input source tabs & upload
    $('#textTab').onclick = () => setInputMode('text');
    $('#pdfTab').onclick = () => setInputMode('file');
    $('#courseText').addEventListener('input', updateCharCounter);
    $('#chooseFile').onclick = () => $('#fileInput').click();
    $('#clearFile').onclick = clearSelectedFile;
    $('#fileInput').onchange = (e) => {
      if (e.target.files[0]) handleFileSelection(e.target.files[0]);
    };

    const dropZone = $('#pdfPane');
    ['dragenter', 'dragover'].forEach((evt) => {
      dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
      });
    });
    dropZone.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files[0];
      if (file) handleFileSelection(file);
    });

    $('#generate').onclick = handleGenerate;
    $('#methodCta').onclick = () => {
      const sessions = state.workspace ? state.workspace.sessions : [];
      if (!sessions.length) {
        showToast(t().emptyRecall);
        return;
      }
      openSession(sessions[sessions.length - 1], 'recall');
    };

    $('#searchInput').addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderSessionCards();
    });
  }

  function init() {
    bindEvents();
    applyLocale(state.lang);
    updateCharCounter();

    const activeUser = global.SB_AUTH.getCurrentUser();
    if (activeUser) {
      enterApp(activeUser);
    } else {
      showAuthScreen();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
