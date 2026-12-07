(function (global) {
  'use strict';

  async function hashSecret(secret, salt) {
    const input = salt + ':' + secret;
    if (global.crypto && global.crypto.subtle) {
      try {
        const enc = new TextEncoder().encode(input);
        const buf = await global.crypto.subtle.digest('SHA-256', enc);
        return Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      } catch (_) {
        // Fall through to deterministic fallback for file:// contexts
      }
    }
    let h = 2166136261;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'fb_' + (h >>> 0).toString(16);
  }

  function makeId(prefix) {
    return (
      prefix +
      '_' +
      Date.now().toString(36) +
      '_' +
      Math.random().toString(36).slice(2, 8)
    );
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  }

  function getFirstName(user) {
    if (!user || !user.name) return '';
    return user.name.trim().split(/\s+/)[0];
  }

  function getInitials(user) {
    if (!user || !user.name) return '?';
    const parts = user.name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getCurrentUser() {
    const activeId = global.SB_STORAGE.getActiveUserId();
    if (!activeId) return null;
    const users = global.SB_STORAGE.getUsers();
    return users.find((u) => u.id === activeId) || null;
  }

  async function register({ name, email, password, level, weeklyGoal }, t) {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPw = String(password || '');

    if (cleanName.length < 2) return { ok: false, error: t.errName };
    if (!isValidEmail(cleanEmail)) return { ok: false, error: t.errEmail };
    if (rawPw.length < 6) return { ok: false, error: t.errPassword };

    const users = global.SB_STORAGE.getUsers();
    if (users.some((u) => u.email === cleanEmail)) {
      return { ok: false, error: t.errEmailExists };
    }

    const salt = makeId('s');
    const passwordHash = await hashSecret(rawPw, salt);
    const user = {
      id: makeId('usr'),
      name: cleanName,
      email: cleanEmail,
      salt,
      passwordHash,
      level: level || 'high',
      weeklyGoal: Number(weeklyGoal) || 5,
      isDemo: false,
      createdAt: new Date().toISOString()
    };

    users.push(user);
    global.SB_STORAGE.saveUsers(users);
    global.SB_STORAGE.setActiveUserId(user.id);
    return { ok: true, user };
  }

  async function login({ email, password }, t) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPw = String(password || '');
    if (!isValidEmail(cleanEmail) || !rawPw) {
      return { ok: false, error: t.errInvalidLogin };
    }

    const users = global.SB_STORAGE.getUsers();
    const user = users.find((u) => u.email === cleanEmail);
    if (!user) return { ok: false, error: t.errInvalidLogin };

    const check = await hashSecret(rawPw, user.salt);
    if (check !== user.passwordHash) {
      return { ok: false, error: t.errInvalidLogin };
    }

    global.SB_STORAGE.setActiveUserId(user.id);
    return { ok: true, user };
  }

  function enterDemoMode(lang) {
    const users = global.SB_STORAGE.getUsers();
    let demo = users.find((u) => u.id === 'usr_demo');
    if (!demo) {
      demo = {
        id: 'usr_demo',
        name: lang === 'fr' ? 'Camille Demo' : 'Alex Demo',
        email: 'demo@studybuddy.local',
        salt: 'demo',
        passwordHash: 'demo',
        level: 'high',
        weeklyGoal: 5,
        isDemo: true,
        createdAt: new Date().toISOString()
      };
      users.push(demo);
      global.SB_STORAGE.saveUsers(users);
    }

    const ws = global.SB_STORAGE.getWorkspace(demo.id);
    if (!ws.sessions.length && global.SB_ENGINE) {
      const sample = global.SB_ENGINE.SAMPLES[lang === 'fr' ? 0 : 3];
      ws.sessions.push(
        global.SB_ENGINE.buildStudySession({
          rawText: sample.body,
          courseLang: sample.courseLang,
          level: 'high',
          titleOverride: sample.title
        })
      );
      ws.weekly.count = 1;
      global.SB_STORAGE.saveWorkspace(demo.id, ws);
    }

    global.SB_STORAGE.setActiveUserId(demo.id);
    return demo;
  }

  function updateProfile(userId, patch) {
    const users = global.SB_STORAGE.getUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;
    users[idx] = {
      ...users[idx],
      name: patch.name ? String(patch.name).trim() : users[idx].name,
      level: patch.level || users[idx].level,
      weeklyGoal: Number(patch.weeklyGoal) || users[idx].weeklyGoal
    };
    global.SB_STORAGE.saveUsers(users);
    return users[idx];
  }

  function logout() {
    global.SB_STORAGE.setActiveUserId(null);
  }

  global.SB_AUTH = {
    getCurrentUser,
    getFirstName,
    getInitials,
    register,
    login,
    enterDemoMode,
    updateProfile,
    logout
  };
})(window);
