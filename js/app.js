(function (global) {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const state = {
    lang: global.SB_STORAGE.getLang(),
    authMode: 'signup',
    signupAvatarUrl: '',
    user: null,
    workspace: null,
    activeNav: 'overview',
    inputMode: 'text',
    modalTab: 'recall',
    selectedFile: null,
    selectedPhotos: [],
    searchQuery: '',
    speechRate: 1,
    dictatingTarget: null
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
    toastTimer = setTimeout(() => el.classList.remove('show'), 2900);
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

  function renderAvatarNode(el, user) {
    if (!el) return;
    if (user && user.avatarUrl) {
      el.innerHTML = `<img src="${escapeHtml(user.avatarUrl)}" alt="">`;
      el.classList.add('has-photo');
    } else {
      el.textContent = global.SB_AUTH.getInitials(user);
      el.classList.remove('has-photo');
    }
  }

  /* ---------- Modals ---------- */
  function openModal(title, html, opts = {}) {
    global.SB_VOICE.stopSpeaking();
    global.SB_VOICE.stopListening();
    const card = $('#modalCard');
    card.classList.toggle('modal-studio', Boolean(opts.studio));
    card.classList.remove('modal-fullscreen');
    $('#modalTitle').textContent = title;

    const badgesWrap = $('#modalMetaBadges');
    badgesWrap.innerHTML = '';
    (opts.badges || []).forEach((b) => {
      const span = document.createElement('span');
      span.className = 'studio-badge ' + (b.cls || '');
      span.textContent = b.text;
      badgesWrap.appendChild(span);
    });

    const actionsWrap = $('#modalHeaderActions');
    actionsWrap.innerHTML = '';
    (opts.actions || []).forEach((act) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'upload-action studio-head-btn';
      btn.textContent = act.label;
      btn.onclick = () => act.onClick(btn);
      actionsWrap.appendChild(btn);
    });
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'close';
    closeBtn.id = 'closeModal';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.textContent = '×';
    closeBtn.onclick = closeModal;
    actionsWrap.appendChild(closeBtn);

    $('#modalBody').innerHTML = html;
    $('#modalBack').classList.add('open');
  }

  function closeModal() {
    global.SB_VOICE.stopSpeaking();
    global.SB_VOICE.stopListening();
    $('#modalCard').classList.remove('modal-studio', 'modal-fullscreen');
    $('#modalBack').classList.remove('open');
  }

  function openLightbox(src) {
    if (!src) return;
    $('#lightboxImg').src = src;
    $('#lightboxBack').classList.add('open');
  }

  function closeLightbox() {
    $('#lightboxBack').classList.remove('open');
    $('#lightboxImg').src = '';
  }

  /* ---------- Voice Helpers ---------- */
  function createListenControl(getTextFn, langHint) {
    const copy = t();
    const wrap = document.createElement('div');
    wrap.className = 'voice-toolbar';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'voice-btn';
    btn.textContent = copy.ttsListen;

    const rateSel = document.createElement('select');
    rateSel.className = 'voice-rate';
    rateSel.setAttribute('aria-label', 'Speech speed');
    [
      { v: 0.85, label: '0.85×' },
      { v: 1, label: '1.0×' },
      { v: 1.2, label: '1.2×' }
    ].forEach((opt) => {
      const o = document.createElement('option');
      o.value = String(opt.v);
      o.textContent = opt.label;
      if (opt.v === state.speechRate) o.selected = true;
      rateSel.appendChild(o);
    });
    rateSel.onchange = () => {
      state.speechRate = Number(rateSel.value) || 1;
    };

    let playing = false;
    btn.onclick = () => {
      if (!global.SB_VOICE.isTtsSupported()) {
        showToast(copy.ttsUnsupported);
        return;
      }
      if (playing) {
        global.SB_VOICE.stopSpeaking();
        playing = false;
        btn.textContent = copy.ttsListen;
        btn.classList.remove('active');
        return;
      }
      const txt = getTextFn();
      if (!txt) return;
      global.SB_VOICE.speak(txt, langHint, state.speechRate, (isSpeaking) => {
        playing = isSpeaking;
        btn.textContent = isSpeaking ? copy.ttsStop : copy.ttsListen;
        btn.classList.toggle('active', isSpeaking);
      });
    };

    wrap.append(btn, rateSel);
    return wrap;
  }

  function toggleDictationForTextarea(textareaEl, buttonEl, idleLabel, langHint) {
    const copy = t();
    if (!global.SB_VOICE.isSttSupported()) {
      showToast(copy.speechUnsupported);
      return;
    }

    if (state.dictatingTarget === textareaEl) {
      global.SB_VOICE.stopListening();
      return;
    }

    const baseText = textareaEl.value.trim();
    const started = global.SB_VOICE.startDictation({
      langHint,
      onStart: () => {
        state.dictatingTarget = textareaEl;
        buttonEl.textContent = copy.dictateStop;
        buttonEl.classList.add('recording');
        showToast(copy.listeningNow);
      },
      onTranscript: (finalChunk, interimChunk) => {
        const spoken = [finalChunk, interimChunk].filter(Boolean).join(' ');
        textareaEl.value = baseText ? baseText + ' ' + spoken : spoken;
        if (textareaEl === $('#courseText')) updateCharCounter();
      },
      onStop: () => {
        state.dictatingTarget = null;
        buttonEl.textContent = idleLabel;
        buttonEl.classList.remove('recording');
      },
      onError: (err) => {
        if (err === 'unsupported') showToast(copy.speechUnsupported);
      }
    });

    if (!started) {
      state.dictatingTarget = null;
      buttonEl.textContent = idleLabel;
      buttonEl.classList.remove('recording');
    }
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

    // Auth view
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
    $('#googleBtnLabel').textContent = copy.btnGoogle;
    $('#labelName').textContent = copy.labelName;
    $('#authName').placeholder = copy.phName;
    $('#labelEmail').textContent = copy.labelEmail;
    $('#authEmail').placeholder = copy.phEmail;
    $('#labelPassword').textContent = copy.labelPassword;
    $('#authPassword').placeholder = copy.phPassword;
    $('#labelPhotoOptional').textContent = copy.labelPhotoOptional;
    $('#signupAvatarBtn').textContent = copy.uploadAvatarBtn;
    $('#signupAvatarRemove').textContent = copy.removeAvatarBtn;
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
    $('#authLocalNote').textContent = copy.authLocalNote;
    const pwInput = $('#authPassword');
    $('#pwToggle').textContent = pwInput.type === 'password' ? copy.showPw : copy.hidePw;

    // Header menu
    $('#menuProfileBtn').textContent = '⚙ ' + copy.menuProfile;
    $('#menuAiBtn').textContent = '✨ ' + copy.menuAi;
    $('#menuAdminBtn').textContent = '🛡 ' + copy.menuAdmin;
    $('#menuExportBtn').textContent = '↓ ' + copy.menuExport;
    $('#menuSignoutBtn').textContent = '↪ ' + copy.menuSignout;

    // Sidebar & workspace
    $('#sideTitle').textContent = copy.space;
    $('#navOverviewLabel').textContent = copy.overview;
    $('#navCardsLabel').textContent = copy.cards;
    $('#navQuizzesLabel').textContent = copy.quizzes;
    $('#navHistoryLabel').textContent = copy.history;
    $('#navAdminLabel').textContent = copy.adminNav;
    $('#mobOverview').textContent = copy.overview;
    $('#mobCards').textContent = copy.cards;
    $('#mobQuizzes').textContent = copy.quizzes;
    $('#mobHistory').textContent = copy.history;
    $('#mobAdmin').textContent = 'Admin';

    $('#goalTitle').textContent = copy.goal;
    $('#todayEyebrow').textContent = global.SB_I18N.formatToday(lang);
    $('#welcomeSub').textContent = copy.welcome;
    $('#dateBadge').textContent = copy.dateBadge;
    $('#heroTitle').textContent = copy.hero;
    $('#heroSub').textContent = copy.heroText;
    $('#textTab').textContent = copy.paste;
    $('#pdfTab').textContent = copy.upload;
    $('#photoTab').textContent = copy.photoTab;
    $('#quickTryLabel').textContent = copy.quickTry;
    $('#courseText').placeholder = copy.placeholder;
    $('#dictateCourseBtn').textContent =
      state.dictatingTarget === $('#courseText') ? copy.dictateStop : copy.dictateStart;
    $('#fileTitle').textContent = state.selectedFile ? state.selectedFile.name : copy.drop;
    $('#pdfHint').textContent = copy.pdfHint;
    $('#pdfPagesLabel').textContent = copy.pdfPagesLabel;
    $('#pdfPagesTo').textContent = copy.pdfPagesTo;
    $('#chooseFile').textContent = copy.browse;
    $('#clearFile').textContent = copy.clearFile;
    $('#photoDropTitle').textContent = copy.photoDrop;
    $('#photoDropHint').textContent = copy.photoHint;
    $('#choosePhotoBtn').textContent = copy.browse;
    $('#clearPhotoBtn').textContent = copy.clearFile;
    $('#runOcrBtn').textContent = copy.ocrBtn;
    $('#photoNotes').placeholder = copy.photoNotesPh;

    $('#courseLangLabel').textContent = copy.courseLang;
    $('#courseLevelLabel').textContent = copy.level;
    const levSel = $('#level');
    levSel.options[0].text = copy.middle;
    levSel.options[1].text = copy.high;
    levSel.options[2].text = copy.university;

    $('#language').value = lang === 'fr' ? 'Français' : 'English';
    $('#generate').textContent = copy.create;
    updateAiStatusBadge();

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
    $('#signupPhotoField').classList.toggle('hidden', !isSignup);
    $('#signupExtras').classList.toggle('hidden', !isSignup);
    $('#authError').classList.add('hidden');
    $('#authSubmit').textContent = isSignup ? t().btnSignup : t().btnSignin;
  }

  function showAuthError(msg) {
    const box = $('#authError');
    box.textContent = msg;
    box.classList.remove('hidden');
  }

  function openGoogleAuthModal() {
    const copy = t();
    const cfg = global.SB_STORAGE.getAdminConfig();

    openModal(
      copy.googleModalTitle,
      `<p id="googleHintText">${escapeHtml(cfg.googleClientId ? copy.googleLiveHint : copy.googleLocalHint)}</p>
      <div id="gisButtonSlot" class="gis-slot"></div>
      <form id="googleLocalForm" class="auth-form" style="margin-top:12px">
        <div class="field">
          <label for="gName">${escapeHtml(copy.labelName)}</label>
          <input id="gName" type="text" required placeholder="${escapeHtml(copy.phName)}">
        </div>
        <div class="field">
          <label for="gEmail">${escapeHtml(copy.labelEmail)}</label>
          <input id="gEmail" type="email" required placeholder="biahoujunior@gmail.com">
        </div>
        <button type="submit" class="primary">${escapeHtml(copy.googleSubmit)}</button>
      </form>`
    );

    if (cfg.googleClientId) {
      global.SB_AUTH.loadGoogleIdentity()
        .then((googleObj) => {
          const slot = $('#gisButtonSlot');
          if (!slot) return;
          googleObj.accounts.id.initialize({
            client_id: cfg.googleClientId,
            callback: (response) => {
              const payload = global.SB_AUTH.decodeGoogleJwt(response.credential);
              if (!payload || !payload.email) return;
              const res = global.SB_AUTH.signInWithGoogleProfile(
                {
                  name: payload.name,
                  email: payload.email,
                  avatarUrl: payload.picture || ''
                },
                t()
              );
              if (res.ok) {
                closeModal();
                enterApp(res.user);
              }
            }
          });
          googleObj.accounts.id.renderButton(slot, {
            theme: 'outline',
            size: 'large',
            width: 340
          });
          $('#googleLocalForm')?.classList.add('hidden');
        })
        .catch(() => {
          const hint = $('#googleHintText');
          if (hint) hint.textContent = copy.googleLocalHint;
        });
    }

    $('#googleLocalForm').onsubmit = (e) => {
      e.preventDefault();
      const res = global.SB_AUTH.signInWithGoogleProfile(
        {
          name: $('#gName').value,
          email: $('#gEmail').value,
          level: $('#authLevel').value,
          weeklyGoal: $('#authGoal').value
        },
        t()
      );
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      closeModal();
      enterApp(res.user);
    };
  }

  function enterApp(user) {
    state.user = user;
    state.workspace = global.SB_STORAGE.getWorkspace(user.id);
    $('#level').value = user.level || 'high';
    $('#authScreen').classList.add('hidden');
    $('#workspaceView').classList.remove('hidden');
    $('#userMenuWrap').classList.remove('hidden');

    const admin = global.SB_AUTH.isAdmin(user);
    $('#navAdminBtn').classList.toggle('hidden', !admin);
    $('#mobAdmin').classList.toggle('hidden', !admin);
    $('#menuAiBtn').classList.toggle('hidden', !admin);
    $('#menuAdminBtn').classList.toggle('hidden', !admin);
    $('#adminRolePill').classList.toggle('hidden', !admin);
    $('.mobile-nav').classList.toggle('has-admin', admin);

    renderUserHeader();
    setActiveNav('overview');
    renderAnnouncement();
  }

  function renderUserHeader() {
    if (!state.user) return;
    const first = global.SB_AUTH.getFirstName(state.user);
    renderAvatarNode($('#headerAvatar'), state.user);
    $('#headerUserName').textContent = first;
    $('#dropdownFullName').textContent = state.user.name;
    $('#dropdownEmail').textContent = state.user.email;
    $('#greetingTitle').innerHTML =
      escapeHtml(global.SB_I18N.greetingForHour(state.lang)) +
      ', ' +
      escapeHtml(first) +
      ' <span>👋</span>';
  }

  function renderAnnouncement() {
    const cfg = global.SB_STORAGE.getAdminConfig();
    const banner = $('#announcementBanner');
    if (cfg.announcement) {
      $('#announcementText').textContent = cfg.announcement;
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  function showAuthScreen() {
    global.SB_VOICE.stopSpeaking();
    global.SB_VOICE.stopListening();
    state.user = null;
    state.workspace = null;
    $('#workspaceView').classList.add('hidden');
    $('#userMenuWrap').classList.add('hidden');
    $('#userDropdown').classList.add('hidden');
    $('#authScreen').classList.remove('hidden');
    const users = global.SB_STORAGE.getUsers();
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
    $('#photoTab').classList.toggle('sel', mode === 'photo');
    $('#textPane').classList.toggle('hidden', mode !== 'text');
    $('#pdfPane').classList.toggle('hidden', mode !== 'file');
    $('#photoPane').classList.toggle('hidden', mode !== 'photo');
  }

  function updateCharCounter() {
    const len = $('#courseText').value.trim().length;
    $('#charCounter').textContent = len + ' ' + (state.lang === 'fr' ? 'caractères' : 'chars');
  }

  /* ---------- Navigation & Rendering ---------- */
  function setActiveNav(nav) {
    if (nav === 'admin' && !global.SB_AUTH.isAdmin(state.user)) {
      nav = 'overview';
    }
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
    const completedQuizzes = sessions.filter(
      (s) => s.bestQuizScore !== null && s.bestQuizScore !== undefined
    ).length;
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

    reviews
      .slice()
      .reverse()
      .forEach((rev) => {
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
          s.title.toLowerCase().includes(q) || (s.rawText || '').toLowerCase().includes(q)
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

      const photoCount = (s.photos && s.photos.length) || (s.photoDataUrl ? 1 : 0);
      card.innerHTML =
        `<div class="card-top">` +
        `<div class="card-emoji">${photoCount ? '📷' : icons[idx % icons.length]}</div>` +
        `<div class="card-top-right">` +
        `<span class="${badgeClass}">${escapeHtml(badgeText)}</span>` +
        `<button class="card-del" type="button" aria-label="Delete">×</button>` +
        `</div>` +
        `</div>` +
        `<h3>${escapeHtml(s.title)}</h3>` +
        `<p>${escapeHtml(levelLabel(s.level))} · ${escapeHtml(s.courseLang)}${photoCount ? ' · 📷 ' + photoCount : ''}</p>` +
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

  /* ---------- Admin Dashboard ---------- */
  function renderAdminDashboard() {
    if (!global.SB_AUTH.isAdmin(state.user)) return;
    const copy = t();
    const container = $('#adminSection');
    const users = global.SB_STORAGE.getUsers();
    const cfg = global.SB_STORAGE.getAdminConfig();

    let totalSets = 0;
    let totalQuizzes = 0;
    let totalReviews = 0;

    const enrichedUsers = users.map((u) => {
      const ws = global.SB_STORAGE.getWorkspace(u.id);
      const setsCount = ws.sessions.length;
      const quizCount = ws.sessions.filter(
        (s) => s.bestQuizScore !== null && s.bestQuizScore !== undefined
      ).length;
      totalSets += setsCount;
      totalQuizzes += quizCount;
      totalReviews += ws.reviews.length;
      return { user: u, ws, setsCount };
    });

    container.innerHTML =
      `<div class="admin-head">` +
      `<div><h2>${escapeHtml(copy.adminTitle)}</h2><p>${escapeHtml(copy.adminSubtitle)}</p></div>` +
      `<button type="button" class="upload-action" id="adminExportAllBtn">↓ ${escapeHtml(copy.adminExportAll)}</button>` +
      `</div>` +
      `<div class="stats admin-stats">` +
      `<div class="stat"><div class="stat-icon purple">👤</div><div><strong>${users.length}</strong><span>${escapeHtml(copy.adminUsersCount)}</span></div></div>` +
      `<div class="stat"><div class="stat-icon mint">▤</div><div><strong>${totalSets}</strong><span>${escapeHtml(copy.adminSetsCount)}</span></div></div>` +
      `<div class="stat"><div class="stat-icon peach">☷</div><div><strong>${totalQuizzes}</strong><span>${escapeHtml(copy.adminQuizzesCount)}</span></div></div>` +
      `<div class="stat"><div class="stat-icon purple">◷</div><div><strong>${totalReviews}</strong><span>${escapeHtml(copy.adminReviewsCount)}</span></div></div>` +
      `</div>` +
      `<div class="admin-grid">` +
      `<div class="admin-card">` +
      `<h3>${escapeHtml(copy.adminUsersHeading)}</h3>` +
      `<div class="admin-table-wrap"><table class="admin-table">` +
      `<thead><tr><th>${escapeHtml(copy.adminColUser)}</th><th>${escapeHtml(copy.adminColAuth)}</th><th>${escapeHtml(copy.adminColSets)}</th><th>${escapeHtml(copy.adminColActions)}</th></tr></thead>` +
      `<tbody id="adminUsersTbody"></tbody>` +
      `</table></div>` +
      `</div>` +
      `<div class="admin-card">` +
      `<h3>${escapeHtml(copy.adminSettingsHeading)}</h3>` +
      `<form id="adminSettingsForm" class="auth-form">` +
      `<div class="field"><label for="admAnnouncement">${escapeHtml(copy.adminAnnouncementLabel)}</label>` +
      `<input id="admAnnouncement" type="text" value="${escapeHtml(cfg.announcement)}" placeholder="${escapeHtml(copy.adminAnnouncementPh)}"></div>` +
      `<div class="field"><label for="admGoogleId">${escapeHtml(copy.adminGoogleIdLabel)}</label>` +
      `<input id="admGoogleId" type="text" value="${escapeHtml(cfg.googleClientId)}" placeholder="${escapeHtml(copy.adminGoogleIdPh)}"></div>` +
      `<div class="field"><label for="admWorkerUrl">${escapeHtml(copy.adminWorkerUrlLabel)}</label>` +
      `<input id="admWorkerUrl" type="url" value="${escapeHtml(cfg.workerUrl || '')}" placeholder="${escapeHtml(copy.aiWorkerPh)}"></div>` +
      `<button type="submit" class="primary">${escapeHtml(copy.adminSaveSettings)}</button>` +
      `</form>` +
      `</div>` +
      `</div>`;

    const tbody = $('#adminUsersTbody');
    enrichedUsers.forEach(({ user: u, ws, setsCount }) => {
      const tr = document.createElement('tr');
      const isOwner = global.SB_AUTH.isAdmin(u);
      const avatarHtml = u.avatarUrl
        ? `<span class="avatar has-photo"><img src="${escapeHtml(u.avatarUrl)}" alt=""></span>`
        : `<span class="avatar">${escapeHtml(global.SB_AUTH.getInitials(u))}</span>`;

      tr.innerHTML =
        `<td><div class="admin-user-cell">${avatarHtml}<div><strong>${escapeHtml(u.name)} ${isOwner ? '<span class="admin-pill">ADMIN</span>' : ''}</strong><span>${escapeHtml(u.email)}</span></div></div></td>` +
        `<td><span class="provider-pill">${escapeHtml(u.authProvider || 'email')}</span></td>` +
        `<td>${setsCount}</td>` +
        `<td><div class="admin-row-actions"></div></td>`;

      const actWrap = tr.querySelector('.admin-row-actions');
      const inspectBtn = document.createElement('button');
      inspectBtn.type = 'button';
      inspectBtn.className = 'upload-action';
      inspectBtn.textContent = copy.adminInspectBtn;
      inspectBtn.onclick = () => {
        const listHtml = ws.sessions.length
          ? ws.sessions
              .map(
                (s) =>
                  `<div class="question"><strong>${escapeHtml(s.title)}</strong><p>${escapeHtml(levelLabel(s.level))} · ${escapeHtml(s.courseLang)} · ${s.cards.length} fiches</p></div>`
              )
              .join('')
          : `<p>${escapeHtml(copy.adminNoSets)}</p>`;
        openModal(`${copy.adminInspectTitle} — ${u.name}`, listHtml);
      };
      actWrap.appendChild(inspectBtn);

      if (!isOwner) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'upload-action danger-btn';
        delBtn.textContent = copy.adminDeleteUserBtn;
        delBtn.onclick = () => {
          if (!global.confirm(copy.adminConfirmDeleteUser)) return;
          global.SB_AUTH.deleteUserById(u.id);
          showToast(copy.adminUserDeleted);
          renderAdminDashboard();
        };
        actWrap.appendChild(delBtn);
      }

      tbody.appendChild(tr);
    });

    $('#adminSettingsForm').onsubmit = (e) => {
      e.preventDefault();
      global.SB_STORAGE.saveAdminConfig({
        announcement: $('#admAnnouncement').value,
        googleClientId: $('#admGoogleId').value,
        workerUrl: $('#admWorkerUrl').value
      });
      renderAnnouncement();
      updateAiStatusBadge();
      showToast(copy.adminSettingsSaved);
    };

    $('#adminExportAllBtn').onclick = () => {
      const backup = {
        exportedAt: new Date().toISOString(),
        adminConfig: global.SB_STORAGE.getAdminConfig(),
        users: enrichedUsers.map(({ user: u, ws }) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          authProvider: u.authProvider,
          level: u.level,
          createdAt: u.createdAt,
          workspace: ws
        }))
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'studybuddy-admin-backup.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast(copy.exportedToast);
    };
  }

  function renderWorkspace() {
    if (!state.user || !state.workspace) return;
    const copy = t();
    const isAdminTab = state.activeNav === 'admin';
    const isOverview = state.activeNav === 'overview';

    $('#studentWorkspaceBlocks').classList.toggle('hidden', isAdminTab);
    $('#adminSection').classList.toggle('hidden', !isAdminTab);

    if (isAdminTab) {
      renderWeeklyGoal();
      renderStats();
      renderAdminDashboard();
      return;
    }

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

  function exportSessionMarkdown(session) {
    const lines = [
      `# ${session.title}`,
      '',
      `- **Level:** ${levelLabel(session.level)}`,
      `- **Language:** ${session.courseLang}`,
      `- **Generated by:** ${session.generatedBy || 'local'}`,
      ''
    ];
    if (session.overview) {
      lines.push(`## Overview`, '', session.overview, '');
    }
    if (session.keyConcepts && session.keyConcepts.length) {
      lines.push(`## Key Concepts`, '');
      session.keyConcepts.forEach((c) => lines.push(`- **${c.term}**: ${c.definition}`));
      lines.push('');
    }
    const pts = session.summaryPoints || [];
    if (pts.length) {
      lines.push(`## Key Takeaways`, '');
      pts.forEach((p) => lines.push(`- ${p}`));
      lines.push('');
    }
    if (session.cards && session.cards.length) {
      lines.push(`## Flashcards`, '');
      session.cards.forEach((c, idx) => {
        lines.push(`### ${idx + 1}. ${c.q}`, `**Answer:** ${c.a}`, '');
      });
    }
    if (session.quiz && session.quiz.length) {
      lines.push(`## Quiz`, '');
      session.quiz.forEach((q, idx) => {
        lines.push(`### Q${idx + 1}. ${q.q}`);
        q.opts.forEach((opt, j) => {
          lines.push(`- ${j === q.correct ? '**[x]**' : '[ ]'} ${opt}`);
        });
        if (q.explanation) lines.push(`> ${q.explanation}`);
        lines.push('');
      });
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${session.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'study-set'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /* ---------- Study Session Studio Modal ---------- */
  function openSession(session, initialTab = 'recall') {
    const copy = t();
    state.modalTab = initialTab;

    const isAi = session.generatedBy && session.generatedBy !== 'local';
    openModal(
      session.title,
      `<div class="studio-tabs-bar">
        <div class="source-tabs">
          <button type="button" data-kind="recall">${escapeHtml(copy.recallTab)}</button>
          <button type="button" data-kind="summary">${escapeHtml(copy.summary)}</button>
          <button type="button" data-kind="cards">${escapeHtml(copy.flashcard)} (${session.cards.length})</button>
          <button type="button" data-kind="quiz">${escapeHtml(copy.quiz)} (${session.quiz.length})</button>
        </div>
      </div>
      <div id="contentBody" class="studio-content"></div>`,
      {
        studio: true,
        badges: [
          { text: levelLabel(session.level), cls: 'badge-level' },
          { text: session.courseLang, cls: 'badge-lang' },
          { text: isAi ? `✨ ${copy.aiBadgeAi}` : copy.aiBadgeLocal, cls: isAi ? 'badge-ai' : '' }
        ],
        actions: [
          ...(!isAi
            ? [
                {
                  label: copy.regenAiBtn,
                  onClick: async (btn) => {
                    const aiCfg = global.SB_STORAGE.getAiConfig();
                    btn.disabled = true;
                    btn.textContent = copy.regenRunning;
                    const res = await global.SB_ENGINE.generateStudySession({
                      rawText: session.rawText,
                      courseLang: session.courseLang,
                      level: session.level,
                      photos: session.photos || [],
                      aiConfig: aiCfg
                    });
                    if (res.usedAi) {
                      Object.assign(session, {
                        title: res.session.title,
                        overview: res.session.overview,
                        keyConcepts: res.session.keyConcepts,
                        summaryPoints: res.session.summaryPoints,
                        cards: res.session.cards,
                        quiz: res.session.quiz,
                        generatedBy: res.session.generatedBy
                      });
                      persistWorkspace();
                      renderWorkspace();
                      showToast(copy.regenDoneToast);
                      openSession(session, state.modalTab);
                    } else {
                      btn.disabled = false;
                      btn.textContent = copy.regenAiBtn;
                      showToast(res.aiError ? `${copy.aiFallbackToast} (${res.aiError})` : copy.aiFallbackToast);
                    }
                  }
                }
              ]
            : []),
          {
            label: copy.exportPdfBtn,
            onClick: async (btn) => {
              const prev = btn.textContent;
              btn.disabled = true;
              btn.textContent = copy.exportingPdfToast;
              try {
                await global.SB_PDF.exportSessionPdf(session, {
                  levelName: levelLabel(session.level),
                  lang: state.lang
                });
                showToast(copy.pdfExportedToast);
              } catch (_) {
                global.print();
              } finally {
                btn.disabled = false;
                btn.textContent = prev;
              }
            }
          },
          {
            label: copy.exportTexBtn,
            onClick: () =>
              global.SB_PDF.exportSessionLatex(session, {
                levelName: levelLabel(session.level),
                lang: state.lang
              })
          },
          { label: copy.printBtn, onClick: () => global.print() },
          {
            label: copy.fullscreenBtn,
            onClick: (btn) => {
              const card = $('#modalCard');
              const isFull = card.classList.toggle('modal-fullscreen');
              btn.textContent = isFull ? copy.exitFullscreenBtn : copy.fullscreenBtn;
            }
          }
        ]
      }
    );

    const body = $('#contentBody');

    function renderRecallTab() {
      body.innerHTML =
        `<div class="recall-studio-grid">` +
        `<div class="studio-panel">` +
        `<p class="studio-lead">${escapeHtml(copy.recallPrompt)}</p>` +
        `<textarea class="recall-area studio-recall-area" id="recallInput" placeholder="${escapeHtml(copy.recallPh)}"></textarea>` +
        `<div class="recall-actions-row">` +
        `<button type="button" class="primary" id="checkRecall">${escapeHtml(copy.checkRecall)}</button>` +
        `<button type="button" class="voice-btn" id="dictateRecallBtn">${escapeHtml(copy.dictateRecallStart)}</button>` +
        `</div>` +
        `</div>` +
        `<div id="recallOutput" class="studio-panel recall-output-placeholder">` +
        `<p class="muted-note">${escapeHtml(state.lang === 'fr' ? 'Tes notions retrouvées et tes points à revoir apparaîtront ici avec les extraits exacts du cours.' : 'Your recalled concepts and gaps will appear here with exact excerpts from your notes.')}</p>` +
        `</div>` +
        `</div>`;

      const recallInput = $('#recallInput');
      const dictateRecallBtn = $('#dictateRecallBtn');
      dictateRecallBtn.onclick = () =>
        toggleDictationForTextarea(recallInput, dictateRecallBtn, copy.dictateRecallStart, session.courseLang);

      $('#checkRecall').onclick = () => {
        global.SB_VOICE.stopListening();
        const res = global.SB_ENGINE.evaluateRecall(session, recallInput.value);
        if (!session.lastRecalledAt) recordWeeklyProgress();
        session.lastRecalledAt = new Date().toISOString();
        persistWorkspace();
        renderWorkspace();

        const box = $('#recallOutput');
        box.className = 'studio-panel recall-result';
        box.innerHTML = '';

        const pct = res.total ? Math.round((res.hits.length / res.total) * 100) : 0;
        const score = document.createElement('div');
        score.className = 'recall-score-head';
        score.innerHTML =
          `<strong>${escapeHtml(copy.recalled)} ${res.hits.length} ${escapeHtml(copy.of)} ${res.total} ${escapeHtml(copy.concepts)} (${pct}%)</strong>` +
          `<div class="progress"><i style="width:${pct}%"></i></div>`;
        box.appendChild(score);

        if (res.hits.length) {
          const hitRow = document.createElement('div');
          hitRow.className = 'concept-chips';
          res.hits.forEach((h) => {
            const chip = document.createElement('span');
            chip.className = 'concept-chip hit';
            chip.textContent = '✓ ' + h;
            hitRow.appendChild(chip);
          });
          box.appendChild(hitRow);
        }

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
          res.misses.slice(0, 5).forEach(({ term, quote }) => {
            const p = document.createElement('p');
            p.className = 'miss-term';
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
      const points =
        session.summaryPoints && session.summaryPoints.length
          ? session.summaryPoints
          : global.SB_ENGINE.splitSentences(session.rawText).slice(0, 5);
      const concepts = session.keyConcepts || [];

      body.innerHTML = '';

      const topRow = document.createElement('div');
      topRow.className = 'modal-section-row';
      const titleH = document.createElement('h3');
      titleH.style.margin = '0';
      titleH.textContent = copy.overviewLabel;
      const speakText = [session.overview || '', ...points].filter(Boolean).join('. ');
      topRow.append(titleH, createListenControl(() => speakText, session.courseLang));
      body.appendChild(topRow);

      if (session.overview) {
        const ovBox = document.createElement('div');
        ovBox.className = 'overview-card';
        ovBox.textContent = session.overview;
        body.appendChild(ovBox);
      }

      if (concepts.length) {
        const cTitle = document.createElement('h3');
        cTitle.textContent = copy.conceptsLabel;
        body.appendChild(cTitle);
        const cGrid = document.createElement('div');
        cGrid.className = 'concepts-grid';
        concepts.forEach((c) => {
          const item = document.createElement('div');
          item.className = 'concept-card';
          item.innerHTML =
            `<span class="concept-term">${escapeHtml(c.term)}</span>` +
            `<p>${escapeHtml(c.definition)}</p>`;
          cGrid.appendChild(item);
        });
        body.appendChild(cGrid);
      }

      const tkTitle = document.createElement('h3');
      tkTitle.textContent = copy.remember;
      body.appendChild(tkTitle);

      const ul = document.createElement('ul');
      ul.className = 'takeaways-list';
      ul.innerHTML = points.map((x) => `<li>${escapeHtml(x)}</li>`).join('');
      body.appendChild(ul);

      const photos = (session.photos && session.photos.length)
        ? session.photos
        : session.photoDataUrl
          ? [session.photoDataUrl]
          : [];
      if (photos.length) {
        const photoWrap = document.createElement('div');
        photoWrap.className = 'session-photo-box';
        const titleEl = document.createElement('h3');
        titleEl.textContent = copy.attachedPhoto;
        const grid = document.createElement('div');
        grid.className = 'session-photo-grid';
        photos.forEach((src, i) => {
          const img = document.createElement('img');
          img.src = src;
          img.alt = `${session.title} (${i + 1})`;
          img.onclick = () => openLightbox(src);
          grid.appendChild(img);
        });
        photoWrap.append(titleEl, grid);
        body.appendChild(photoWrap);
      }
    }

    function renderCardsTab() {
      let cardIndex = 0;
      let revealed = false;
      let gridView = false;

      function paintDeck() {
        global.SB_VOICE.stopSpeaking();
        const cards = session.cards || [];
        if (!cards.length) {
          body.innerHTML = '';
          return;
        }
        const masteredCount = cards.filter((c) => c.mastered).length;
        const masteryPct = Math.round((masteredCount / cards.length) * 100);

        if (gridView) {
          body.innerHTML =
            `<div class="deck-bar">` +
            `<span>${masteredCount} / ${cards.length} ${escapeHtml(copy.gotIt.replace('✓ ', ''))} (${masteryPct}%)</span>` +
            `<button type="button" class="upload-action" id="toggleDeckMode">${escapeHtml(copy.focusCardsBtn)}</button>` +
            `</div>` +
            `<div class="flashcards-grid">` +
            cards
              .map(
                (c, i) =>
                  `<div class="flashcard-mini ${c.mastered ? 'mastered' : ''}" data-open-card="${i}">` +
                  `<div class="flashcard-label">${escapeHtml(copy.question)} ${i + 1}</div>` +
                  `<strong>${escapeHtml(c.q)}</strong>` +
                  `<p>${escapeHtml(c.a)}</p>` +
                  `</div>`
              )
              .join('') +
            `</div>`;
          $('#toggleDeckMode').onclick = () => {
            gridView = false;
            paintDeck();
          };
          body.querySelectorAll('[data-open-card]').forEach((el) => {
            el.onclick = () => {
              cardIndex = Number(el.dataset.openCard);
              gridView = false;
              revealed = true;
              paintDeck();
            };
          });
          return;
        }

        const card = cards[cardIndex];
        body.innerHTML =
          `<div class="flashcard-deck studio-deck">` +
          `<div class="deck-bar">` +
          `<span>${cardIndex + 1} / ${cards.length}</span>` +
          `<div style="display:flex;align-items:center;gap:10px">` +
          `<span>${masteredCount} / ${cards.length} ${escapeHtml(copy.gotIt.replace('✓ ', ''))}</span>` +
          `<button type="button" class="upload-action" id="toggleDeckMode">${escapeHtml(copy.allCardsBtn)}</button>` +
          `</div>` +
          `</div>` +
          `<div class="progress"><i style="width:${masteryPct}%"></i></div>` +
          `<div class="flashcard-stage studio-card-stage">` +
          `<div>` +
          `<div class="flashcard-top-row">` +
          `<div class="flashcard-label">${escapeHtml(copy.question)} ${cardIndex + 1}</div>` +
          `<div id="cardVoiceSlot"></div>` +
          `</div>` +
          `<div class="flashcard-text studio-card-text">${escapeHtml(card.q)}</div>` +
          `</div>` +
          (revealed
            ? `<div class="flashcard-answer studio-card-answer">${escapeHtml(card.a)}</div>`
            : `<button type="button" class="upload-action" id="revealCardBtn" style="align-self:flex-start">${escapeHtml(copy.answer)}</button>`) +
          `</div>` +
          `<div class="deck-controls">` +
          `<div style="display:flex;gap:8px">` +
          `<button type="button" class="upload-action" id="prevCardBtn" ${cardIndex === 0 ? 'disabled' : ''}>${escapeHtml(copy.prevCard)}</button>` +
          `<button type="button" class="upload-action" id="nextCardBtn" ${cardIndex === cards.length - 1 ? 'disabled' : ''}>${escapeHtml(copy.nextCard)}</button>` +
          `</div>` +
          `<div style="display:flex;gap:8px">` +
          `<button type="button" class="upload-action" id="needReviewBtn">${escapeHtml(copy.reviewAgain)}</button>` +
          `<button type="button" class="primary" id="masteredBtn" style="padding:9px 15px;font-size:12px">${escapeHtml(copy.gotIt)}</button>` +
          `</div>` +
          `</div>` +
          `</div>`;

        $('#cardVoiceSlot').appendChild(
          createListenControl(() => (revealed ? `${card.q}. ${card.a}` : card.q), session.courseLang)
        );
        $('#toggleDeckMode').onclick = () => {
          gridView = true;
          paintDeck();
        };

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
      const letters = ['A', 'B', 'C', 'D'];
      let answeredCount = 0;
      let scoreCount = 0;

      body.innerHTML =
        `<div class="quiz-progress-head">` +
        `<span id="quizProgressLabel">0 / ${quiz.length}</span>` +
        `<div class="progress" style="flex:1"><i id="quizProgressBar" style="width:0%"></i></div>` +
        `</div>` +
        `<div class="quiz-stack">` +
        quiz
          .map(
            (q, i) =>
              `<div class="question studio-question" data-q="${i}">` +
              `<div class="question-head"><strong>${escapeHtml(copy.question)} ${i + 1} / ${quiz.length}</strong><span class="q-voice-slot" data-qi="${i}"></span></div>` +
              `<p class="quiz-q-text">${escapeHtml(q.q)}</p>` +
              `<div class="answers">` +
              q.opts
                .map(
                  (opt, j) =>
                    `<button type="button" class="answer studio-answer" data-correct="${j === q.correct}">` +
                    `<span class="opt-letter">${letters[j] || j + 1}</span>` +
                    `<span>${escapeHtml(opt)}</span>` +
                    `</button>`
                )
                .join('') +
              `</div></div>`
          )
          .join('') +
        `</div><div id="quizSummary"></div>`;

      body.querySelectorAll('.q-voice-slot').forEach((slot) => {
        const qi = Number(slot.dataset.qi);
        const qObj = quiz[qi];
        slot.appendChild(
          createListenControl(
            () => `${qObj.q}. ${qObj.opts.join('. ')}`,
            session.courseLang
          )
        );
      });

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

          const quote = qObj.sourceQuote || sentences[qObj.sourceIndex] || sentences[0] || '';
          const expl = qObj.explanation || quote;
          const fb = document.createElement('div');
          fb.className = 'feedback-box';
          fb.innerHTML =
            `<strong>${escapeHtml(isCorrect ? copy.correct : copy.missed)}</strong> ` +
            escapeHtml(expl) +
            (quote && expl !== quote ? `<div class="source-quote" style="margin-top:6px">“${escapeHtml(quote)}”</div>` : '');
          wrap.appendChild(fb);

          answeredCount += 1;
          $('#quizProgressLabel').textContent = `${answeredCount} / ${quiz.length}`;
          $('#quizProgressBar').style.width = `${Math.round((answeredCount / quiz.length) * 100)}%`;

          if (answeredCount === quiz.length) {
            const firstCompletion =
              session.bestQuizScore === null || session.bestQuizScore === undefined;
            session.bestQuizScore = Math.max(session.bestQuizScore || 0, scoreCount);
            persistWorkspace();
            if (firstCompletion) recordWeeklyProgress();
            renderWorkspace();

            const pct = Math.round((scoreCount / quiz.length) * 100);
            const sum = $('#quizSummary');
            sum.className = 'quiz-score-banner';
            sum.innerHTML =
              `<div><strong>${escapeHtml(copy.quizScoreTitle)} ${scoreCount} / ${quiz.length} (${pct}%)</strong></div>` +
              `<button type="button" class="upload-action" id="retryQuizBtn">${escapeHtml(copy.retryQuiz)}</button>`;
            $('#retryQuizBtn').onclick = renderQuizTab;
          }
        };
      });
    }

    function showTab(kind) {
      global.SB_VOICE.stopSpeaking();
      global.SB_VOICE.stopListening();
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
    let draftAvatar = state.user.avatarUrl || '';

    openModal(
      copy.profileTitle,
      `<form id="profileForm" class="auth-form">
        <div class="avatar-upload-row">
          <div class="avatar avatar-lg" id="profAvatarPreview"></div>
          <div class="avatar-upload-actions">
            <button type="button" class="upload-action" id="profAvatarBtn">${escapeHtml(copy.uploadAvatarBtn)}</button>
            <button type="button" class="upload-action ${draftAvatar ? '' : 'hidden'}" id="profAvatarRemove">${escapeHtml(copy.removeAvatarBtn)}</button>
            <input type="file" id="profAvatarInput" class="file-input" accept="image/*">
          </div>
        </div>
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

    const previewEl = $('#profAvatarPreview');
    renderAvatarNode(previewEl, { ...state.user, avatarUrl: draftAvatar });

    $('#profAvatarBtn').onclick = () => $('#profAvatarInput').click();
    $('#profAvatarInput').onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        draftAvatar = await global.SB_AUTH.compressImageFile(f, 200, 0.82);
        renderAvatarNode(previewEl, { ...state.user, avatarUrl: draftAvatar });
        $('#profAvatarRemove').classList.remove('hidden');
      } catch (_) {
        showToast('Invalid image file.');
      }
    };
    $('#profAvatarRemove').onclick = () => {
      draftAvatar = '';
      $('#profAvatarInput').value = '';
      renderAvatarNode(previewEl, { ...state.user, avatarUrl: '' });
      $('#profAvatarRemove').classList.add('hidden');
    };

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
        weeklyGoal: Number($('#profGoal').value),
        avatarUrl: draftAvatar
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

  /* ---------- File & Course Photo Handling ---------- */
  async function handleFileSelection(file) {
    if (!file) return;
    state.selectedFile = file;
    $('#fileTitle').textContent = file.name;
    $('#clearFile').classList.remove('hidden');
    $('#pdfPageTotal').textContent = '';

    const total = await global.SB_ENGINE.inspectPdfPageCount(file);
    if (total) {
      $('#pdfStartPage').max = String(total);
      $('#pdfEndPage').max = String(total);
      $('#pdfEndPage').value = String(Math.min(4, total));
      $('#pdfPageTotal').textContent = `(${total} pages)`;
    }
  }

  function clearSelectedFile() {
    state.selectedFile = null;
    $('#fileInput').value = '';
    $('#fileTitle').textContent = t().drop;
    $('#pdfPageTotal').textContent = '';
    $('#clearFile').classList.add('hidden');
  }

  function renderPhotoGallery() {
    const grid = $('#photoGalleryGrid');
    const hasPhotos = state.selectedPhotos.length > 0;
    $('#photoPreviewBox').classList.toggle('hidden', !hasPhotos);
    $('#clearPhotoBtn').classList.toggle('hidden', !hasPhotos);
    $('#runOcrBtn').classList.toggle('hidden', !hasPhotos);

    grid.innerHTML = '';
    state.selectedPhotos.forEach((src, index) => {
      const thumb = document.createElement('div');
      thumb.className = 'photo-thumb';

      const img = document.createElement('img');
      img.src = src;
      img.alt = `Photo ${index + 1}`;
      img.onclick = () => openLightbox(src);

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'photo-thumb-del';
      del.textContent = '×';
      del.setAttribute('aria-label', 'Remove photo');
      del.onclick = () => {
        state.selectedPhotos.splice(index, 1);
        renderPhotoGallery();
      };

      thumb.append(img, del);
      grid.appendChild(thumb);
    });
  }

  async function handlePhotoFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f && f.type.startsWith('image/'));
    if (!files.length) return;
    const remaining = Math.max(0, 6 - state.selectedPhotos.length);
    for (const file of files.slice(0, remaining)) {
      try {
        const dataUrl = await global.SB_AUTH.compressImageFile(file, 960, 0.82);
        state.selectedPhotos.push(dataUrl);
      } catch (_) {
        showToast('Could not load image.');
      }
    }
    renderPhotoGallery();
  }

  function clearSelectedPhoto() {
    state.selectedPhotos = [];
    $('#photoInput').value = '';
    renderPhotoGallery();
  }

  function updateAiStatusBadge() {
    const pill = $('#aiStatusPill');
    if (!pill) return;
    const cfg = global.SB_STORAGE.getAiConfig();
    const active = Boolean(cfg.workerUrl || cfg.apiKey);
    const copy = t();
    pill.textContent = active ? copy.aiActiveBtn : copy.aiBadgeLocal;
    pill.classList.toggle('active', active);
  }

  function openAiConfigModal() {
    if (!global.SB_AUTH.isAdmin(state.user)) return;
    const copy = t();
    const cfg = global.SB_STORAGE.getAiConfig();

    openModal(
      copy.aiModalTitle,
      `<p style="margin-top:0">${escapeHtml(copy.aiModalDesc)}</p>
      <form id="aiConfigForm" class="auth-form">
        <div class="field">
          <label for="aiWorkerUrl">${escapeHtml(copy.aiWorkerLabel)}</label>
          <input id="aiWorkerUrl" type="url" value="${escapeHtml(cfg.workerUrl || '')}" placeholder="${escapeHtml(copy.aiWorkerPh)}">
        </div>
        <div class="auth-divider">${escapeHtml(copy.aiDirectDivider)}</div>
        <div class="field-row">
          <div class="field">
            <label for="aiProviderSel">${escapeHtml(copy.aiProviderLabel)}</label>
            <select id="aiProviderSel">
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI / Groq / OpenRouter</option>
            </select>
          </div>
          <div class="field">
            <label for="aiModelInput">${escapeHtml(copy.aiModelLabel)}</label>
            <input id="aiModelInput" type="text" value="${escapeHtml(cfg.model || 'gemini-3.5-flash-lite')}">
          </div>
        </div>
        <div class="field">
          <label for="aiKeyInput">${escapeHtml(copy.aiKeyLabel)}</label>
          <input id="aiKeyInput" type="password" value="${escapeHtml(cfg.apiKey || '')}" placeholder="${escapeHtml(copy.aiKeyPh)}">
        </div>
        <div class="field" id="aiBaseUrlWrap">
          <label for="aiBaseUrlInput">${escapeHtml(copy.aiBaseUrlLabel)}</label>
          <input id="aiBaseUrlInput" type="url" value="${escapeHtml(cfg.baseUrl || '')}" placeholder="https://api.openai.com/v1">
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button type="submit" class="primary" style="flex:1">${escapeHtml(copy.aiSaveBtn)}</button>
          <button type="button" class="upload-action" id="aiClearBtn">${escapeHtml(copy.aiClearBtn)}</button>
        </div>
      </form>`
    );

    const provSel = $('#aiProviderSel');
    provSel.value = cfg.provider || 'gemini';
    const syncProviderFields = () => {
      const isOpenAi = provSel.value === 'openai';
      $('#aiBaseUrlWrap').classList.toggle('hidden', !isOpenAi);
      if (isOpenAi && $('#aiModelInput').value === 'gemini-3.5-flash-lite') {
        $('#aiModelInput').value = 'gpt-4o-mini';
      } else if (!isOpenAi && $('#aiModelInput').value === 'gpt-4o-mini') {
        $('#aiModelInput').value = 'gemini-3.5-flash-lite';
      }
    };
    provSel.onchange = syncProviderFields;
    syncProviderFields();

    $('#aiConfigForm').onsubmit = (e) => {
      e.preventDefault();
      global.SB_STORAGE.saveAiConfig({
        workerUrl: $('#aiWorkerUrl').value,
        provider: provSel.value,
        apiKey: $('#aiKeyInput').value,
        model: $('#aiModelInput').value,
        baseUrl: $('#aiBaseUrlInput').value
      });
      updateAiStatusBadge();
      closeModal();
      showToast(copy.aiSavedToast);
    };

    $('#aiClearBtn').onclick = () => {
      global.SB_STORAGE.saveAiConfig({
        workerUrl: '',
        provider: 'gemini',
        apiKey: '',
        model: 'gemini-3.5-flash-lite',
        baseUrl: ''
      });
      updateAiStatusBadge();
      closeModal();
      showToast(copy.aiClearedToast);
    };
  }

  async function handleGenerate() {
    const copy = t();
    const btn = $('#generate');
    let rawText = '';
    let titleOverride = null;
    let photos = [];

    global.SB_VOICE.stopListening();

    if (state.inputMode === 'file') {
      if (!state.selectedFile) {
        showToast(copy.chooseFileMsg);
        return;
      }
      btn.disabled = true;
      btn.textContent = copy.preparing;
      const extracted = await global.SB_ENGINE.extractFileText(state.selectedFile, {
        startPage: Number($('#pdfStartPage').value) || 1,
        endPage: Number($('#pdfEndPage').value) || 4,
        uiLang: state.lang,
        onOcrProgress: (cur, tot) => {
          btn.textContent = `${copy.pdfOcrProgress} ${cur}/${tot}…`;
        }
      });
      if (!extracted.ok) {
        btn.disabled = false;
        btn.textContent = copy.create;
        showToast(copy.pdfEmptyMsg);
        return;
      }
      rawText = extracted.text;
      titleOverride = extracted.title;
      if (Array.isArray(extracted.photos)) photos = extracted.photos;
      if (extracted.usedOcr) showToast(copy.pdfOcrDoneToast);
    } else if (state.inputMode === 'photo') {
      if (!state.selectedPhotos.length) {
        showToast(copy.choosePhotoMsg);
        return;
      }
      rawText = $('#photoNotes').value.trim();
      if (rawText.length < 50) {
        showToast(copy.minChars);
        $('#photoNotes').focus();
        return;
      }
      photos = state.selectedPhotos.slice();
      btn.disabled = true;
      btn.textContent = copy.preparing;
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

    const aiCfg = global.SB_STORAGE.getAiConfig();
    if (aiCfg.workerUrl || aiCfg.apiKey) {
      btn.textContent = copy.aiGenerating;
    }

    const result = await global.SB_ENGINE.generateStudySession({
      rawText,
      courseLang: $('#language').value,
      level: $('#level').value,
      titleOverride,
      photos,
      aiConfig: aiCfg
    });

    state.workspace.sessions.push(result.session);
    recordWeeklyProgress();
    persistWorkspace();
    renderWorkspace();

    btn.disabled = false;
    btn.textContent = copy.create;
    if (result.aiError) {
      showToast(`${copy.aiFallbackToast} (${result.aiError})`);
    } else {
      showToast(copy.readyToast);
    }
    openSession(result.session, 'summary');
  }

  /* ---------- Event Wiring ---------- */
  function bindEvents() {
    $('#langEN').onclick = () => applyLocale('en');
    $('#langFR').onclick = () => applyLocale('fr');
    $('#helpBtn').onclick = () => openModal(t().help, t().how);
    $('#closeModal').onclick = closeModal;
    $('#modalBack').onclick = (e) => {
      if (e.target === $('#modalBack')) closeModal();
    };
    $('#closeLightbox').onclick = closeLightbox;
    $('#lightboxBack').onclick = (e) => {
      if (e.target === $('#lightboxBack')) closeLightbox();
    };
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeLightbox();
        closeModal();
        $('#userDropdown').classList.add('hidden');
      }
    });

    // Auth events
    $('#tabSignup').onclick = () => setAuthMode('signup');
    $('#tabSignin').onclick = () => setAuthMode('signin');
    $('#googleAuthBtn').onclick = openGoogleAuthModal;
    $('#pwToggle').onclick = () => {
      const pw = $('#authPassword');
      const nextType = pw.type === 'password' ? 'text' : 'password';
      pw.type = nextType;
      $('#pwToggle').textContent = nextType === 'password' ? t().showPw : t().hidePw;
    };

    $('#signupAvatarBtn').onclick = () => $('#signupAvatarInput').click();
    $('#signupAvatarInput').onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        state.signupAvatarUrl = await global.SB_AUTH.compressImageFile(f, 200, 0.82);
        renderAvatarNode($('#signupAvatarPreview'), { name: $('#authName').value || 'U', avatarUrl: state.signupAvatarUrl });
        $('#signupAvatarRemove').classList.remove('hidden');
      } catch (_) {
        showToast('Invalid image file.');
      }
    };
    $('#signupAvatarRemove').onclick = () => {
      state.signupAvatarUrl = '';
      $('#signupAvatarInput').value = '';
      renderAvatarNode($('#signupAvatarPreview'), { name: $('#authName').value || '?', avatarUrl: '' });
      $('#signupAvatarRemove').classList.add('hidden');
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
            weeklyGoal: $('#authGoal').value,
            avatarUrl: state.signupAvatarUrl
          },
          t()
        );
        if (!res.ok) {
          showAuthError(res.error);
          return;
        }
        state.signupAvatarUrl = '';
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
    $('#menuAiBtn').onclick = () => {
      $('#userDropdown').classList.add('hidden');
      openAiConfigModal();
    };
    $('#menuAdminBtn').onclick = () => {
      $('#userDropdown').classList.add('hidden');
      setActiveNav('admin');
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

    // Input source tabs & voice dictation
    $('#textTab').onclick = () => setInputMode('text');
    $('#pdfTab').onclick = () => setInputMode('file');
    $('#photoTab').onclick = () => setInputMode('photo');
    $('#courseText').addEventListener('input', updateCharCounter);
    $('#dictateCourseBtn').onclick = () =>
      toggleDictationForTextarea(
        $('#courseText'),
        $('#dictateCourseBtn'),
        t().dictateStart,
        $('#language').value
      );

    // File upload
    $('#chooseFile').onclick = () => $('#fileInput').click();
    $('#clearFile').onclick = clearSelectedFile;
    $('#fileInput').onchange = (e) => {
      if (e.target.files[0]) handleFileSelection(e.target.files[0]);
    };
    const dropZone = $('#pdfDropZone');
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

    // Course photo upload, paste & OCR
    $('#choosePhotoBtn').onclick = () => $('#photoInput').click();
    $('#clearPhotoBtn').onclick = clearSelectedPhoto;
    $('#photoInput').onchange = (e) => {
      if (e.target.files && e.target.files.length) handlePhotoFiles(e.target.files);
    };
    const photoZone = $('#photoDropZone');
    ['dragenter', 'dragover'].forEach((evt) => {
      photoZone.addEventListener(evt, (e) => {
        e.preventDefault();
        photoZone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      photoZone.addEventListener(evt, (e) => {
        e.preventDefault();
        photoZone.classList.remove('dragover');
      });
    });
    photoZone.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files.length) {
        handlePhotoFiles(e.dataTransfer.files);
      }
    });
    $('#heroSection').addEventListener('paste', (e) => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      const imgFiles = [];
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) imgFiles.push(f);
        }
      }
      if (imgFiles.length) {
        setInputMode('photo');
        handlePhotoFiles(imgFiles);
      }
    });
    $('#runOcrBtn').onclick = async () => {
      if (!state.selectedPhotos.length) return;
      const copy = t();
      const ocrBtn = $('#runOcrBtn');
      ocrBtn.disabled = true;
      ocrBtn.textContent = copy.ocrRunning;
      const chunks = [];
      for (let i = 0; i < state.selectedPhotos.length; i++) {
        const res = await global.SB_ENGINE.extractImageText(state.selectedPhotos[i], state.lang);
        if (res.ok && res.text) chunks.push(res.text);
      }
      ocrBtn.disabled = false;
      ocrBtn.textContent = copy.ocrBtn;
      if (chunks.length) {
        $('#photoNotes').value = chunks.join('\n\n');
        showToast(copy.ocrDone);
      } else {
        showToast(copy.ocrFail);
      }
    };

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
