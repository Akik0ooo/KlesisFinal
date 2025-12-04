(function (global) {
  "use strict";

  const STORAGE_PREFIX = "klesis_v1";
  const KEY_USERS = `${STORAGE_PREFIX}_users`;
  const KEY_CURRENT_USER = `${STORAGE_PREFIX}_current_user`;
  const KEY_SESSION_USER = `${STORAGE_PREFIX}_session_user`;
  const KEY_TEST_PROGRESS = `${STORAGE_PREFIX}_test_progress`;
  const TEST_RETENTION_DAYS = 7;
  const TEST_RETENTION_MS = TEST_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  const KEY_FORUM_THREADS = `${STORAGE_PREFIX}_forum_threads`;

  const defaultThreads = [
    {
      id: "thread-onboarding",
      title: "Primeros pasos en orientación vocacional",
      author: "Equipo Klesis",
      segment: "adult",
      tags: ["orientación", "perfil"],
      createdAt: new Date().toISOString(),
      replies: 5,
      excerpt:
        "Comparte tus metas profesionales o cuenta cómo acompañas a menores en su proceso.",
    },
  ];

  async function hashPassword(plainText) {
    const encoder = new TextEncoder();
    const data = encoder.encode(String(plainText ?? ""));
    const digest = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(digest));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function withUserDefaults(user) {
    if (!user) {
      return user;
    }
    const normalized = { ...user };
    normalized.avatarUrl = normalized.avatarUrl ?? null;
    normalized.favoriteCareers = Array.isArray(normalized.favoriteCareers) ? normalized.favoriteCareers : [];
    normalized.followingIds = Array.isArray(normalized.followingIds) ? normalized.followingIds : [];
    normalized.recommendedCareers = Array.isArray(normalized.recommendedCareers) ? normalized.recommendedCareers : [];
    normalized.careerComparisons = Array.isArray(normalized.careerComparisons) ? normalized.careerComparisons : [];
    normalized.interestProfile = normalized.interestProfile ?? null;
    normalized.updatedAt = normalized.updatedAt ?? normalized.createdAt ?? null;
    return normalized;
  }

  function sanitizeUser(user) {
    if (!user) {
      return null;
    }
    const { passwordHash: _hidden, ...publicProfile } = user;
    return publicProfile;
  }

  function loadUsers() {
    try {
      const raw = localStorage.getItem(KEY_USERS);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.map((candidate) => withUserDefaults(candidate));
    } catch (error) {
      console.error("KlesisStorage.loadUsers", error);
      return [];
    }
  }

  function saveUsers(users) {
    localStorage.setItem(KEY_USERS, JSON.stringify(users));
  }

  function loadCurrentUser() {
    try {
      const raw = localStorage.getItem(KEY_CURRENT_USER);
      if (!raw) {
        return null;
      }
      return JSON.parse(raw);
    } catch (error) {
      console.error("KlesisStorage.loadCurrentUser", error);
      return null;
    }
  }

  function saveCurrentUser(user) {
    if (!user) {
      localStorage.removeItem(KEY_CURRENT_USER);
      return;
    }
    localStorage.setItem(KEY_CURRENT_USER, JSON.stringify(user));
  }

  function loadSessionUser() {
    try {
      const raw = sessionStorage.getItem(KEY_SESSION_USER);
      if (!raw) {
        return null;
      }
      return JSON.parse(raw);
    } catch (error) {
      console.error("KlesisStorage.loadSessionUser", error);
      return null;
    }
  }

  function saveSessionUser(user) {
    if (!user) {
      sessionStorage.removeItem(KEY_SESSION_USER);
      return;
    }
    sessionStorage.setItem(KEY_SESSION_USER, JSON.stringify(user));
  }

  function loadActiveUser() {
    return loadSessionUser() ?? loadCurrentUser();
  }

  function loadTestProgress(userId) {
    if (!userId) {
      return [];
    }
    try {
      const payload = readProgressPayload();
      const record = payload[userId];
      if (!record || !Array.isArray(record.entries)) {
        return [];
      }
      const { entries, changed } = pruneExpiredEntries(record.entries);
      if (changed) {
        payload[userId] = entries.length
          ? { entries, updatedAt: new Date().toISOString() }
          : undefined;
        persistProgressPayload(payload);
      }
      return [...entries].sort((a, b) => {
        const left = new Date(a.updatedAt || 0).getTime();
        const right = new Date(b.updatedAt || 0).getTime();
        return right - left;
      });
    } catch (error) {
      console.error("KlesisStorage.loadTestProgress", error);
      return [];
    }
  }

  function saveTestProgress(userId, entry) {
    if (!userId) {
      return;
    }
    const normalized = normalizeTestEntry(entry);
    if (!normalized) {
      return;
    }

    const payload = readProgressPayload();
    const record = payload[userId] && typeof payload[userId] === "object"
      ? payload[userId]
      : { entries: [], updatedAt: null };

    const entries = Array.isArray(record.entries) ? [...record.entries] : [];
    const index = entries.findIndex((candidate) => candidate && candidate.id === normalized.id);
    if (index >= 0) {
      entries[index] = { ...entries[index], ...normalized };
    } else {
      entries.push(normalized);
    }

    const { entries: cleaned } = pruneExpiredEntries(entries);

    payload[userId] = {
      entries: cleaned,
      updatedAt: normalized.updatedAt
    };
    persistProgressPayload(payload);
  }

  function removeTestProgress(userId, testId) {
    if (!userId) {
      return;
    }
    try {
      const payload = readProgressPayload();
      if (!payload[userId]) {
        return;
      }

      if (!testId) {
        delete payload[userId];
        persistProgressPayload(payload);
        return;
      }

      const record = payload[userId];
      const entries = Array.isArray(record?.entries)
        ? record.entries.filter((item) => item?.id !== testId)
        : [];

      if (!entries.length) {
        delete payload[userId];
      } else {
        payload[userId] = {
          entries,
          updatedAt: new Date().toISOString()
        };
      }
      persistProgressPayload(payload);
    } catch (error) {
      console.error("KlesisStorage.removeTestProgress", error);
    }
  }

  function readProgressPayload() {
    try {
      const raw = localStorage.getItem(KEY_TEST_PROGRESS);
      if (!raw) {
        return {};
      }
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      console.error("KlesisStorage.readProgressPayload", error);
      return {};
    }
  }

  function persistProgressPayload(payload) {
    const keys = Object.keys(payload).filter((key) => payload[key]);
    if (!keys.length) {
      localStorage.removeItem(KEY_TEST_PROGRESS);
      return;
    }
    const compact = keys.reduce((acc, key) => {
      if (payload[key]) {
        acc[key] = payload[key];
      }
      return acc;
    }, {});
    localStorage.setItem(KEY_TEST_PROGRESS, JSON.stringify(compact));
  }

  function normalizeTestEntry(entry) {
    if (!entry || !entry.id) {
      return null;
    }
    const nowIso = new Date().toISOString();
    const status = entry.status || "paused";
    const expiresAt = entry.expiresAt === null
      ? null
      : entry.expiresAt
        || (status === "paused"
          ? new Date(Date.now() + TEST_RETENTION_MS).toISOString()
          : null);
    return {
      id: entry.id,
      title: entry.title || "Test guardado",
      type: entry.type || "quiz",
      status,
      progress: entry.progress || {},
      result: entry.result || null,
      startedAt: entry.startedAt || entry.updatedAt || nowIso,
      updatedAt: entry.updatedAt || nowIso,
      expiresAt
    };
  }

  function pruneExpiredEntries(entries) {
    if (!Array.isArray(entries) || !entries.length) {
      return { entries: [], changed: false };
    }
    const now = Date.now();
    let changed = false;
    const filtered = entries
      .map((entry) => normalizeTestEntry(entry))
      .filter((entry) => {
        if (!entry) {
          changed = true;
          return false;
        }
        if (!entry.expiresAt) {
          return true;
        }
        const expiryTime = new Date(entry.expiresAt).getTime();
        if (Number.isNaN(expiryTime)) {
          changed = true;
          return false;
        }
        if (expiryTime < now) {
          changed = true;
          return false;
        }
        return true;
      });
    return { entries: filtered, changed };
  }

  function loadThreads() {
    try {
      const raw = localStorage.getItem(KEY_FORUM_THREADS);
      if (!raw) {
        localStorage.setItem(KEY_FORUM_THREADS, JSON.stringify(defaultThreads));
        return [...defaultThreads];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [...defaultThreads];
    } catch (error) {
      console.error("KlesisStorage.loadThreads", error);
      return [...defaultThreads];
    }
  }

  function saveThreads(threads) {
    localStorage.setItem(KEY_FORUM_THREADS, JSON.stringify(threads));
  }

  function generateId() {
    return crypto.randomUUID();
  }

  function sanitize(value) {
    return String(value ?? "").trim();
  }

  function upsertUser(updatedUser) {
    const users = loadUsers();
    const index = users.findIndex((user) => user.id === updatedUser.id);
    const normalized = withUserDefaults(updatedUser);
    if (index >= 0) {
      users[index] = normalized;
    } else {
      users.push(normalized);
    }
    saveUsers(users);
  }

  function deleteUser(userId) {
    if (!userId) {
      return false;
    }

    const users = loadUsers();
    const filtered = users.filter((user) => user.id !== userId);
    if (filtered.length === users.length) {
      return false;
    }

    const sanitized = filtered.map((user) => {
      const copy = { ...user };
      if (Array.isArray(copy.followingIds)) {
        copy.followingIds = copy.followingIds.filter((id) => id !== userId);
      }
      return withUserDefaults(copy);
    });

    saveUsers(sanitized);

    const current = loadCurrentUser();
    if (current?.id === userId) {
      saveCurrentUser(null);
    }

    const session = loadSessionUser();
    if (session?.id === userId) {
      saveSessionUser(null);
    }

    removeTestProgress(userId);
    return true;
  }

  function findUserById(userId) {
    if (!userId) {
      return null;
    }
    const users = loadUsers();
    return users.find((user) => user.id === userId) ?? null;
  }

  function syncActiveUser(user) {
    if (!user) {
      return;
    }
    const publicProfile = sanitizeUser(user);
    const persisted = loadCurrentUser();
    if (persisted?.id === user.id) {
      saveCurrentUser(publicProfile);
    }
    const session = loadSessionUser();
    if (session?.id === user.id) {
      saveSessionUser(publicProfile);
    }
  }

  global.KlesisStorage = Object.freeze({
    hashPassword,
    loadUsers,
    saveUsers,
    findUserById,
    loadCurrentUser,
    saveCurrentUser,
    loadSessionUser,
    saveSessionUser,
    loadActiveUser,
    loadTestProgress,
    saveTestProgress,
    removeTestProgress,
    loadThreads,
    saveThreads,
    generateId,
    sanitize,
    upsertUser,
    deleteUser,
    sanitizeUser,
    syncActiveUser,
    withUserDefaults,
  });
})(window);
