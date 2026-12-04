import { PASSWORD_WORDS, SIMON_MAP, SYMBOL_COLUMNS } from './symbolData.js';

export const MAX_STRIKES = 3; // Max 2 mistakes allowed; 3rd mistake triggers explosion
export const STRIKE_SPEED_RATES = [1, 1.25, 1.5];

export const DIFFICULTY_ORDER = ['easy', 'standard', 'hard', 'nightmare'];

export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    level: 1,
    label: 'Lv.1 简单',
    shortLabel: '简单',
    totalModules: 4,
    perPlayer: 2,
    durationSec: 180,
    pool: 'core',
    desc: '共 4 机关（每人 2 关 / 180 秒，基础机关）',
  },
  standard: {
    id: 'standard',
    level: 2,
    label: 'Lv.2 标准',
    shortLabel: '标准',
    totalModules: 4,
    perPlayer: 2,
    durationSec: 150,
    pool: 'mixed',
    desc: '共 4 机关（每人 2 关 / 150 秒，混合进阶机关）',
  },
  hard: {
    id: 'hard',
    level: 3,
    label: 'Lv.3 困难',
    shortLabel: '困难',
    totalModules: 6,
    perPlayer: 3,
    durationSec: 200,
    pool: 'all',
    desc: '共 6 机关（每人 3 关 / 200 秒，全机关混合）',
  },
  nightmare: {
    id: 'nightmare',
    level: 4,
    label: 'Lv.4 噩梦',
    shortLabel: '噩梦',
    totalModules: 6,
    perPlayer: 3,
    durationSec: 150,
    pool: 'all',
    desc: '共 6 机关（每人 3 关 / 150 秒，全机关高压）',
  },
};

export const MODULE_NAMES = {
  wires: '剪电线',
  button: '大按钮',
  symbols: '符号密码键',
  memory: '记忆数字盘',
  simon: '闪灯序列',
  password: '密码拨轮',
};

export function getNextDifficulty(currentId) {
  const idx = DIFFICULTY_ORDER.indexOf(currentId);
  if (idx === -1 || idx >= DIFFICULTY_ORDER.length - 1) return null;
  return DIFFICULTY_ORDER[idx + 1];
}

export function getSpeedRate(strikes = 0) {
  return STRIKE_SPEED_RATES[Math.min(Math.max(0, strikes), STRIKE_SPEED_RATES.length - 1)];
}

export function getRemainingSec(bomb, now = Date.now()) {
  if (!bomb) return 0;
  if (bomb.phase === 'result') {
    return Math.max(0, bomb.finalRemainingSec ?? 0);
  }
  if (bomb.phase !== 'playing' || !bomb.timerUpdatedAt) {
    return Math.max(0, bomb.baseRemainingSec ?? 0);
  }
  const elapsedSec = Math.max(0, (now - bomb.timerUpdatedAt) / 1000);
  const speed = getSpeedRate(bomb.strikes || 0);
  return Math.max(0, (bomb.baseRemainingSec ?? 0) - elapsedSec * speed);
}

export function formatBombTime(sec) {
  const ceilSec = Math.max(0, Math.ceil(sec));
  const mins = Math.floor(ceilSec / 60);
  const rem = ceilSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// --- Bomb Shell ---

const SERIAL_PREFIX_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INDICATORS = ['FRK', 'CAR', 'BOB'];

export function generateShell() {
  let prefix = '';
  for (let i = 0; i < 3; i += 1) {
    prefix += SERIAL_PREFIX_CHARS[Math.floor(Math.random() * SERIAL_PREFIX_CHARS.length)];
  }
  const d1 = Math.floor(Math.random() * 10);
  const d2 = Math.floor(Math.random() * 10);
  const d3 = Math.floor(Math.random() * 10);
  const serialNumber = `${prefix}-${d1}${d2}${d3}`;

  return {
    serialNumber,
    lastDigit: d3,
    lastDigitIsOdd: d3 % 2 === 1,
    hasVowel: /[AEIOU]/.test(serialNumber),
    batteries: 1 + Math.floor(Math.random() * 3),
    indicator: randomItem(INDICATORS),
  };
}

// --- Module A: Wires ---

const WIRE_COLORS = ['red', 'blue', 'yellow', 'white', 'black'];

export function generateWiresModule() {
  const count = Math.random() < 0.5 ? 4 : 5;
  const wires = Array.from({ length: count }, () => randomItem(WIRE_COLORS));
  return {
    id: 'wires',
    type: 'wires',
    wires,
    cutIndices: [],
    solved: false,
  };
}

export function getCorrectWireIndex(wires, shell) {
  const countColor = (c) => wires.filter((w) => w === c).length;
  const redCount = countColor('red');
  const blueCount = countColor('blue');
  const yellowCount = countColor('yellow');
  const blackCount = countColor('black');

  if (wires.length === 4) {
    if (redCount >= 2 && shell.lastDigitIsOdd) {
      return wires.lastIndexOf('red');
    }
    if (blueCount === 1) {
      return 0;
    }
    if (yellowCount >= 2) {
      return 3;
    }
    return 1;
  }

  // 5 wires
  if (wires[4] === 'black' && shell.lastDigitIsOdd) {
    return 3;
  }
  if (redCount === 1 && yellowCount >= 2) {
    return 0;
  }
  if (blackCount === 0) {
    return 1;
  }
  return 0;
}

export function evaluateWireCut(module, shell, wireIndex) {
  if (module.solved || module.cutIndices.includes(wireIndex)) {
    return { ignored: true };
  }
  const correctIndex = getCorrectWireIndex(module.wires, shell);
  const correct = wireIndex === correctIndex;
  return {
    ignored: false,
    correct,
    completed: correct,
    nextCutIndices: [...module.cutIndices, wireIndex],
  };
}

// --- Module B: The Button ---

const BUTTON_COLORS = ['red', 'blue', 'yellow', 'white'];
const BUTTON_TEXTS = ['按住', '中止', '引爆', '拉环'];
const STRIP_COLORS = ['blue', 'yellow', 'white', 'red'];

export function generateButtonModule() {
  return {
    id: 'button',
    type: 'button',
    color: randomItem(BUTTON_COLORS),
    text: randomItem(BUTTON_TEXTS),
    stripColor: randomItem(STRIP_COLORS),
    solved: false,
  };
}

export function shouldHoldButton(module, shell) {
  // Tap & immediately release if ANY of these 3 conditions hold:
  if (module.text === '引爆' && shell.batteries >= 2) return false;
  if (module.color === 'red' && module.text === '按住') return false;
  if (shell.indicator === 'FRK' && shell.batteries >= 3) return false;
  // All other cases: hold > 0.3s and release on strip digit
  return true;
}

export function getRequiredReleaseDigit(stripColor) {
  if (stripColor === 'blue') return '4';
  if (stripColor === 'yellow') return '5';
  return '1'; // white or red
}

export function evaluateButtonRelease(module, shell, { wasHeld, displayedTimeText }) {
  if (module.solved) return { ignored: true };

  const mustHold = shouldHoldButton(module, shell);
  if (!mustHold) {
    const correct = !wasHeld;
    return { ignored: false, correct, completed: correct };
  }

  if (!wasHeld) {
    return { ignored: false, correct: false, completed: false };
  }

  const requiredDigit = getRequiredReleaseDigit(module.stripColor);
  const correct = String(displayedTimeText || '').includes(requiredDigit);
  return { ignored: false, correct, completed: correct };
}

// --- Module C: Symbols ---

export function generateSymbolsModule() {
  const column = randomItem(SYMBOL_COLUMNS);
  const picked = shuffleArray(column).slice(0, 4);
  const keys = shuffleArray(picked);
  return {
    id: 'symbols',
    type: 'symbols',
    keys,
    pressedIds: [],
    solved: false,
  };
}

export function getExpectedSymbolOrder(keys) {
  const col = SYMBOL_COLUMNS.find((group) => keys.every((k) => group.includes(k)));
  if (!col) return [];
  return col.filter((sym) => keys.includes(sym));
}

export function evaluateSymbolPress(module, symbolId) {
  if (module.solved || module.pressedIds.includes(symbolId)) {
    return { ignored: true };
  }
  const expectedOrder = getExpectedSymbolOrder(module.keys);
  const nextExpected = expectedOrder[module.pressedIds.length];
  const correct = symbolId === nextExpected;
  if (!correct) {
    return { ignored: false, correct: false, completed: false };
  }
  const nextPressed = [...module.pressedIds, symbolId];
  const completed = nextPressed.length >= expectedOrder.length;
  return {
    ignored: false,
    correct: true,
    completed,
    nextPressedIds: nextPressed,
  };
}

// --- Module D: Memory ---

export function generateMemoryStages() {
  return [0, 1, 2].map(() => ({
    display: 1 + Math.floor(Math.random() * 4),
    labels: shuffleArray([1, 2, 3, 4]),
  }));
}

export function generateMemoryModule() {
  return {
    id: 'memory',
    type: 'memory',
    stage: 0,
    stages: generateMemoryStages(),
    history: [], // [{ position (1-4), label (1-4) }]
    solved: false,
  };
}

export function getMemoryCorrectPosition(stageIndex, stageData, history) {
  const { display, labels } = stageData;
  const posOfLabel = (targetLabel) => labels.indexOf(targetLabel) + 1;

  if (stageIndex === 0) {
    if (display === 1 || display === 2) return 2;
    if (display === 3) return 3;
    return 4;
  }

  if (stageIndex === 1) {
    if (display === 1) return posOfLabel(4);
    if (display === 2 || display === 4) return history[0].position;
    return 1; // display === 3
  }

  // stageIndex === 2
  if (display === 1) return posOfLabel(history[1].label);
  if (display === 2) return posOfLabel(history[0].label);
  if (display === 3) return 3;
  return posOfLabel(4); // display === 4
}

export function evaluateMemoryPress(module, position1Based) {
  if (module.solved) return { ignored: true };
  const stageIdx = module.stage;
  const stageData = module.stages[stageIdx];
  const correctPos = getMemoryCorrectPosition(stageIdx, stageData, module.history);

  if (position1Based !== correctPos) {
    return {
      ignored: false,
      correct: false,
      completed: false,
      nextStage: 0,
      nextStages: generateMemoryStages(),
      nextHistory: [],
    };
  }

  const labelPressed = stageData.labels[position1Based - 1];
  const nextHistory = [...module.history, { position: position1Based, label: labelPressed }];
  const nextStage = stageIdx + 1;
  const completed = nextStage >= 3;

  return {
    ignored: false,
    correct: true,
    completed,
    nextStage: completed ? 2 : nextStage,
    nextStages: module.stages,
    nextHistory,
  };
}

// --- Module E: Simon Flash ---

const SIMON_COLORS = ['red', 'blue', 'yellow', 'green'];

export function generateSimonModule() {
  return {
    id: 'simon',
    type: 'simon',
    sequence: Array.from({ length: 3 }, () => randomItem(SIMON_COLORS)),
    stage: 0, // stage 0 => 1 flash, stage 1 => 2 flashes, stage 2 => 3 flashes
    inputIndex: 0,
    solved: false,
  };
}

export function getSimonExpectedColor(flashColor, shell, strikes = 0) {
  const table = shell.hasVowel ? SIMON_MAP.withVowel : SIMON_MAP.withoutVowel;
  const row = table[Math.min(Math.max(0, strikes), 2)];
  return row[flashColor];
}

export function evaluateSimonPress(module, shell, strikes, pressedColor) {
  if (module.solved) return { ignored: true };
  const flashColor = module.sequence[module.inputIndex];
  const expectedColor = getSimonExpectedColor(flashColor, shell, strikes);

  if (pressedColor !== expectedColor) {
    return {
      ignored: false,
      correct: false,
      stageCompleted: false,
      completed: false,
      nextInputIndex: 0,
      nextStage: module.stage,
    };
  }

  const nextInputIndex = module.inputIndex + 1;
  const activeLength = module.stage + 1;
  if (nextInputIndex < activeLength) {
    return {
      ignored: false,
      correct: true,
      stageCompleted: false,
      completed: false,
      nextInputIndex,
      nextStage: module.stage,
    };
  }

  const nextStage = module.stage + 1;
  const completed = nextStage >= module.sequence.length;
  return {
    ignored: false,
    correct: true,
    stageCompleted: true,
    completed,
    nextInputIndex: 0,
    nextStage: completed ? module.stage : nextStage,
  };
}

// --- Module F: Password Lock ---

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function countMatchingWords(columns) {
  let matches = 0;
  for (const word of PASSWORD_WORDS) {
    let ok = true;
    for (let i = 0; i < 4; i += 1) {
      if (!columns[i].includes(word[i])) {
        ok = false;
        break;
      }
    }
    if (ok) matches += 1;
  }
  return matches;
}

export function generatePasswordModule() {
  const targetWord = randomItem(PASSWORD_WORDS);
  let columns = null;

  for (let attempt = 0; attempt < 100; attempt += 1) {
    const candidate = [0, 1, 2, 3].map((colIdx) => {
      const targetChar = targetWord[colIdx];
      const distractors = shuffleArray(ALPHABET.filter((c) => c !== targetChar)).slice(0, 3);
      return shuffleArray([targetChar, ...distractors]);
    });
    if (countMatchingWords(candidate) === 1) {
      columns = candidate;
      break;
    }
  }

  // Deterministic fallback if random attempts somehow collide
  if (!columns) {
    columns = [0, 1, 2, 3].map((colIdx) => {
      const targetChar = targetWord[colIdx];
      const others = ['Q', 'X', 'Z'].filter((c) => c !== targetChar);
      while (others.length < 3) {
        const extra = ALPHABET.find((c) => c !== targetChar && !others.includes(c));
        others.push(extra);
      }
      return shuffleArray([targetChar, ...others.slice(0, 3)]);
    });
  }

  const indices = [0, 1, 2, 3].map((i) => Math.floor(Math.random() * columns[i].length));
  if (columns.map((col, i) => col[indices[i]]).join('') === targetWord) {
    indices[0] = (indices[0] + 1) % columns[0].length;
  }

  return {
    id: 'password',
    type: 'password',
    targetWord,
    columns,
    indices,
    solved: false,
  };
}

export function getPasswordCurrentWord(module) {
  return module.columns.map((col, idx) => col[module.indices[idx]]).join('');
}

export function evaluatePasswordSubmit(module) {
  if (module.solved) return { ignored: true };
  const currentWord = getPasswordCurrentWord(module);
  const correct = currentWord === module.targetWord;
  return {
    ignored: false,
    correct,
    completed: correct,
    submittedWord: currentWord,
  };
}

// --- Co-op Symmetric Bomb Instance Builder & Cross-Unlock ---

const MODULE_GENERATORS = {
  wires: generateWiresModule,
  button: generateButtonModule,
  symbols: generateSymbolsModule,
  memory: generateMemoryModule,
  simon: generateSimonModule,
  password: generatePasswordModule,
};

function selectDistinctModuleTypes(difficultyId) {
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.easy;
  const coreTypes = ['wires', 'button', 'symbols', 'memory'];
  const advTypes = ['simon', 'password'];

  if (diff.pool === 'core') {
    return shuffleArray(coreTypes).slice(0, diff.totalModules);
  }
  if (diff.pool === 'mixed') {
    // Include at least 1-2 advanced modules mixed with core modules, all distinct
    const advCount = Math.random() < 0.5 ? 1 : 2;
    const pickedAdv = shuffleArray(advTypes).slice(0, advCount);
    const pickedCore = shuffleArray(coreTypes).slice(0, diff.totalModules - advCount);
    return shuffleArray([...pickedAdv, ...pickedCore]);
  }
  // 'all' -> 6 distinct modules
  return shuffleArray([...coreTypes, ...advTypes]).slice(0, diff.totalModules);
}

/**
 * Generate symmetric co-op boards for two players:
 * - Each player receives an independent shell (serial, batteries, indicator).
 * - Each player gets `perPlayer` distinct modules numbered slot 1..perPlayer.
 * - Initially only slot 1 is unlocked; slots 2+ are armor-locked until partner solves slot k.
 */
export function generateCoopBombBoards(difficultyId = 'easy', playerAId, playerBId, startTs = Date.now()) {
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.easy;
  const allTypes = selectDistinctModuleTypes(difficultyId);
  const perPlayer = diff.perPlayer;

  const typesA = allTypes.slice(0, perPlayer);
  const typesB = allTypes.slice(perPlayer, perPlayer * 2);

  const buildModules = (playerId, types) =>
    types.map((type, idx) => {
      const slot = idx + 1;
      const mod = MODULE_GENERATORS[type]();
      return {
        ...mod,
        id: `${playerId}_${slot}_${type}`,
        slot,
        unlocked: slot === 1,
        unlockedAt: slot === 1 ? startTs : null,
      };
    });

  return {
    boards: {
      [playerAId]: {
        playerId: playerAId,
        shell: generateShell(),
        modules: buildModules(playerAId, typesA),
      },
      [playerBId]: {
        playerId: playerBId,
        shell: generateShell(),
        modules: buildModules(playerBId, typesB),
      },
    },
    durationSec: diff.durationSec,
  };
}

/**
 * When `solverId` clears their `solvedSlot`, unlock partner's `solvedSlot + 1` module.
 * Returns unlock metadata if a new module was unlocked, otherwise null.
 */
export function applyCrossUnlock(boards, solverId, solvedSlot, now = Date.now()) {
  if (!boards) return null;
  const partnerId = Object.keys(boards).find((id) => id !== solverId);
  if (!partnerId || !boards[partnerId]?.modules) return null;

  const targetMod = boards[partnerId].modules.find((m) => m.slot === solvedSlot + 1);
  if (!targetMod || targetMod.unlocked) return null;

  targetMod.unlocked = true;
  targetMod.unlockedAt = now;
  return {
    unlockedPartnerId: partnerId,
    unlockedSlot: targetMod.slot,
    unlockedType: targetMod.type,
  };
}
