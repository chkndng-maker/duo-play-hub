import { useState } from 'react';
import { ArrowUpDown, Check, Copy, Pencil, Play, RefreshCw, Sparkles } from 'lucide-react';
import { copyInviteLink } from '../../components/RoomHeader';
import { playClick } from '../../utils/sound';

export default function SetupPanel({
  room,
  sketch,
  myId,
  onRerollPrompt,
  onSetCustomPrompt,
  onChangeMode,
  onSwapRoles,
  onStartDrawing,
}) {
  const [editingCustom, setEditingCustom] = useState(false);
  const [customText, setCustomText] = useState('');
  const [copied, setCopied] = useState(false);

  const isHost = room.hostId === myId;
  const playersMap = room.players || {};
  const playerCount = Object.keys(playersMap).length;
  const topPlayer = playersMap[sketch.topPlayerId];
  const bottomPlayer = playersMap[sketch.bottomPlayerId];

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const trimmed = customText.trim();
    if (!trimmed) return;
    playClick();
    onSetCustomPrompt?.(trimmed);
    setEditingCustom(false);
    setCustomText('');
  };

  const handleCopy = async () => {
    playClick();
    await copyInviteLink(room.roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex-1 px-4 py-4 pb-24 space-y-4">
      {/* Round & Prompt Card */}
      <section className="rounded-2xl bg-white border border-slate-200/90 shadow-sm p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 text-[#E85D3F] px-2.5 py-1 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            第 {sketch.round || 1} 局主题
          </span>
          {isHost && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  onRerollPrompt?.();
                }}
                className="min-h-[44px] inline-flex items-center gap-1 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 px-3 text-xs font-bold transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>换一题</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setEditingCustom((prev) => !prev);
                  setCustomText(sketch.prompt || '');
                }}
                className="min-h-[44px] inline-flex items-center gap-1 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 px-3 text-xs font-bold transition"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>自定义</span>
              </button>
            </div>
          )}
        </div>

        <div className="rounded-xl bg-[#FAF8F5] border border-slate-200/70 px-4 py-4 text-center">
          <div className="text-xl font-extrabold text-slate-900">《{sketch.prompt}》</div>
        </div>

        {isHost && editingCustom && (
          <form onSubmit={handleCustomSubmit} className="flex items-center gap-2 pt-1">
            <input
              type="text"
              maxLength={24}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="输入任意搞笑题目（最多24字）"
              className="flex-1 min-h-[44px] rounded-xl bg-slate-50 border border-slate-200 px-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#E85D3F]/30"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-xs font-bold shrink-0"
            >
              确定
            </button>
          </form>
        )}
      </section>

      {/* Mode Selector */}
      <section className="rounded-2xl bg-white border border-slate-200/90 shadow-sm p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">作画模式</h3>
          {!isHost && <span className="text-[11px] text-slate-400">由房主切换</span>}
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            {
              key: 'sync',
              title: '同步盲画',
              badge: '默认',
              desc: '同时开画无需等待，接缝处有对齐参考锚点',
            },
            {
              key: 'relay',
              title: '接力盲画',
              badge: '接缝透视',
              desc: '上半先画完，底边 15px 透给下半身接力',
            },
          ].map((item) => {
            const active = sketch.mode === item.key;
            return (
              <button
                key={item.key}
                type="button"
                disabled={!isHost}
                onClick={() => {
                  playClick();
                  onChangeMode?.(item.key);
                }}
                className={`min-h-[84px] text-left rounded-xl border p-3 transition flex flex-col justify-between ${
                  active
                    ? 'bg-orange-50/70 border-[#E85D3F] ring-1 ring-[#E85D3F]'
                    : 'bg-slate-50/70 border-slate-200'
                } ${isHost ? 'active:scale-[0.98] cursor-pointer' : 'cursor-default'}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-extrabold text-slate-900">{item.title}</span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      active ? 'bg-[#E85D3F] text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug mt-1">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Role Assignment */}
      <section className="rounded-2xl bg-white border border-slate-200/90 shadow-sm p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">分工安排</h3>
          {isHost && (
            <button
              type="button"
              onClick={() => {
                playClick();
                onSwapRoles?.();
              }}
              className="min-h-[44px] inline-flex items-center gap-1 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 px-3 text-xs font-bold transition"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>互换上下半身</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          <div className="rounded-xl bg-sky-50/70 border border-sky-200/80 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-sky-700">上半身画手</span>
              {sketch.mode === 'relay' && (
                <span className="ml-2 text-[11px] text-sky-600">（先画）</span>
              )}
            </div>
            <span className="text-sm font-extrabold text-slate-800">
              {topPlayer ? `${topPlayer.name}${topPlayer.id === myId ? '（你）' : ''}` : '待加入'}
            </span>
          </div>

          <div className="rounded-xl bg-violet-50/70 border border-violet-200/80 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-violet-700">下半身画手</span>
              {sketch.mode === 'relay' && (
                <span className="ml-2 text-[11px] text-violet-600">（后画）</span>
              )}
            </div>
            <span className="text-sm font-extrabold text-slate-800">
              {bottomPlayer
                ? `${bottomPlayer.name}${bottomPlayer.id === myId ? '（你）' : ''}`
                : '待加入'}
            </span>
          </div>
        </div>
      </section>

      {/* Start Action */}
      {playerCount < 2 ? (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-2.5 text-center">
          <p className="text-xs font-bold text-amber-800">还差 1 位好友进入房间才能开画</p>
          <button
            type="button"
            onClick={handleCopy}
            className="w-full min-h-[46px] rounded-xl bg-[#E85D3F] text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? '链接已复制！' : '复制链接发给好友'}</span>
          </button>
        </div>
      ) : isHost ? (
        <button
          type="button"
          onClick={() => {
            playClick();
            onStartDrawing?.();
          }}
          className="w-full min-h-[54px] rounded-2xl bg-[#E85D3F] hover:bg-[#d84e31] active:scale-[0.98] text-white font-bold text-base shadow-md shadow-orange-500/20 flex items-center justify-center gap-2 transition"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>开始盲画</span>
        </button>
      ) : (
        <div className="rounded-2xl bg-slate-100 border border-slate-200 py-3.5 px-4 text-center text-sm font-semibold text-slate-600">
          等待房主点击「开始盲画」...
        </div>
      )}
    </div>
  );
}
