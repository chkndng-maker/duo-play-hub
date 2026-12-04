import { Flame, LayoutGrid, RefreshCw, ShieldCheck, TrendingUp } from 'lucide-react';
import {
  DIFFICULTIES,
  MODULE_NAMES,
  formatBombTime,
  getNextDifficulty,
} from '../../games/bomb/bombEngine';
import { playClick } from '../../utils/sound';

export default function ResultPanel({
  room,
  bomb,
  myId,
  onPlayNextDifficulty,
  onPlayAgain,
  onBackToLobby,
}) {
  const isHost = room.hostId === myId;
  const defused = bomb.outcome === 'defused';
  const diff = DIFFICULTIES[bomb.difficulty] || DIFFICULTIES.easy;
  const nextDiffId = getNextDifficulty(diff.id);
  const nextDiff = nextDiffId ? DIFFICULTIES[nextDiffId] : null;

  const players = room.players || {};
  const boardList = Object.values(bomb.boards || {});
  const totalSolved = boardList.reduce(
    (sum, b) => sum + (b.modules || []).filter((m) => m.solved).length,
    0
  );
  const totalModules = boardList.reduce((sum, b) => sum + (b.modules || []).length, 0);

  const explodedModuleLabel = bomb.explodedModule
    ? MODULE_NAMES[bomb.explodedModule] || bomb.explodedModule
    : null;
  const explodedPlayerName = bomb.explodedByPlayerId
    ? players[bomb.explodedByPlayerId]?.name
    : null;

  return (
    <div className="flex-1 px-4 py-5 pb-24 space-y-4">
      {/* Co-op Outcome Hero */}
      <section
        className={`rounded-3xl p-6 text-center space-y-3 border shadow-sm ${
          defused
            ? 'bg-gradient-to-b from-emerald-50 to-white border-emerald-200'
            : 'bg-gradient-to-b from-rose-50 to-white border-rose-200'
        }`}
      >
        <div
          className={`w-16 h-16 rounded-3xl mx-auto flex items-center justify-center ${
            defused ? 'bg-emerald-500 text-white' : 'bg-rose-600 text-white'
          }`}
        >
          {defused ? <ShieldCheck className="w-9 h-9" /> : <Flame className="w-9 h-9" />}
        </div>

        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {diff.label} · 第 {bomb.round || 1} 局
          </div>
          <h2
            className={`text-2xl font-black ${
              defused ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {defused ? '双人协力拆弹成功！' : '炸弹爆炸！'}
          </h2>
          {!defused && (
            <p className="text-sm font-bold text-rose-600">
              {bomb.explodedReason === 'timeout'
                ? '倒计时归零，未能及时解除全部机关'
                : `累计 3 次失误（${
                    explodedPlayerName ? `${explodedPlayerName} 的 ` : ''
                  }${explodedModuleLabel || '未知机关'} 引爆）`}
            </p>
          )}
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-2 pt-2">
          <div className="rounded-2xl bg-white border border-slate-200/80 py-2.5 px-2">
            <div className="text-[11px] text-slate-400 font-semibold">剩余时间</div>
            <div className="font-mono text-lg font-black text-slate-900">
              {defused ? formatBombTime(bomb.finalRemainingSec ?? 0) : '00:00'}
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200/80 py-2.5 px-2">
            <div className="text-[11px] text-slate-400 font-semibold">总失误</div>
            <div className="text-lg font-black text-slate-900">{bomb.strikes} 次</div>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200/80 py-2.5 px-2">
            <div className="text-[11px] text-slate-400 font-semibold">总拆除</div>
            <div className="text-lg font-black text-slate-900">
              {totalSolved}/{totalModules}
            </div>
          </div>
        </div>
      </section>

      {/* Per-Player Contribution Breakdown */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5 text-xs">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          各自拆除战绩
        </div>
        {boardList.map((b) => {
          const pName = players[b.playerId]?.name || '玩家';
          const solved = (b.modules || []).filter((m) => m.solved).length;
          const total = (b.modules || []).length;
          return (
            <div key={b.playerId} className="flex items-center justify-between">
              <span className="font-bold text-slate-700">
                {pName}
                {b.playerId === myId ? '（你）' : ''}
              </span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-extrabold text-slate-900">
                {solved} / {total} 机关
              </span>
            </div>
          );
        })}
      </section>

      {/* Host Actions */}
      {isHost ? (
        <div className="space-y-2.5">
          {defused && nextDiff && (
            <button
              type="button"
              onClick={() => {
                playClick();
                onPlayNextDifficulty?.(nextDiff.id);
              }}
              className="w-full min-h-[52px] rounded-2xl bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-bold text-sm shadow-md shadow-rose-500/25 flex items-center justify-center gap-2 transition"
            >
              <TrendingUp className="w-5 h-5" />
              <span>挑战下一难度（{nextDiff.label}）</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                playClick();
                onPlayAgain?.();
              }}
              className={`min-h-[48px] rounded-2xl active:scale-[0.98] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 px-3 transition ${
                defused && nextDiff
                  ? 'bg-slate-900 hover:bg-slate-800 text-white'
                  : 'bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-500/20'
              }`}
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span>再来一局</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                onBackToLobby?.();
              }}
              className="min-h-[48px] rounded-2xl bg-white hover:bg-slate-50 active:scale-[0.98] border border-slate-200 text-slate-700 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 px-3 transition"
            >
              <LayoutGrid className="w-4 h-4 shrink-0" />
              <span>返回游戏大厅</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-100 border border-slate-200 py-3.5 px-4 text-center text-xs font-semibold text-slate-500">
          等待房主发起下一局或切换难度...
        </div>
      )}
    </div>
  );
}
