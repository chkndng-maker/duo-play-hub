const ADJECTIVES = [
  '熬夜',
  '摸鱼',
  '糊涂',
  '暴走',
  '甜筒',
  '微醺',
  '社恐',
  '嘴硬',
  '发呆',
  '偷懒',
  '软萌',
  '离谱',
  '脆皮',
  '炫饭',
  '早八',
  '打盹',
];

const NOUNS = [
  '小猫',
  '水豚',
  '柴犬',
  '企鹅',
  '修狗',
  '鸭鸭',
  '刺猬',
  '考拉',
  '熊猫',
  '海獭',
  '仓鼠',
  '兔叽',
  '恐龙',
  '章鱼',
  '土豆',
  '面包',
];

/** Generate a playful Chinese default nickname. */
export function generateDefaultNickname() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  return `${adj}${noun}`;
}

/** Generate a 4-digit room code between 1000 and 9999. */
export function generateRoomCode(existsFn) {
  for (let i = 0; i < 50; i += 1) {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    if (!existsFn || !existsFn(code)) {
      return code;
    }
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}

/** Generate a compact unique player identifier. */
export function generatePlayerId() {
  return `p_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}
