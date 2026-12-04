import { useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Lightbulb,
  Lock,
  Radio,
  Scissors,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { MODULE_NAMES, formatBombTime } from '../../games/bomb/bombEngine';
import { SymbolIcon } from '../../games/bomb/symbols';
import { playButtonPress, playClick, playSimonTone } from '../../utils/sound';

const WIRE_STYLES = {
  red: { label: '红', bg: 'bg-rose-500', border: 'border-rose-700', text: 'text-white' },
  blue: { label: '蓝', bg: 'bg-blue-500', border: 'border-blue-700', text: 'text-white' },
  yellow: { label: '黄', bg: 'bg-amber-400', border: 'border-amber-600', text: 'text-slate-900' },
  white: { label: '白', bg: 'bg-white', border: 'border-slate-400', text: 'text-slate-800' },
  black: { label: '黑', bg: 'bg-slate-800', border: 'border-slate-950', text: 'text-white' },
};

const BUTTON_STYLES = {
  red: 'bg-rose-600 border-rose-800 text-white shadow-rose-600/30',
  blue: 'bg-blue-600 border-blue-800 text-white shadow-blue-600/30',
  yellow: 'bg-amber-400 border-amber-600 text-slate-900 shadow-amber-400/30',
  white: 'bg-white border-slate-300 text-slate-900 shadow-slate-300/40',
};

const STRIP_STYLES = {
  blue: { label: '蓝灯', bg: 'bg-blue-500 shadow-blue-500/70' },
  yellow: { label: '黄灯', bg: 'bg-amber-400 shadow-amber-400/70' },
  white: { label: '白灯', bg: 'bg-white border border-slate-300 shadow-white/80' },
  red: { label: '红灯', bg: 'bg-rose-500 shadow-rose-500/70' },
};

const SIMON_PADS = [
  { id: 'red', label: '红', base: 'bg-rose-600/80 border-rose-800', active: 'bg-rose-400 ring-4 ring-rose-300 brightness-125 scale-[0.98]' },
  { id: 'blue', label: '蓝', base: 'bg-blue-600/80 border-blue-800', active: 'bg-blue-400 ring-4 ring-blue-300 brightness-125 scale-[0.98]' },
  { id: 'yellow', label: '黄', base: 'bg-amber-400/85 border-amber-600 text-slate-900', active: 'bg-amber-200 ring-4 ring-amber-200 brightness-125 scale-[0.98]' },
  { id: 'green', label: '绿', base: 'bg-emerald-600/80 border-emerald-800', active: 'bg-emerald-400 ring-4 ring-emerald-300 brightness-125 scale-[0.98]' },
];

function ModuleCardHeader({ slot, title, solved, newlyUnlocked, icon: Icon }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`rounded-lg px-2 py-0.5 text-xs font-black shrink-0 ${
            solved ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'
          }`}
        >
          #{slot}
        </span>
        {Icon && <Icon className="w-4 h-4 text-slate-600 shrink-0" />}
        <h3 className="text-sm font-extrabold text-slate-900 truncate">{title}</h3>
      </div>

      {solved ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-700 px-2.5 py-0.5 text-[11px] font-extrabold shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" />
          已解除
        </span>
      ) : newlyUnlocked ? (
        <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 text-[10px] font-extrabold shrink-0">
          搭档刚开启
        </span>
      ) : null}
    </div>
  );
}

function LockedModuleShield({ mod }) {
  return (
    <section className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-100/90 p-5 text-center space-y-2 select-none">
      <div className="flex items-center justify-center gap-2">
        <span className="rounded-lg bg-slate-300 text-slate-700 px-2 py-0.5 text-xs font-black">
          #{mod.slot}
        </span>
        <span className="inline-flex items-center gap-1 text-sm font-extrabold text-slate-600">
          <Lock className="w-4 h-4" />
          机关护盾锁定
        </span>
      </div>
      <p className="text-xs text-slate-500 leading-relaxed">
        🔒 等待搭档拆解上一关（#{mod.slot - 1} 关）以开启护盾与情报
      </p>
    </section>
  );
}

function WiresCard({ mod, newlyUnlocked, onCutWire }) {
  return (
    <section
      className={`rounded-2xl border p-4 space-y-3 transition ${
        mod.solved ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      <ModuleCardHeader
        slot={mod.slot}
        title={`${MODULE_NAMES.wires}（${mod.wires.length} 根）`}
        solved={mod.solved}
        newlyUnlocked={newlyUnlocked}
        icon={Scissors}
      />

      <div className="space-y-2">
        {mod.wires.map((color, idx) => {
          const isCut = mod.cutIndices.includes(idx);
          const style = WIRE_STYLES[color] || WIRE_STYLES.white;
          return (
            <button
              key={`${idx}_${color}`}
              type="button"
              disabled={mod.solved || isCut}
              onClick={() => onCutWire?.(mod.id, idx)}
              className={`w-full min-h-[46px] rounded-xl border px-3 flex items-center gap-3 transition select-none ${
                isCut
                  ? 'bg-slate-100 border-dashed border-slate-300 opacity-55'
                  : 'bg-slate-50 hover:bg-slate-100 active:scale-[0.99] border-slate-200'
              }`}
            >
              <span className="w-5 text-xs font-extrabold text-slate-500 text-left shrink-0">
                #{idx + 1}
              </span>
              {isCut ? (
                <div className="flex-1 flex items-center gap-2">
                  <div className={`h-3 flex-1 rounded-full border ${style.bg} ${style.border}`} />
                  <span className="text-[11px] font-bold text-slate-400 shrink-0">已剪断</span>
                  <div className={`h-3 flex-1 rounded-full border ${style.bg} ${style.border}`} />
                </div>
              ) : (
                <div className="flex-1 flex items-center gap-2">
                  <div className={`h-3.5 flex-1 rounded-full border-2 ${style.bg} ${style.border}`} />
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold border ${style.bg} ${style.border} ${style.text} shrink-0`}
                  >
                    {style.label}
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ButtonCard({ mod, newlyUnlocked, remainingSec, onButtonRelease }) {
  const [isHolding, setIsHolding] = useState(false);
  const [stripLit, setStripLit] = useState(false);
  const holdTimerRef = useRef(null);
  const stripLitRef = useRef(false);
  const holdingRef = useRef(false);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    };
  }, []);

  const clearHold = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdingRef.current = false;
    stripLitRef.current = false;
    setIsHolding(false);
    setStripLit(false);
  };

  const handlePointerDown = (e) => {
    if (mod.solved) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    playButtonPress();
    holdingRef.current = true;
    stripLitRef.current = false;
    setIsHolding(true);
    setStripLit(false);

    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      if (holdingRef.current) {
        stripLitRef.current = true;
        setStripLit(true);
      }
    }, 300);
  };

  const handlePointerUp = (e) => {
    if (!holdingRef.current || mod.solved) return;
    e.preventDefault();
    const wasHeld = stripLitRef.current;
    const displayedTimeText = formatBombTime(remainingSec);
    clearHold();
    onButtonRelease?.(mod.id, { wasHeld, displayedTimeText });
  };

  const handlePointerCancel = () => {
    clearHold();
  };

  const btnStyle = BUTTON_STYLES[mod.color] || BUTTON_STYLES.red;
  const stripStyle = STRIP_STYLES[mod.stripColor] || STRIP_STYLES.blue;

  return (
    <section
      className={`rounded-2xl border p-4 space-y-3 transition ${
        mod.solved ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      <ModuleCardHeader
        slot={mod.slot}
        title={MODULE_NAMES.button}
        solved={mod.solved}
        newlyUnlocked={newlyUnlocked}
      />

      {!mod.solved && (
        <p className="text-[11px] font-medium text-slate-400">
          长按超过 0.3 秒右侧会亮起色条，松手时按屏幕倒计时判定
        </p>
      )}

      <div className="flex items-center justify-center gap-5 py-1">
        <button
          type="button"
          disabled={mod.solved}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            touchAction: 'none',
            WebkitTouchCallout: 'none',
            WebkitUserSelect: 'none',
          }}
          className={`w-36 h-36 rounded-full border-4 shadow-lg text-xl font-black tracking-wider flex items-center justify-center transition-transform select-none ${btnStyle} ${
            isHolding ? 'scale-95 brightness-95' : 'active:scale-95'
          } disabled:opacity-60`}
        >
          {mod.text}
        </button>

        <div className="flex flex-col items-center gap-1.5">
          <div
            className={`w-7 h-28 rounded-xl border-2 border-slate-300 transition-all duration-150 ${
              stripLit ? `${stripStyle.bg} shadow-lg` : 'bg-slate-200'
            }`}
          />
          <span className="text-[11px] font-bold text-slate-500">
            {stripLit ? stripStyle.label : '未亮起'}
          </span>
        </div>
      </div>
    </section>
  );
}

function SymbolsCard({ mod, newlyUnlocked, onPressSymbol }) {
  return (
    <section
      className={`rounded-2xl border p-4 space-y-3 transition ${
        mod.solved ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      <ModuleCardHeader
        slot={mod.slot}
        title={`${MODULE_NAMES.symbols}（${mod.pressedIds.length}/4）`}
        solved={mod.solved}
        newlyUnlocked={newlyUnlocked}
      />

      <div className="grid grid-cols-2 gap-2.5">
        {mod.keys.map((symId) => {
          const pressed = mod.pressedIds.includes(symId);
          return (
            <button
              key={symId}
              type="button"
              disabled={mod.solved || pressed}
              onClick={() => {
                playButtonPress();
                onPressSymbol?.(mod.id, symId);
              }}
              className={`min-h-[68px] rounded-xl border-2 flex items-center justify-center transition select-none ${
                pressed
                  ? 'bg-emerald-100 border-emerald-500 text-emerald-700'
                  : 'bg-slate-50 hover:bg-slate-100 active:scale-95 border-slate-300 text-slate-800'
              }`}
              aria-label="符号按键"
            >
              <SymbolIcon id={symId} className="w-9 h-9" />
            </button>
          );
        })}
      </div>
    </section>
  );
}

function MemoryCard({ mod, newlyUnlocked, onPressMemory }) {
  const activeStage = mod.stages[mod.stage] || mod.stages[0];

  return (
    <section
      className={`rounded-2xl border p-4 space-y-3 transition ${
        mod.solved ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      <ModuleCardHeader
        slot={mod.slot}
        title={`${MODULE_NAMES.memory}（第 ${mod.stage + 1}/3 阶段）`}
        solved={mod.solved}
        newlyUnlocked={newlyUnlocked}
      />

      {!mod.solved && (
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((idx) => (
            <span
              key={idx}
              className={`h-2 flex-1 rounded-full ${
                idx < mod.stage
                  ? 'bg-emerald-500'
                  : idx === mod.stage
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-slate-200'
              }`}
            />
          ))}
        </div>
      )}

      <div className="rounded-xl bg-slate-900 text-emerald-400 py-3 text-center font-mono text-4xl font-black tracking-wider border-2 border-slate-800 shadow-inner">
        {mod.solved ? 'OK' : activeStage.display}
      </div>

      <div className="grid grid-cols-4 gap-2">
        {activeStage.labels.map((label, idx) => (
          <button
            key={`${mod.stage}_${idx}_${label}`}
            type="button"
            disabled={mod.solved}
            onClick={() => {
              playButtonPress();
              onPressMemory?.(mod.id, idx + 1);
            }}
            className="min-h-[54px] rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 border-2 border-slate-300 text-xl font-black text-slate-900 flex flex-col items-center justify-center transition select-none"
          >
            <span>{label}</span>
            <span className="text-[9px] font-bold text-slate-400 leading-none mt-0.5">
              位{idx + 1}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function SimonCard({ mod, newlyUnlocked, onPressSimon }) {
  const [litColor, setLitColor] = useState(null);
  const [pressedColor, setPressedColor] = useState(null);

  useEffect(() => {
    if (mod.solved) {
      setLitColor(null);
      return undefined;
    }

    const activeSeq = mod.sequence.slice(0, mod.stage + 1);
    let cancelled = false;
    const timeouts = [];

    const runCycle = () => {
      if (cancelled) return;
      if (mod.inputIndex > 0) {
        const retry = setTimeout(runCycle, 1200);
        timeouts.push(retry);
        return;
      }

      activeSeq.forEach((color, idx) => {
        const onT = setTimeout(() => {
          if (!cancelled) setLitColor(color);
        }, idx * 650);
        const offT = setTimeout(() => {
          if (!cancelled) setLitColor(null);
        }, idx * 650 + 380);
        timeouts.push(onT, offT);
      });

      const nextCycle = setTimeout(runCycle, activeSeq.length * 650 + 1300);
      timeouts.push(nextCycle);
    };

    const startT = setTimeout(runCycle, 350);
    timeouts.push(startT);

    return () => {
      cancelled = true;
      timeouts.forEach((t) => clearTimeout(t));
    };
  }, [mod.solved, mod.stage, mod.inputIndex, mod.sequence]);

  return (
    <section
      className={`rounded-2xl border p-4 space-y-3 transition ${
        mod.solved ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      <ModuleCardHeader
        slot={mod.slot}
        title={`${MODULE_NAMES.simon}（第 ${mod.stage + 1}/3 轮）`}
        solved={mod.solved}
        newlyUnlocked={newlyUnlocked}
        icon={Zap}
      />

      {!mod.solved && (
        <div className="text-[11px] font-bold text-slate-500">
          当前已按 {mod.inputIndex} / {mod.stage + 1} 次
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 max-w-[260px] mx-auto">
        {SIMON_PADS.map((pad) => {
          const isActive = litColor === pad.id || pressedColor === pad.id;
          return (
            <button
              key={pad.id}
              type="button"
              disabled={mod.solved}
              onClick={() => {
                playSimonTone(pad.id);
                setPressedColor(pad.id);
                setTimeout(() => setPressedColor(null), 200);
                onPressSimon?.(mod.id, pad.id);
              }}
              className={`min-h-[68px] rounded-2xl border-2 text-white font-extrabold text-base flex items-center justify-center transition-all select-none ${
                isActive ? pad.active : pad.base
              } disabled:opacity-60`}
            >
              {pad.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function PasswordCard({ mod, newlyUnlocked, onStepColumn, onSubmitPassword }) {
  const currentWord = mod.columns.map((col, idx) => col[mod.indices[idx]]).join('');

  return (
    <section
      className={`rounded-2xl border p-4 space-y-3 transition ${
        mod.solved ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      <ModuleCardHeader
        slot={mod.slot}
        title={MODULE_NAMES.password}
        solved={mod.solved}
        newlyUnlocked={newlyUnlocked}
      />

      <div className="grid grid-cols-4 gap-2">
        {mod.columns.map((col, colIdx) => {
          const letter = col[mod.indices[colIdx]];
          return (
            <div key={colIdx} className="flex flex-col items-center gap-1">
              <button
                type="button"
                disabled={mod.solved}
                onClick={() => {
                  playButtonPress();
                  onStepColumn?.(mod.id, colIdx, -1);
                }}
                className="w-full min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 border border-slate-200 text-slate-700 flex items-center justify-center"
                aria-label={`第${colIdx + 1}列向上拨`}
              >
                <ChevronUp className="w-5 h-5" />
              </button>

              <div className="w-full h-12 rounded-xl bg-slate-900 text-emerald-400 font-mono text-2xl font-black flex items-center justify-center border border-slate-700">
                {letter}
              </div>

              <button
                type="button"
                disabled={mod.solved}
                onClick={() => {
                  playButtonPress();
                  onStepColumn?.(mod.id, colIdx, 1);
                }}
                className="w-full min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 border border-slate-200 text-slate-700 flex items-center justify-center"
                aria-label={`第${colIdx + 1}列向下拨`}
              >
                <ChevronDown className="w-5 h-5" />
              </button>
            </div>
          );
        })}
      </div>

      {!mod.solved && (
        <button
          type="button"
          onClick={() => {
            playButtonPress();
            onSubmitPassword?.(mod.id);
          }}
          className="w-full min-h-[46px] rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-sm font-bold transition"
        >
          确认提交单词（{currentWord}）
        </button>
      )}
    </section>
  );
}

export default function DefuserView({
  myBoard,
  remainingSec,
  onGoToIntel,
  onCutWire,
  onButtonRelease,
  onPressSymbol,
  onPressMemory,
  onPressSimon,
  onStepPasswordColumn,
  onSubmitPassword,
}) {
  const [shellCollapsed, setShellCollapsed] = useState(false);

  if (!myBoard) return null;

  const modules = myBoard.modules || [];
  const allSolved = modules.length > 0 && modules.every((m) => m.solved);

  return (
    <div className="px-3.5 pt-3 pb-24 space-y-3.5">
      {/* Own Half-Bomb Shell Info Bar */}
      <section className="rounded-2xl bg-slate-900 text-white px-3.5 py-2.5 shadow-sm">
        <button
          type="button"
          onClick={() => setShellCollapsed((prev) => !prev)}
          className="w-full flex items-center justify-between text-xs min-h-[32px]"
        >
          <span className="font-bold text-slate-200 flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-amber-400" />
            我的炸弹外壳信息（念给搭档听）
          </span>
          <span className="text-[11px] text-slate-400 flex items-center gap-0.5">
            {shellCollapsed ? '展开' : '收起'}
            {shellCollapsed ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </span>
        </button>

        {!shellCollapsed && myBoard.shell && (
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-slate-800/90 border border-slate-700 px-2 py-1.5">
              <div className="text-[10px] text-slate-400">我的序列号</div>
              <div className="font-mono text-sm font-extrabold tracking-wider text-amber-300">
                {myBoard.shell.serialNumber}
              </div>
            </div>
            <div className="rounded-xl bg-slate-800/90 border border-slate-700 px-2 py-1.5">
              <div className="text-[10px] text-slate-400 flex items-center justify-center gap-0.5">
                <BatteryCharging className="w-3 h-3" />
                电池数
              </div>
              <div className="text-sm font-extrabold text-sky-300">
                {myBoard.shell.batteries} 节
              </div>
            </div>
            <div className="rounded-xl bg-slate-800/90 border border-slate-700 px-2 py-1.5">
              <div className="text-[10px] text-slate-400 flex items-center justify-center gap-0.5">
                <Lightbulb className="w-3 h-3" />
                亮起指示灯
              </div>
              <div className="font-mono text-sm font-extrabold text-emerald-300">
                ● {myBoard.shell.indicator}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Cover-Fire Banner when player finished all own modules */}
      {allSolved && (
        <section className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 p-4 space-y-2.5 text-center">
          <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-emerald-800">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <span>本区已全数解除，请全力查看情报掩护搭档完成最后机关！</span>
          </div>
          <button
            type="button"
            onClick={() => {
              playClick();
              onGoToIntel?.();
            }}
            className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-sm font-bold flex items-center justify-center gap-2 transition"
          >
            <Radio className="w-4 h-4" />
            <span>立即切到「给搭档的情报」→</span>
          </button>
        </section>
      )}

      {/* Player's Sequential Modules (#1, #2, #3) */}
      <div className="space-y-3.5">
        {modules.map((mod) => {
          if (!mod.unlocked) {
            return <LockedModuleShield key={mod.id} mod={mod} />;
          }

          const newlyUnlocked = mod.slot > 1 && mod.unlocked && !mod.solved;

          switch (mod.type) {
            case 'wires':
              return (
                <WiresCard
                  key={mod.id}
                  mod={mod}
                  newlyUnlocked={newlyUnlocked}
                  onCutWire={onCutWire}
                />
              );
            case 'button':
              return (
                <ButtonCard
                  key={mod.id}
                  mod={mod}
                  newlyUnlocked={newlyUnlocked}
                  remainingSec={remainingSec}
                  onButtonRelease={onButtonRelease}
                />
              );
            case 'symbols':
              return (
                <SymbolsCard
                  key={mod.id}
                  mod={mod}
                  newlyUnlocked={newlyUnlocked}
                  onPressSymbol={onPressSymbol}
                />
              );
            case 'memory':
              return (
                <MemoryCard
                  key={mod.id}
                  mod={mod}
                  newlyUnlocked={newlyUnlocked}
                  onPressMemory={onPressMemory}
                />
              );
            case 'simon':
              return (
                <SimonCard
                  key={mod.id}
                  mod={mod}
                  newlyUnlocked={newlyUnlocked}
                  onPressSimon={onPressSimon}
                />
              );
            case 'password':
              return (
                <PasswordCard
                  key={mod.id}
                  mod={mod}
                  newlyUnlocked={newlyUnlocked}
                  onStepColumn={onStepPasswordColumn}
                  onSubmitPassword={onSubmitPassword}
                />
              );
            default:
              return null;
          }
        })}
      </div>
    </div>
  );
}
