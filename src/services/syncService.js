import { getApps, initializeApp } from 'firebase/app';
import {
  get,
  getDatabase,
  onDisconnect,
  onValue,
  ref,
  runTransaction,
  set,
  update,
} from 'firebase/database';
import { generatePlayerId, generateRoomCode } from '../utils/nickname';
import { getRandomPrompt } from '../data/sketchPrompts';
import { DIFFICULTIES, MAX_STRIKES } from '../games/bomb/bombEngine';

export const MAX_PLAYERS = 2;

const ROOM_STORAGE_PREFIX = 'duoplay_room_';
const CHANNEL_PREFIX = 'duoplay_channel_';
const IDENTITY_STORAGE_KEY = 'duoplay_session_player';

// --- Mode Detection & Lazy Firebase Init ---

export function isLocalMode() {
  return !Boolean(import.meta.env.VITE_FIREBASE_DATABASE_URL?.trim());
}

let firebaseDb = null;

function getFirebaseDb() {
  if (isLocalMode()) return null;
  if (firebaseDb) return firebaseDb;

  const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  };

  const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  firebaseDb = getDatabase(app);
  return firebaseDb;
}

/**
 * Identity storage strategy:
 * - Local dual-tab mode (`sessionStorage`): two browser tabs on one machine simulate
 *   two distinct players without colliding, while F5 preserves the tab session.
 * - Firebase cloud mode (`localStorage`): mobile browsers retain the exact same
 *   `playerId` across background kills or accidental tab closes when reopening `?room=XXXX`.
 */
function getIdentityStorage() {
  return isLocalMode() ? window.sessionStorage : window.localStorage;
}

export function getStoredIdentity() {
  try {
    const raw = getIdentityStorage().getItem(IDENTITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id) {
      return parsed;
    }
  } catch {
    // Ignore malformed storage payload
  }
  return null;
}

export function saveStoredIdentity(identity) {
  try {
    getIdentityStorage().setItem(IDENTITY_STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // Ignore storage quota errors
  }
}

export function ensurePlayerIdentity(preferredName) {
  const existing = getStoredIdentity();
  const cleanName = (preferredName || '').trim();
  if (existing) {
    const updated = {
      ...existing,
      name: cleanName || existing.name || '神秘玩家',
    };
    saveStoredIdentity(updated);
    return updated;
  }
  const created = {
    id: generatePlayerId(),
    name: cleanName || '神秘玩家',
  };
  saveStoredIdentity(created);
  return created;
}

// --- Shared Initializers & Normalization ---

function cloneRoom(room) {
  return JSON.parse(JSON.stringify(room));
}

function sanitizeForFirebase(data) {
  return JSON.parse(JSON.stringify(data));
}

function normalizeArray(val) {
  if (Array.isArray(val)) return val;
  if (val && typeof val === 'object') return Object.values(val);
  return [];
}

function normalizeBombModule(mod) {
  if (!mod || typeof mod !== 'object') return mod;
  const base = { ...mod };
  if (base.type === 'wires') {
    base.wires = normalizeArray(base.wires);
    base.cutIndices = normalizeArray(base.cutIndices);
  } else if (base.type === 'symbols') {
    base.keys = normalizeArray(base.keys);
    base.pressedIds = normalizeArray(base.pressedIds);
  } else if (base.type === 'memory') {
    base.stages = normalizeArray(base.stages).map((st) => ({
      ...st,
      labels: normalizeArray(st?.labels),
    }));
    base.history = normalizeArray(base.history);
  } else if (base.type === 'simon') {
    base.sequence = normalizeArray(base.sequence);
  } else if (base.type === 'password') {
    base.columns = normalizeArray(base.columns).map((col) => normalizeArray(col));
    base.indices = normalizeArray(base.indices);
  }
  return base;
}

function normalizeRoom(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const room = { ...raw };
  room.players = room.players || {};

  if (room.sketch) {
    room.sketch = {
      ...room.sketch,
      submissions: {
        top: {
          submitted: false,
          imageData: null,
          seamStrip: null,
          submittedAt: null,
          ...(room.sketch.submissions?.top || {}),
        },
        bottom: {
          submitted: false,
          imageData: null,
          seamStrip: null,
          submittedAt: null,
          ...(room.sketch.submissions?.bottom || {}),
        },
      },
    };
  }

  if (room.bomb) {
    const rawBoards = room.bomb.boards || {};
    const normalizedBoards = {};
    for (const [pid, board] of Object.entries(rawBoards)) {
      if (!board) continue;
      normalizedBoards[pid] = {
        ...board,
        modules: normalizeArray(board.modules).map(normalizeBombModule),
      };
    }
    room.bomb = {
      ...room.bomb,
      boards: normalizedBoards,
    };
  }

  return room;
}

export function createInitialSketchState(topPlayerId, bottomPlayerId, round = 1, previousPrompt = '') {
  return {
    round,
    phase: 'setup', // 'setup' | 'drawing' | 'revealing' | 'result'
    mode: 'sync', // 'sync' | 'relay'
    prompt: getRandomPrompt(previousPrompt),
    topPlayerId: topPlayerId || null,
    bottomPlayerId: bottomPlayerId || null,
    submissions: {
      top: {
        playerId: topPlayerId || null,
        submitted: false,
        imageData: null,
        seamStrip: null,
        submittedAt: null,
      },
      bottom: {
        playerId: bottomPlayerId || null,
        submitted: false,
        imageData: null,
        seamStrip: null,
        submittedAt: null,
      },
    },
    revealStartAt: null,
  };
}

export function createInitialBombState(difficulty = 'easy', round = 1) {
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.easy;
  return {
    round,
    phase: 'setup', // 'setup' | 'playing' | 'result'
    difficulty: diff.id,
    baseRemainingSec: diff.durationSec,
    timerUpdatedAt: null,
    strikes: 0,
    maxStrikes: MAX_STRIKES,
    boards: {},
    outcome: null, // 'defused' | 'exploded'
    explodedReason: null, // 'strikes' | 'timeout'
    explodedModule: null,
    explodedByPlayerId: null,
    finalRemainingSec: null,
    lastEvent: null,
  };
}

// --- Local BroadcastChannel + localStorage Adapter ---

function getRoomKey(roomId) {
  return `${ROOM_STORAGE_PREFIX}${roomId}`;
}

function safeParseRoom(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function getLocalRoomSync(roomId) {
  if (!roomId) return null;
  return safeParseRoom(window.localStorage.getItem(getRoomKey(roomId)));
}

const roomSubscribers = new Map();
const roomChannels = new Map();

function getOrCreateChannel(roomId) {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!roomChannels.has(roomId)) {
    const ch = new BroadcastChannel(`${CHANNEL_PREFIX}${roomId}`);
    ch.onmessage = (event) => {
      const data = event.data;
      if (!data) return;
      const listeners = roomSubscribers.get(roomId);
      if (!listeners) return;
      if (data.type === 'ROOM_UPDATED' && data.room) {
        listeners.forEach((cb) => cb.onRoomUpdate?.(data.room));
      } else if (data.type === 'EMOJI' && data.payload) {
        listeners.forEach((cb) => cb.onEmoji?.(data.payload));
      }
    };
    roomChannels.set(roomId, ch);
  }
  return roomChannels.get(roomId);
}

function notifyInTab(roomId, eventType, payload) {
  const listeners = roomSubscribers.get(roomId);
  if (!listeners) return;
  listeners.forEach((cb) => {
    if (eventType === 'ROOM_UPDATED') {
      cb.onRoomUpdate?.(payload);
    } else if (eventType === 'EMOJI') {
      cb.onEmoji?.(payload);
    }
  });
}

function persistAndBroadcastLocalRoom(room) {
  const key = getRoomKey(room.roomId);
  window.localStorage.setItem(key, JSON.stringify(room));
  const channel = getOrCreateChannel(room.roomId);
  channel?.postMessage({ type: 'ROOM_UPDATED', room });
  notifyInTab(room.roomId, 'ROOM_UPDATED', room);
}

// --- Unified Public Sync API ---

export async function getRoom(roomId) {
  if (!roomId) return null;
  if (isLocalMode()) {
    return getLocalRoomSync(roomId);
  }
  const db = getFirebaseDb();
  const snap = await get(ref(db, `rooms/${roomId}`));
  if (!snap.exists()) return null;
  return normalizeRoom(snap.val());
}

/**
 * Concurrency-safe room mutation:
 * - Local mode: atomic read-modify-write against latest localStorage snapshot.
 * - Firebase mode: RTDB `runTransaction` so simultaneous submissions / cross-unlocks never clobber.
 */
export function mutateRoom(roomId, mutatorFn) {
  if (!roomId) return Promise.resolve(null);

  if (isLocalMode()) {
    const current = getLocalRoomSync(roomId);
    if (!current) return Promise.resolve(null);
    const draft = cloneRoom(current);
    const result = mutatorFn(draft);
    const nextRoom = result && typeof result === 'object' ? result : draft;
    nextRoom.version = (current.version || 0) + 1;
    nextRoom.updatedAt = Date.now();
    persistAndBroadcastLocalRoom(nextRoom);
    return Promise.resolve(nextRoom);
  }

  const db = getFirebaseDb();
  const roomRef = ref(db, `rooms/${roomId}`);
  return runTransaction(roomRef, (currentData) => {
    if (currentData === null) {
      return currentData;
    }
    const draft = normalizeRoom(cloneRoom(currentData));
    const result = mutatorFn(draft);
    const nextRoom = result && typeof result === 'object' ? result : draft;
    nextRoom.version = (currentData.version || 0) + 1;
    nextRoom.updatedAt = Date.now();
    return sanitizeForFirebase(nextRoom);
  }).then((res) => (res.committed && res.snapshot.exists() ? normalizeRoom(res.snapshot.val()) : null));
}

export async function createRoom(playerName) {
  const player = ensurePlayerIdentity(playerName);
  const now = Date.now();

  let roomId;
  if (isLocalMode()) {
    roomId = generateRoomCode((code) => Boolean(getLocalRoomSync(code)));
  } else {
    const db = getFirebaseDb();
    for (let i = 0; i < 15; i += 1) {
      const candidate = generateRoomCode();
      const snap = await get(ref(db, `rooms/${candidate}`));
      if (!snap.exists()) {
        roomId = candidate;
        break;
      }
    }
    if (!roomId) {
      roomId = generateRoomCode();
    }
  }

  const room = {
    roomId,
    hostId: player.id,
    status: 'lobby',
    currentGame: null,
    createdAt: now,
    updatedAt: now,
    version: 1,
    players: {
      [player.id]: {
        id: player.id,
        name: player.name,
        isHost: true,
        joinedAt: now,
        lastSeen: now,
      },
    },
    sketch: createInitialSketchState(player.id, null, 1),
  };

  if (isLocalMode()) {
    persistAndBroadcastLocalRoom(room);
    return { room, player };
  }

  const db = getFirebaseDb();
  await set(ref(db, `rooms/${roomId}`), sanitizeForFirebase(room));
  return { room: normalizeRoom(room), player };
}

export async function joinRoom(rawRoomId, playerName) {
  const roomId = String(rawRoomId || '').trim();
  if (!/^\d{4}$/.test(roomId)) {
    const err = new Error('请输入有效的 4 位数字房间号');
    err.code = 'INVALID_ROOM_ID';
    throw err;
  }

  const existingRoom = await getRoom(roomId);
  if (!existingRoom) {
    const err = new Error(`未找到房间 #${roomId}，请检查房间号或让房主重新创建`);
    err.code = 'ROOM_NOT_FOUND';
    throw err;
  }

  const player = ensurePlayerIdentity(playerName);
  const playersMap = existingRoom.players || {};
  const isAlreadyMember = Boolean(playersMap[player.id]);

  if (!isAlreadyMember && Object.keys(playersMap).length >= MAX_PLAYERS) {
    const err = new Error('该房间已满（最多 2 人），无法加入');
    err.code = 'ROOM_FULL';
    throw err;
  }

  const applyJoin = (draft) => {
    const now = Date.now();
    if (!draft.players) draft.players = {};
    if (draft.players[player.id]) {
      draft.players[player.id].name = player.name || draft.players[player.id].name;
      draft.players[player.id].lastSeen = now;
    } else {
      draft.players[player.id] = {
        id: player.id,
        name: player.name,
        isHost: draft.hostId === player.id,
        joinedAt: now,
        lastSeen: now,
      };
    }

    if (draft.sketch) {
      if (!draft.sketch.topPlayerId) {
        draft.sketch.topPlayerId = player.id;
        draft.sketch.submissions.top.playerId = player.id;
      } else if (!draft.sketch.bottomPlayerId && draft.sketch.topPlayerId !== player.id) {
        draft.sketch.bottomPlayerId = player.id;
        draft.sketch.submissions.bottom.playerId = player.id;
      }
    }
  };

  if (isLocalMode()) {
    const updatedRoom = await mutateRoom(roomId, applyJoin);
    return { room: updatedRoom, player, rejoined: isAlreadyMember };
  }

  // Firebase atomic capacity check + join inside runTransaction
  const db = getFirebaseDb();
  const roomRef = ref(db, `rooms/${roomId}`);
  let rejectedReason = null;

  const txResult = await runTransaction(roomRef, (currentData) => {
    if (currentData === null) return currentData;
    const draft = normalizeRoom(cloneRoom(currentData));
    const currentPlayers = draft.players || {};
    const alreadyIn = Boolean(currentPlayers[player.id]);

    if (!alreadyIn && Object.keys(currentPlayers).length >= MAX_PLAYERS) {
      rejectedReason = 'ROOM_FULL';
      return undefined; // Abort transaction without modifying server
    }

    rejectedReason = null;
    applyJoin(draft);
    draft.version = (currentData.version || 0) + 1;
    draft.updatedAt = Date.now();
    return sanitizeForFirebase(draft);
  });

  if (rejectedReason === 'ROOM_FULL') {
    const err = new Error('该房间已满（最多 2 人），无法加入');
    err.code = 'ROOM_FULL';
    throw err;
  }
  if (!txResult.committed || !txResult.snapshot.exists()) {
    const err = new Error(`未找到房间 #${roomId}，请检查房间号或让房主重新创建`);
    err.code = 'ROOM_NOT_FOUND';
    throw err;
  }

  return {
    room: normalizeRoom(txResult.snapshot.val()),
    player,
    rejoined: isAlreadyMember,
  };
}

export function subscribeRoom(roomId, callbacks = {}) {
  if (!roomId) return () => {};

  if (isLocalMode()) {
    if (!roomSubscribers.has(roomId)) {
      roomSubscribers.set(roomId, new Set());
    }
    const setRef = roomSubscribers.get(roomId);
    setRef.add(callbacks);
    getOrCreateChannel(roomId);

    const handleStorage = (event) => {
      if (event.key === getRoomKey(roomId) && event.newValue) {
        const parsed = safeParseRoom(event.newValue);
        if (parsed) {
          callbacks.onRoomUpdate?.(parsed);
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      setRef.delete(callbacks);
      window.removeEventListener('storage', handleStorage);
      if (setRef.size === 0) {
        roomSubscribers.delete(roomId);
        const ch = roomChannels.get(roomId);
        if (ch) {
          ch.close();
          roomChannels.delete(roomId);
        }
      }
    };
  }

  // Firebase RTDB live listeners
  const db = getFirebaseDb();
  const roomRef = ref(db, `rooms/${roomId}`);
  const emojiRef = ref(db, `rooms/${roomId}/latestEmoji`);
  const subscribedAt = Date.now();
  let seenEmojiId = null;

  const stored = getStoredIdentity();
  if (stored?.id) {
    const lastSeenRef = ref(db, `rooms/${roomId}/players/${stored.id}/lastSeen`);
    onDisconnect(lastSeenRef).set(0).catch(() => {});
  }

  const unsubRoom = onValue(roomRef, (snap) => {
    const val = snap.val();
    if (val) {
      callbacks.onRoomUpdate?.(normalizeRoom(val));
    }
  });

  const unsubEmoji = onValue(emojiRef, (snap) => {
    const payload = snap.val();
    if (!payload || !payload.id) return;
    if (payload.id === seenEmojiId) return;
    // Ignore stale emoji left in DB prior to joining
    if ((payload.createdAt || 0) < subscribedAt - 1500) return;
    seenEmojiId = payload.id;
    callbacks.onEmoji?.(payload);
  });

  return () => {
    unsubRoom();
    unsubEmoji();
  };
}

export function sendEmoji(roomId, emoji, player) {
  if (!roomId || !emoji || !player) return;
  const payload = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    emoji,
    senderId: player.id,
    senderName: player.name,
    createdAt: Date.now(),
  };

  if (isLocalMode()) {
    const channel = getOrCreateChannel(roomId);
    channel?.postMessage({ type: 'EMOJI', payload });
    notifyInTab(roomId, 'EMOJI', payload);
    return;
  }

  const db = getFirebaseDb();
  set(ref(db, `rooms/${roomId}/latestEmoji`), sanitizeForFirebase(payload)).catch(() => {});
}

export function sendHeartbeat(roomId, playerId, online = true) {
  if (!roomId || !playerId) return null;

  if (isLocalMode()) {
    const current = getLocalRoomSync(roomId);
    if (!current || !current.players?.[playerId]) return null;
    return mutateRoom(roomId, (draft) => {
      if (draft.players?.[playerId]) {
        draft.players[playerId].lastSeen = online ? Date.now() : 0;
      }
    });
  }

  // Lightweight field-level update in Firebase mode (never touches whole room)
  const db = getFirebaseDb();
  return update(ref(db, `rooms/${roomId}/players/${playerId}`), {
    lastSeen: online ? Date.now() : 0,
  }).catch(() => {});
}

export async function leaveRoom(roomId, playerId) {
  if (!roomId || !playerId) return;

  if (isLocalMode()) {
    const current = getLocalRoomSync(roomId);
    if (!current) return;
    const remainingIds = Object.keys(current.players || {}).filter((id) => id !== playerId);
    if (remainingIds.length === 0) {
      window.localStorage.removeItem(getRoomKey(roomId));
      return;
    }
    await mutateRoom(roomId, (draft) => {
      delete draft.players[playerId];
      if (draft.hostId === playerId) {
        const nextHostId = remainingIds[0];
        draft.hostId = nextHostId;
        if (draft.players[nextHostId]) {
          draft.players[nextHostId].isHost = true;
        }
      }
      if (draft.sketch) {
        if (draft.sketch.topPlayerId === playerId) {
          draft.sketch.topPlayerId = null;
        }
        if (draft.sketch.bottomPlayerId === playerId) {
          draft.sketch.bottomPlayerId = null;
        }
      }
    });
    return;
  }

  const db = getFirebaseDb();
  const roomRef = ref(db, `rooms/${roomId}`);
  await runTransaction(roomRef, (currentData) => {
    if (currentData === null) return currentData;
    const draft = normalizeRoom(cloneRoom(currentData));
    const remainingIds = Object.keys(draft.players || {}).filter((id) => id !== playerId);
    if (remainingIds.length === 0) {
      return null; // Delete empty room
    }
    delete draft.players[playerId];
    if (draft.hostId === playerId) {
      const nextHostId = remainingIds[0];
      draft.hostId = nextHostId;
      if (draft.players[nextHostId]) {
        draft.players[nextHostId].isHost = true;
      }
    }
    if (draft.sketch) {
      if (draft.sketch.topPlayerId === playerId) {
        draft.sketch.topPlayerId = null;
      }
      if (draft.sketch.bottomPlayerId === playerId) {
        draft.sketch.bottomPlayerId = null;
      }
    }
    draft.version = (currentData.version || 0) + 1;
    draft.updatedAt = Date.now();
    return sanitizeForFirebase(draft);
  });
}
