// Pure symbol & rule constants shared between bombEngine.js and CommanderManual.jsx.

export const SYMBOL_META = {
  anchor: { id: 'anchor', name: '船锚' },
  lightning: { id: 'lightning', name: '闪电' },
  hourglass: { id: 'hourglass', name: '沙漏' },
  crescent: { id: 'crescent', name: '弯月' },
  eye: { id: 'eye', name: '眼睛' },
  crown: { id: 'crown', name: '皇冠' },
  key: { id: 'key', name: '钥匙' },
  skull: { id: 'skull', name: '骷髅头' },
  umbrella: { id: 'umbrella', name: '雨伞' },
  diamond: { id: 'diamond', name: '菱形钻石' },
  paw: { id: 'paw', name: '猫爪' },
  spiral: { id: 'spiral', name: '蚊香漩涡' },
};

// 3 groups of 6 symbols; any pair shares exactly 2 symbols so any 4 drawn from one group uniquely belong to it.
export const SYMBOL_COLUMNS = [
  ['anchor', 'lightning', 'hourglass', 'crescent', 'eye', 'crown'],
  ['key', 'skull', 'anchor', 'umbrella', 'diamond', 'crescent'],
  ['paw', 'eye', 'spiral', 'key', 'crown', 'skull'],
];

export const PASSWORD_WORDS = [
  'BOMB',
  'CODE',
  'FAST',
  'FIRE',
  'HELP',
  'LOCK',
  'PLAY',
  'SAFE',
  'STOP',
  'TIME',
  'WIRE',
  'ZERO',
];

export const SIMON_COLOR_LABELS = {
  red: '红',
  blue: '蓝',
  yellow: '黄',
  green: '绿',
};

export const SIMON_MAP = {
  withVowel: {
    0: { red: 'blue', blue: 'red', green: 'yellow', yellow: 'green' },
    1: { red: 'yellow', blue: 'green', green: 'blue', yellow: 'red' },
    2: { red: 'green', blue: 'red', green: 'yellow', yellow: 'blue' },
  },
  withoutVowel: {
    0: { red: 'blue', blue: 'yellow', green: 'green', yellow: 'red' },
    1: { red: 'red', blue: 'blue', green: 'yellow', yellow: 'green' },
    2: { red: 'yellow', blue: 'green', green: 'blue', yellow: 'red' },
  },
};
