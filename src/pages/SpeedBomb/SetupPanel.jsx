import { useState } from 'react';
import { Bomb, Check, Copy, Play, ShieldAlert, Sparkles } from 'lucide-react';
import { copyInviteLink } from '../../components/RoomHeader';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../../games/bomb/bombEngine';
import { playClick } from '../../utils/sound';

export default function SetupPanel({
  room,
  bomb,
  myId,
  onSelectDifficulty,
  onStartBomb,
}) {
  const [copied, setCopied] = useState(false);
  const isHost = room.hostId === myId;
  const playersMap = room.players || {};
  const playerCount = Object.keys(playersMap).length;
  const currentDiff = DIFFICULTIES[bomb.difficulty] || DIFFICULTIES.easy;

  const handleCopy = async () => {
    playClick();
    await copyInviteLink(room.roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex-1 px-4 py-4 pb-24 space-y-4">
      {/* Co-op Cross-Unlock Hero */}
      <section className="rounded-2xl bg-slate-900 text-white p-4 space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 text-rose-300 px-2.5 py-0.5 text-xs font-bold">
            <Bomb className="w-3.5 h-3.5" />
            <span>第 {bomb.round || 1} 局 · 双向交叉解锁</span>
          </div>
          <span className="text-xs font-bold text-slate-300">{currentDiff.label}</span>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-0.5">
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-slate-200">
            💣 每人拆一半
          </span>
          <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
            🔓 拆完解锁搭档下一关+情报
          </span>
          <span className="rounded-lg bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-200">
            ⚠️ 共享计时 · 最多错 2 次
          </span>
        </div>
      </section>

      {/* Symmetric Difficulty Selector */}
      <section className="rounded-2xl bg-white border border-slate-200/90 shadow-sm p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            选择合作难度（共 4 阶）
          </h3>
          {!isHost && <span className="text-[11px] text-slate-400">由房主选择</span>}
        </div>

        <div className="grid grid-cols-1 gap-2">
          {DIFFICULTY_ORDER.map((diffId) => {
            const diff = DIFFICULTIES[diffId];
            const active = bomb.difficulty === diffId;
            return (
              <button
                key={diffId}
                type="button"
                disabled={!isHost}
                onClick={() => {
                  playClick();
                  onSelectDifficulty?.(diffId);
                }}
                className={`min-h-[60px] text-left rounded-xl border px-3.5 py-2.5 transition flex items-center justify-between gap-3 ${
                  active
                    ? 'bg-rose-50/80 border-rose-500 ring-1 ring-rose-500'
                    : 'bg-slate-50/70 border-slate-200'
                } ${isHost ? 'active:scale-[0.99] cursor-pointer' : 'cursor-default'}`}
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-slate-900">{diff.label}</span>
                    {active && <Sparkles className="w-3.5 h-3.5 text-rose-500" />}
                  </div>
                  <p className="text-xs text-slate-500">{diff.desc}</p>
                </div>

                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-extrabold shrink-0 ${
                    active ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  每人 {diff.perPlayer} 关
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Start Button */}
      {playerCount < 2 ? (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-2.5 text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
            <ShieldAlert className="w-4 h-4" />
            <span>还差 1 位搭档进房才能启动拆弹</span>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="w-full min-h-[46px] rounded-xl bg-[#E85D3F] text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? '链接已复制！' : '复制链接发给搭档'}</span>
          </button>
        </div>
      ) : isHost ? (
        <button
          type="button"
          onClick={() => {
            playClick();
            onStartBomb?.();
          }}
          className="w-full min-h-[54px] rounded-2xl bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-bold text-base shadow-md shadow-rose-500/25 flex items-center justify-center gap-2 transition"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>双人同步开拆（{currentDiff.shortLabel}）</span>
        </button>
      ) : (
        <div className="rounded-2xl bg-slate-100 border border-slate-200 py-3.5 px-4 text-center text-sm font-semibold text-slate-600">
          等待房主点击「双人同步开拆」...
        </div>
      )}
    </div>
  );
}
