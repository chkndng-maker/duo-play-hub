import { useState } from 'react';
import { Bomb, Check, Copy, Palette, Sparkles, UserPlus } from 'lucide-react';
import { copyInviteLink } from '../components/RoomHeader';
import { isLocalMode } from '../services/syncService';
import { playClick } from '../utils/sound';

export default function RoomLobby({ room, myId, onSelectGame }) {
  const [copied, setCopied] = useState(false);
  const isHost = room.hostId === myId;
  const players = Object.values(room.players || {});
  const isTwoPlayersReady = players.length >= 2;

  const handleCopy = async () => {
    playClick();
    await copyInviteLink(room.roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex-1 px-4 py-5 pb-24 space-y-5">
      {/* Waiting / Invite Banner */}
      {!isTwoPlayersReady ? (
        <section className="rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-200/80 p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E85D3F]">
                <UserPlus className="w-4 h-4" />
                <span>等待第 2 位玩家进房</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                复制邀请链接在另一个浏览器标签页打开，即可模拟异地双人联机（房间上限 2 人）。
              </p>
            </div>
            <div className="rounded-xl bg-white border border-orange-200 px-3 py-1.5 text-center shrink-0">
              <div className="text-[10px] font-bold text-slate-400">房间号</div>
              <div className="text-lg font-extrabold tracking-widest text-slate-900">
                {room.roomId}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="w-full min-h-[46px] rounded-xl bg-[#E85D3F] hover:bg-[#d84e31] active:scale-[0.98] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? '已复制专属邀请链接！去新标签页粘贴打开' : '一键复制邀请链接'}</span>
          </button>
        </section>
      ) : (
        <section className="rounded-2xl bg-emerald-50/80 border border-emerald-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>双人已就位，可以选游戏开玩啦！</span>
          </div>
          <span className="text-xs font-semibold text-emerald-700">2 / 2</span>
        </section>
      )}

      {/* Game Selection */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-extrabold text-slate-800">选择双人小游戏</h2>
          {!isHost && (
            <span className="text-xs font-semibold text-amber-600">等待房主选游戏...</span>
          )}
        </div>

        {/* Game 1: Blind Sketch */}
        <button
          type="button"
          disabled={!isHost}
          onClick={() => {
            playClick();
            onSelectGame?.('blind-sketch');
          }}
          className={`w-full text-left rounded-2xl border p-4 transition ${
            isHost
              ? 'bg-white border-slate-200 hover:border-[#E85D3F] hover:shadow-md active:scale-[0.99] cursor-pointer'
              : 'bg-white/90 border-slate-200/80 cursor-default'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-orange-100 text-[#E85D3F] flex items-center justify-center shrink-0">
              <Palette className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-slate-900">盲画拼接</h3>
                <span className="rounded-full bg-orange-100 text-[#E85D3F] px-2.5 py-0.5 text-[11px] font-bold">
                  {isHost ? '点击进入' : '可游玩'}
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                同一主题，一人画上半身、一人画下半身，完成后 3 秒倒计时拼合揭晓并生成海报！
              </p>
              <div className="pt-1 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-500">
                <span className="rounded-md bg-slate-100 px-2 py-0.5">同步盲画</span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5">接力盲画</span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5">海报存图</span>
              </div>
            </div>
          </div>
        </button>

        {/* Game 2: Speed Bomb Defusal (Unlocked!) */}
        <button
          type="button"
          disabled={!isHost}
          onClick={() => {
            playClick();
            onSelectGame?.('bomb-defusal');
          }}
          className={`w-full text-left rounded-2xl border p-4 transition ${
            isHost
              ? 'bg-white border-slate-200 hover:border-rose-500 hover:shadow-md active:scale-[0.99] cursor-pointer'
              : 'bg-white/90 border-slate-200/80 cursor-default'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Bomb className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-slate-900">极速拆弹</h3>
                <span className="rounded-full bg-rose-100 text-rose-600 px-2.5 py-0.5 text-[11px] font-bold">
                  {isHost ? '点击进入' : '可游玩'}
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                双向交叉解锁合作：每人各拆一半机关！你每拆完 1 关，立刻帮搭档开启下一关护盾与专属情报。
              </p>
              <div className="pt-1 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-500">
                <span className="rounded-md bg-slate-100 px-2 py-0.5">双向交叉解锁</span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5">单关互动情报卡</span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5">语音同步排雷</span>
              </div>
            </div>
          </div>
        </button>
        {/* Game Selection Footer Connection Status */}
      </section>

      <div className="pt-1 flex justify-end">
        <span className="inline-flex items-center rounded-full bg-slate-200/70 text-slate-600 px-2.5 py-0.5 text-[11px] font-semibold">
          {isLocalMode() ? '🟡 本地测试' : '🟢 云端联机'}
        </span>
      </div>
    </div>
  );
}
