(function (global) {
  'use strict';

  const KEYS = {
    USERS: 'sb_users_v1',
    ACTIVE_USER: 'sb_active_user_v1',
    LANG: 'sb_ui_lang_v1',
    ADMIN_CONFIG: 'sb_admin_config_v1',
    AI_CONFIG: 'sb_ai_config_v1',
    WORKSPACE_PREFIX: 'sb_workspace_v1_'
  };

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function currentWeekKey() {
    const now = new Date();
    const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
    return d.getUTCFullYear() + '-W' + String(weekNo).padStart(2, '0');
  }

  function getLang() {
    try {
      const saved = localStorage.getItem(KEYS.LANG);
      if (saved === 'en' || saved === 'fr') return saved;
      return (navigator.language || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
    } catch (_) {
      return 'en';
    }
  }

  function setLang(lang) {
    try {
      localStorage.setItem(KEYS.LANG, lang);
    } catch (_) {
      // Ignore storage failures
    }
  }

  function getUsers() {
    return readJSON(KEYS.USERS, []);
  }

  function saveUsers(users) {
    return writeJSON(KEYS.USERS, users);
  }

  function getActiveUserId() {
    try {
      return localStorage.getItem(KEYS.ACTIVE_USER);
    } catch (_) {
      return null;
    }
  }

  function setActiveUserId(id) {
    try {
      if (id) localStorage.setItem(KEYS.ACTIVE_USER, id);
      else localStorage.removeItem(KEYS.ACTIVE_USER);
    } catch (_) {
      // Ignore
    }
  }

  const DEFAULT_GOOGLE_CLIENT_ID =
    '748508973973-qnbq8u0s92rsa98fv4vkparfank9hu18.apps.googleusercontent.com';
  const DEFAULT_WORKER_URL = 'https://studybuddy-ia.mariejunior564.workers.dev';

  function getAdminConfig() {
    const def = {
      announcement: '',
      googleClientId: DEFAULT_GOOGLE_CLIENT_ID,
      workerUrl: DEFAULT_WORKER_URL
    };
    const data = readJSON(KEYS.ADMIN_CONFIG, def);
    const storedClientId =
      typeof data.googleClientId === 'string' ? data.googleClientId.trim() : '';
    const storedWorkerUrl =
      typeof data.workerUrl === 'string' ? data.workerUrl.trim() : '';
    return {
      announcement: typeof data.announcement === 'string' ? data.announcement : '',
      googleClientId: storedClientId || DEFAULT_GOOGLE_CLIENT_ID,
      workerUrl: storedWorkerUrl || DEFAULT_WORKER_URL
    };
  }

  function saveAdminConfig(cfg) {
    return writeJSON(KEYS.ADMIN_CONFIG, {
      announcement: String(cfg.announcement || '').trim(),
      googleClientId: String(cfg.googleClientId || '').trim(),
      workerUrl: String(cfg.workerUrl || '').trim()
    });
  }

  function getAiConfig() {
    const adminCfg = getAdminConfig();
    const def = {
      workerUrl: adminCfg.workerUrl || DEFAULT_WORKER_URL,
      provider: 'gemini',
      apiKey: '',
      model: 'gemini-3.5-flash-lite',
      baseUrl: ''
    };
    const data = readJSON(KEYS.AI_CONFIG, def);
    const userWorker = typeof data.workerUrl === 'string' ? data.workerUrl.trim() : '';
    return {
      workerUrl: userWorker || adminCfg.workerUrl || DEFAULT_WORKER_URL,
      provider: data.provider === 'openai' ? 'openai' : 'gemini',
      apiKey: typeof data.apiKey === 'string' ? data.apiKey.trim() : '',
      model: typeof data.model === 'string' && data.model.trim()
        ? data.model.trim()
        : (data.provider === 'openai' ? 'gpt-4o-mini' : 'gemini-3.5-flash-lite'),
      baseUrl: typeof data.baseUrl === 'string' ? data.baseUrl.trim() : ''
    };
  }

  function saveAiConfig(cfg) {
    return writeJSON(KEYS.AI_CONFIG, {
      workerUrl: String(cfg.workerUrl || '').trim(),
      provider: cfg.provider === 'openai' ? 'openai' : 'gemini',
      apiKey: String(cfg.apiKey || '').trim(),
      model: String(cfg.model || '').trim(),
      baseUrl: String(cfg.baseUrl || '').trim()
    });
  }

  function getWorkspace(userId) {
    const empty = {
      sessions: [],
      reviews: [],
      weekly: { weekKey: currentWeekKey(), count: 0 }
    };
    if (!userId) return empty;
    const data = readJSON(KEYS.WORKSPACE_PREFIX + userId, empty);
    const weekKey = currentWeekKey();
    if (!data.weekly || data.weekly.weekKey !== weekKey) {
      data.weekly = { weekKey, count: 0 };
    }
    if (!Array.isArray(data.sessions)) data.sessions = [];
    if (!Array.isArray(data.reviews)) data.reviews = [];
    return data;
  }

  function saveWorkspace(userId, workspace) {
    if (!userId) return false;
    return writeJSON(KEYS.WORKSPACE_PREFIX + userId, workspace);
  }

  function deleteWorkspace(userId) {
    try {
      localStorage.removeItem(KEYS.WORKSPACE_PREFIX + userId);
    } catch (_) {
      // Ignore
    }
  }

  global.SB_STORAGE = {
    currentWeekKey,
    getLang,
    setLang,
    getUsers,
    saveUsers,
    getActiveUserId,
    setActiveUserId,
    getAdminConfig,
    saveAdminConfig,
    getAiConfig,
    saveAiConfig,
    getWorkspace,
    saveWorkspace,
    deleteWorkspace
  };
})(window);
