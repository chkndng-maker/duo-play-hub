import { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Radio, RotateCcw } from 'lucide-react';
import { MODULE_NAMES } from '../../games/bomb/bombEngine';
import {
  PASSWORD_WORDS,
  SIMON_COLOR_LABELS,
  SIMON_MAP,
  SYMBOL_COLUMNS,
  SYMBOL_META,
  SymbolIcon,
} from '../../games/bomb/symbols';
import { playClick } from '../../utils/sound';

function RuleRow({ cond, action, isFallback = false }) {
  return (
    <div
      className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2 border ${
        isFallback
          ? 'bg-slate-100 border-slate-200'
          : 'bg-slate-50 border-slate-200/80'
      }`}
    >
      <span className="text-xs font-bold text-slate-700">{cond}</span>
      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 text-white px-2.5 py-1 text-xs font-extrabold shrink-0">
        <ArrowRight className="w-3 h-3 text-emerald-400" />
        {action}
      </span>
    </div>
  );
}

function WiresCardRule() {
  const [wireCount, setWireCount] = useState(4);

  const rules4 = [
    { cond: '红线 ≥ 2 根 ＋ 序列号末位奇数', action: '剪最后红线' },
    { cond: '蓝线恰好 1 根', action: '剪第 1 根' },
    { cond: '黄线 ≥ 2 根', action: '剪第 4 根' },
    { cond: '以上都不满足', action: '剪第 2 根', isFallback: true },
  ];

  const rules5 = [
    { cond: '第 5 根是黑线 ＋ 序列号末位奇数', action: '剪第 4 根' },
    { cond: '红线恰好 1 根 ＋ 黄线 ≥ 2 根', action: '剪第 1 根' },
    { cond: '没有黑线', action: '剪第 2 根' },
    { cond: '以上都不满足', action: '剪第 1 根', isFallback: true },
  ];

  const list = wireCount === 4 ? rules4 : rules5;

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        {[4, 5].map((cnt) => (
          <button
            key={cnt}
            type="button"
            onClick={() => {
              playClick();
              setWireCount(cnt);
            }}
            className={`min-h-[44px] rounded-xl text-xs font-extrabold transition ${
              wireCount === cnt
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            共有 {cnt} 根线
          </button>
        ))}
      </div>

      <div className="text-[11px] font-bold text-slate-400 px-0.5">
        从上往下看，命中第一条就剪：
      </div>

      <div className="space-y-1.5">
        {list.map((row, idx) => (
          <RuleRow key={idx} cond={row.cond} action={row.action} isFallback={row.isFallback} />
        ))}
      </div>
    </div>
  );
}

function ButtonCardRule() {
  return (
    <div className="space-y-2.5">
      {/* Tap condition */}
      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 space-y-1.5">
        <div className="text-xs font-black text-emerald-800">
          ⚡ 满足以下任意一条 → 点一下立刻松手
        </div>
        <div className="grid grid-cols-1 gap-1 text-xs font-bold text-emerald-900">
          <div>• 文字是「引爆」＋ 电池 ≥ 2 节</div>
          <div>• 按钮是红底 ＋ 文字是「按住」</div>
          <div>• 亮灯是 FRK ＋ 电池 ≥ 3 节</div>
        </div>
      </div>

      {/* Hold condition */}
      <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 space-y-2">
        <div className="text-xs font-black text-sky-900">
          ✋ 其他情况一律长按（亮灯后看颜色松手）
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-lg bg-blue-600 text-white py-2 px-1">
            <div className="text-[10px] font-bold opacity-85">蓝灯</div>
            <div className="text-sm font-black">含 4 松手</div>
          </div>
          <div className="rounded-lg bg-amber-400 text-slate-950 py-2 px-1">
            <div className="text-[10px] font-bold opacity-85">黄灯</div>
            <div className="text-sm font-black">含 5 松手</div>
          </div>
          <div className="rounded-lg bg-white border border-slate-300 text-slate-900 py-2 px-1">
            <div className="text-[10px] font-bold text-slate-500">白 / 红灯</div>
            <div className="text-sm font-black">含 1 松手</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SymbolsCardRule() {
  const [selectedIds, setSelectedIds] = useState([]);

  const toggleSymbol = (symId) => {
    playClick();
    setSelectedIds((prev) => {
      if (prev.includes(symId)) return prev.filter((id) => id !== symId);
      if (prev.length >= 4) return prev;
      return [...prev, symId];
    });
  };

  const matchingCols = SYMBOL_COLUMNS.map((col, idx) => ({
    idx,
    col,
    matches: selectedIds.every((id) => col.includes(id)),
  }));
  const matchedList = matchingCols.filter((c) => c.matches);
  const resolvedCol = selectedIds.length > 0 && matchedList.length === 1 ? matchedList[0] : null;
  const resolvedOrder = resolvedCol
    ? resolvedCol.col.filter((id) => selectedIds.includes(id))
    : [];

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-600">
          点选搭档看到的图标，自动排出 1→2→3→4 顺序：
        </span>
        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              playClick();
              setSelectedIds([]);
            }}
            className="min-h-[36px] px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            重置
          </button>
        )}
      </div>

      {resolvedCol && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-300 px-3 py-2 space-y-1.5">
          <div className="text-[11px] font-extrabold text-emerald-800">
            ✓ 按以下顺序依次按下：
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {resolvedOrder.map((symId, orderIdx) => (
              <span
                key={symId}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-emerald-300 px-2 py-1 text-xs font-extrabold text-emerald-900"
              >
                <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center">
                  {orderIdx + 1}
                </span>
                <SymbolIcon id={symId} className="w-4 h-4" />
                <span>{SYMBOL_META[symId]?.name}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {selectedIds.length > 0 && matchedList.length === 0 && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">
          图标不在同一组，请点「重置」重新点选。
        </div>
      )}

      <div className="grid grid-cols-3 gap-1.5">
        {matchingCols.map(({ idx, col, matches }) => {
          const isWinner = resolvedCol?.idx === idx;
          return (
            <div
              key={idx}
              className={`rounded-xl border p-1.5 space-y-1 transition ${
                isWinner
                  ? 'bg-emerald-50/70 border-emerald-400 ring-1 ring-emerald-400'
                  : matches
                    ? 'bg-slate-50 border-slate-200'
                    : 'bg-slate-100/60 border-slate-200/60 opacity-30'
              }`}
            >
              <div className="text-center text-[10px] font-extrabold text-indigo-700">
                第 {idx + 1} 组
              </div>
              <div className="space-y-1">
                {col.map((symId) => {
                  const isSelected = selectedIds.includes(symId);
                  const orderBadge = isWinner ? resolvedOrder.indexOf(symId) + 1 : 0;
                  return (
                    <button
                      key={symId}
                      type="button"
                      onClick={() => toggleSymbol(symId)}
                      className={`w-full min-h-[36px] rounded-lg border px-1.5 flex items-center gap-1 text-left transition ${
                        isSelected
                          ? 'bg-indigo-600 border-indigo-700 text-white'
                          : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-800'
                      }`}
                    >
                      <SymbolIcon id={symId} className="w-4 h-4 shrink-0" />
                      <span className="text-[11px] font-bold truncate flex-1">
                        {SYMBOL_META[symId]?.name}
                      </span>
                      {orderBadge > 0 && (
                        <span className="w-4 h-4 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black flex items-center justify-center shrink-0">
                          {orderBadge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MemoryCardRule() {
  const [stageTab, setStageTab] = useState(1);
  const [s1Pos, setS1Pos] = useState(null);
  const [s1Num, setS1Num] = useState(null);
  const [s2Num, setS2Num] = useState(null);

  const resetAll = () => {
    playClick();
    setStageTab(1);
    setS1Pos(null);
    setS1Num(null);
    setS2Num(null);
  };

  const stageRules = {
    1: [
      { screen: '1', action: '第 2 位置' },
      { screen: '2', action: '第 2 位置' },
      { screen: '3', action: '第 3 位置' },
      { screen: '4', action: '第 4 位置' },
    ],
    2: [
      { screen: '1', action: '数字「4」' },
      { screen: '2', action: s1Pos ? `第 ${s1Pos} 位置` : '同1关位置' },
      { screen: '3', action: '第 1 位置' },
      { screen: '4', action: s1Pos ? `第 ${s1Pos} 位置` : '同1关位置' },
    ],
    3: [
      { screen: '1', action: s2Num ? `数字「${s2Num}」` : '同2关数字' },
      { screen: '2', action: s1Num ? `数字「${s1Num}」` : '同1关数字' },
      { screen: '3', action: '第 3 位置' },
      { screen: '4', action: '数字「4」' },
    ],
  };

  return (
    <div className="space-y-2.5">
      {/* Stage Switcher + Reset */}
      <div className="flex items-center gap-1.5">
        {[1, 2, 3].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => {
              playClick();
              setStageTab(st);
            }}
            className={`flex-1 min-h-[40px] rounded-xl text-xs font-extrabold transition ${
              stageTab === st
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            第 {st} 关
          </button>
        ))}
        <button
          type="button"
          onClick={resetAll}
          className="min-h-[40px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
        >
          <RotateCcw className="w-3 h-3" />
          重置
        </button>
      </div>

      {/* 2x2 Big Screen-to-Action Grid for the selected stage */}
      <div className="grid grid-cols-2 gap-2">
        {stageRules[stageTab].map((item) => (
          <div
            key={item.screen}
            className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between"
          >
            <span className="text-xs font-bold text-slate-500">显 {item.screen}</span>
            <span className="text-sm font-black text-slate-900">→ {item.action}</span>
          </div>
        ))}
      </div>

      {/* Compact Inline Scratchpad for current stage */}
      {stageTab === 1 && (
        <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-2.5 space-y-2">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-indigo-800">记下按的位置</div>
              <div className="grid grid-cols-4 gap-1">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      playClick();
                      setS1Pos((prev) => (prev === n ? null : n));
                    }}
                    className={`min-h-[34px] rounded-lg text-xs font-black ${
                      s1Pos === n
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-indigo-200 text-slate-700'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-indigo-800">记下按的数字</div>
              <div className="grid grid-cols-4 gap-1">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      playClick();
                      setS1Num((prev) => (prev === n ? null : n));
                    }}
                    className={`min-h-[34px] rounded-lg text-xs font-black ${
                      s1Num === n
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-indigo-200 text-slate-700'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playClick();
              setStageTab(2);
            }}
            className="w-full min-h-[36px] rounded-lg bg-indigo-600 text-white text-xs font-extrabold"
          >
            记好了，切到第 2 关 →
          </button>
        </div>
      )}

      {stageTab === 2 && (
        <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-indigo-800 shrink-0">记第2关数字：</span>
            <div className="grid grid-cols-4 gap-1 flex-1">
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    playClick();
                    setS2Num((prev) => (prev === n ? null : n));
                  }}
                  className={`min-h-[34px] rounded-lg text-xs font-black ${
                    s2Num === n
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white border border-indigo-200 text-slate-700'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playClick();
              setStageTab(3);
            }}
            className="w-full min-h-[36px] rounded-lg bg-indigo-600 text-white text-xs font-extrabold"
          >
            记好了，切到第 3 关 →
          </button>
        </div>
      )}
    </div>
  );
}

const COLOR_BADGE = {
  red: 'bg-rose-600 text-white',
  blue: 'bg-blue-600 text-white',
  yellow: 'bg-amber-400 text-slate-950',
  green: 'bg-emerald-600 text-white',
};

function SimonCardRule({ strikes = 0 }) {
  const [hasVowel, setHasVowel] = useState(true);
  const strikeIdx = Math.min(Math.max(0, strikes), 2);
  const activeMap = (hasVowel ? SIMON_MAP.withVowel : SIMON_MAP.withoutVowel)[strikeIdx];
  const flashColors = ['red', 'blue', 'yellow', 'green'];

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        {[
          { val: true, label: '序列号有元音 (AEIOU)' },
          { val: false, label: '序列号无元音' },
        ].map((opt) => (
          <button
            key={String(opt.val)}
            type="button"
            onClick={() => {
              playClick();
              setHasVowel(opt.val);
            }}
            className={`min-h-[44px] rounded-xl px-2 text-xs font-extrabold transition ${
              hasVowel === opt.val
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="text-[11px] font-bold text-slate-400 px-0.5">
        已按当前 {strikeIdx} 次失误自动匹配对应颜色：
      </div>

      <div className="grid grid-cols-2 gap-2">
        {flashColors.map((fc) => {
          const target = activeMap[fc];
          return (
            <div
              key={fc}
              className="rounded-xl bg-slate-50 border border-slate-200 p-2 flex items-center justify-between gap-1.5"
            >
              <span className={`rounded-lg px-2 py-1 text-xs font-black ${COLOR_BADGE[fc]}`}>
                闪{SIMON_COLOR_LABELS[fc]}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className={`rounded-lg px-2 py-1 text-xs font-black ${COLOR_BADGE[target]}`}>
                按{SIMON_COLOR_LABELS[target]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const FIRST_LETTERS = Array.from(new Set(PASSWORD_WORDS.map((w) => w[0]))).sort();

function PasswordCardRule() {
  const [selectedInitials, setSelectedInitials] = useState([]);
  const [crossed, setCrossed] = useState([]);

  const toggleInitial = (ch) => {
    playClick();
    setSelectedInitials((prev) =>
      prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch]
    );
  };

  const toggleWord = (word) => {
    playClick();
    setCrossed((prev) =>
      prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word]
    );
  };

  const visibleWords =
    selectedInitials.length > 0
      ? PASSWORD_WORDS.filter((w) => selectedInitials.includes(w[0]))
      : PASSWORD_WORDS;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-600">
          点选搭档第 1 列出现的首字母快速过滤：
        </span>
        {(selectedInitials.length > 0 || crossed.length > 0) && (
          <button
            type="button"
            onClick={() => {
              playClick();
              setSelectedInitials([]);
              setCrossed([]);
            }}
            className="min-h-[34px] px-2 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            重置
          </button>
        )}
      </div>

      {/* First-letter quick filter */}
      <div className="flex flex-wrap gap-1.5">
        {FIRST_LETTERS.map((ch) => {
          const active = selectedInitials.includes(ch);
          return (
            <button
              key={ch}
              type="button"
              onClick={() => toggleInitial(ch)}
              className={`min-w-[36px] min-h-[36px] rounded-lg font-mono text-xs font-black transition ${
                active
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {ch}
            </button>
          );
        })}
      </div>

      {/* Filtered words */}
      <div className="grid grid-cols-3 gap-1.5">
        {visibleWords.map((word) => {
          const isCrossed = crossed.includes(word);
          return (
            <button
              key={word}
              type="button"
              onClick={() => toggleWord(word)}
              className={`min-h-[44px] rounded-xl font-mono text-sm font-black tracking-widest transition ${
                isCrossed
                  ? 'bg-slate-100 text-slate-400 line-through border border-slate-200'
                  : 'bg-slate-900 text-emerald-400 hover:bg-slate-800'
              }`}
            >
              {word}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function renderRuleBody(type, strikes) {
  switch (type) {
    case 'wires':
      return <WiresCardRule />;
    case 'button':
      return <ButtonCardRule />;
    case 'symbols':
      return <SymbolsCardRule />;
    case 'memory':
      return <MemoryCardRule />;
    case 'simon':
      return <SimonCardRule strikes={strikes} />;
    case 'password':
      return <PasswordCardRule />;
    default:
      return null;
  }
}

/**
 * IntelPanel is strictly isolated from partner secrets:
 * receives ONLY metadata { id, slot, type, solved, unlockedAt } for unlocked partner slots.
 */
export default function IntelPanel({
  partnerName,
  cards,
  partnerLockedCount,
  myRemainingCount,
  strikes = 0,
}) {
  const sortedCards = [...cards].sort((a, b) => {
    if (a.solved !== b.solved) return a.solved ? 1 : -1;
    return (b.unlockedAt || 0) - (a.unlockedAt || 0) || b.slot - a.slot;
  });

  return (
    <div className="px-3.5 pt-3 pb-24 space-y-3.5">
      <div className="rounded-2xl bg-indigo-950 text-white px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Radio className="w-4 h-4 text-indigo-300 shrink-0" />
          <span className="text-xs font-extrabold truncate">
            指挥 {partnerName || '搭档'}（仅显示已解锁单关）
          </span>
        </div>
        <span className="rounded-full bg-indigo-800 px-2.5 py-0.5 text-[11px] font-bold text-indigo-200 shrink-0">
          {cards.length} 张情报
        </span>
      </div>

      {sortedCards.map((card) => (
        <section
          key={card.id}
          className={`rounded-2xl border p-3.5 space-y-3 transition ${
            card.solved
              ? 'bg-slate-100/70 border-slate-200 opacity-75'
              : 'bg-white border-indigo-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`rounded-lg px-2 py-0.5 text-xs font-black shrink-0 ${
                  card.solved ? 'bg-emerald-600 text-white' : 'bg-indigo-600 text-white'
                }`}
              >
                搭档 #{card.slot}
              </span>
              <h3 className="text-sm font-extrabold text-slate-900 truncate">
                {MODULE_NAMES[card.type] || card.type}
              </h3>
            </div>

            {card.solved ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-700 px-2.5 py-0.5 text-[11px] font-extrabold shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                已解除
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-extrabold shrink-0">
                破译中
              </span>
            )}
          </div>

          {!card.solved && renderRuleBody(card.type, strikes)}
        </section>
      ))}

      {partnerLockedCount > 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-100/70 px-4 py-3 text-center text-xs font-semibold text-slate-500 flex items-center justify-center gap-1.5">
          <Lock className="w-3.5 h-3.5" />
          <span>
            搭档还有 {partnerLockedCount} 关未解锁
            {myRemainingCount > 0 ? '，每拆完自己 1 关就解锁下一张' : ''}
          </span>
        </div>
      )}
    </div>
  );
}
