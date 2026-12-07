(function (global) {
  'use strict';

  const ADMIN_EMAIL = 'biahoujunior@gmail.com';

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
        // Fall through to deterministic fallback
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

  function isAdmin(user) {
    return Boolean(user && String(user.email || '').trim().toLowerCase() === ADMIN_EMAIL);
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

  function compressImageFile(file, maxSize = 220, quality = 0.82) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('invalid_image'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => reject(new Error('img_decode_error'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('file_read_error'));
      reader.readAsDataURL(file);
    });
  }

  function getCurrentUser() {
    const activeId = global.SB_STORAGE.getActiveUserId();
    if (!activeId) return null;
    const users = global.SB_STORAGE.getUsers();
    return users.find((u) => u.id === activeId) || null;
  }

  async function register({ name, email, password, level, weeklyGoal, avatarUrl }, t) {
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
      authProvider: 'email',
      role: cleanEmail === ADMIN_EMAIL ? 'admin' : 'student',
      level: level || 'high',
      weeklyGoal: Number(weeklyGoal) || 5,
      avatarUrl: avatarUrl || '',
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
    if (!user || user.authProvider === 'google' && !user.passwordHash) {
      return { ok: false, error: t.errInvalidLogin };
    }

    const check = await hashSecret(rawPw, user.salt);
    if (check !== user.passwordHash) {
      return { ok: false, error: t.errInvalidLogin };
    }

    if (cleanEmail === ADMIN_EMAIL && user.role !== 'admin') {
      user.role = 'admin';
      global.SB_STORAGE.saveUsers(users);
    }

    global.SB_STORAGE.setActiveUserId(user.id);
    return { ok: true, user };
  }

  function signInWithGoogleProfile({ name, email, avatarUrl, level, weeklyGoal }, t) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim() || cleanEmail.split('@')[0];

    if (!isValidEmail(cleanEmail)) {
      return { ok: false, error: t.errEmail };
    }

    const users = global.SB_STORAGE.getUsers();
    let user = users.find((u) => u.email === cleanEmail);

    if (user) {
      user.name = cleanName || user.name;
      if (avatarUrl) user.avatarUrl = avatarUrl;
      user.role = cleanEmail === ADMIN_EMAIL ? 'admin' : user.role || 'student';
      user.authProvider = user.authProvider === 'email' ? 'email+google' : 'google';
      global.SB_STORAGE.saveUsers(users);
    } else {
      user = {
        id: makeId('usr'),
        name: cleanName,
        email: cleanEmail,
        salt: makeId('g'),
        passwordHash: '',
        authProvider: 'google',
        role: cleanEmail === ADMIN_EMAIL ? 'admin' : 'student',
        level: level || 'high',
        weeklyGoal: Number(weeklyGoal) || 5,
        avatarUrl: avatarUrl || '',
        isDemo: false,
        createdAt: new Date().toISOString()
      };
      users.push(user);
      global.SB_STORAGE.saveUsers(users);
    }

    global.SB_STORAGE.setActiveUserId(user.id);
    return { ok: true, user };
  }

  function decodeGoogleJwt(token) {
    const parts = String(token || '').split('.');
    if (parts.length < 2) return null;
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(b64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  }

  let gisLoadPromise = null;
  function loadGoogleIdentity() {
    if (global.google && global.google.accounts && global.google.accounts.id) {
      return Promise.resolve(global.google);
    }
    if (gisLoadPromise) return gisLoadPromise;
    gisLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.defer = true;
      s.onload = () => resolve(global.google);
      s.onerror = () => reject(new Error('gis_load_failed'));
      document.head.appendChild(s);
    });
    return gisLoadPromise;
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
        authProvider: 'demo',
        role: 'student',
        level: 'high',
        weeklyGoal: 5,
        avatarUrl: '',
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
      weeklyGoal: Number(patch.weeklyGoal) || users[idx].weeklyGoal,
      avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : users[idx].avatarUrl
    };
    global.SB_STORAGE.saveUsers(users);
    return users[idx];
  }

  function deleteUserById(userId) {
    const users = global.SB_STORAGE.getUsers();
    const target = users.find((u) => u.id === userId);
    if (!target || isAdmin(target)) return false;
    const next = users.filter((u) => u.id !== userId);
    global.SB_STORAGE.saveUsers(next);
    global.SB_STORAGE.deleteWorkspace(userId);
    return true;
  }

  function logout() {
    global.SB_STORAGE.setActiveUserId(null);
  }

  global.SB_AUTH = {
    ADMIN_EMAIL,
    isAdmin,
    getCurrentUser,
    getFirstName,
    getInitials,
    compressImageFile,
    register,
    login,
    signInWithGoogleProfile,
    decodeGoogleJwt,
    loadGoogleIdentity,
    enterDemoMode,
    updateProfile,
    deleteUserById,
    logout
  };
})(window);
