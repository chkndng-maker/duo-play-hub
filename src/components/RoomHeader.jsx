import { useEffect, useState } from 'react';
import { Check, Copy, LogOut, Repeat, Volume2, VolumeX } from 'lucide-react';
import { isSoundMuted, playClick, toggleSoundMute } from '../utils/sound';

const ONLINE_THRESHOLD_MS = 10000;

export function copyInviteLink(roomId) {
  const url = `${window.location.origin}${window.location.pathname}?room=${roomId}`;
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(url).then(() => url).catch(() => fallbackCopy(url));
  }
  return Promise.resolve(fallbackCopy(url));
}

function fallbackCopy(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand('copy');
  } finally {
    document.body.removeChild(textarea);
  }
  return text;
}

export default function RoomHeader({
  room,
  myId,
  onSwitchGame,
  onLeaveRoom,
}) {
  const [copied, setCopied] = useState(false);
  const [muted, setMuted] = useState(isSoundMuted());
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 3000);
    return () => clearInterval(timer);
  }, []);

  if (!room) return null;

  const isHost = room.hostId === myId;
  const players = Object.values(room.players || {}).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  const gameTitle =
    room.currentGame === 'blind-sketch'
      ? '盲画拼接'
      : room.currentGame === 'bomb-defusal'
        ? '极速拆弹'
        : '选择游戏';

  const handleCopy = async () => {
    playClick();
    await copyInviteLink(room.roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleMute = () => {
    setMuted(toggleSoundMute());
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-slate-200/80 px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 rounded-xl bg-slate-900 text-white px-2.5 py-1 text-xs font-bold tracking-wider shrink-0">
            #{room.roomId}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 active:scale-95 text-[#E85D3F] border border-orange-200/80 px-3 py-1.5 text-xs font-semibold transition shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? '已复制链接' : '复制邀请链接'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isHost && room.currentGame && (
            <button
              type="button"
              onClick={() => {
                playClick();
                onSwitchGame?.();
              }}
              className="min-h-[44px] inline-flex items-center gap-1 rounded-xl bg-white hover:bg-slate-50 active:scale-95 border border-slate-200 text-slate-700 px-2.5 py-1.5 text-xs font-semibold transition"
              title="返回大厅切换游戏"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>切游戏</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleMute}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white hover:bg-slate-50 active:scale-95 border border-slate-200 text-slate-600 transition"
            aria-label={muted ? '取消静音' : '静音'}
            title={muted ? '取消静音' : '静音'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              onLeaveRoom?.();
            }}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white hover:bg-rose-50 hover:text-rose-600 active:scale-95 border border-slate-200 text-slate-500 transition"
            aria-label="退出房间"
            title="退出房间"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Player online status bar + current game pill */}
      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-x-auto">
          {players.map((p) => {
            const online = p.id === myId || now - (p.lastSeen || 0) < ONLINE_THRESHOLD_MS;
            const isMe = p.id === myId;
            return (
              <div
                key={p.id}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 border shrink-0 ${
                  isMe
                    ? 'bg-white border-slate-300 text-slate-800 font-semibold'
                    : 'bg-slate-100/80 border-slate-200/80 text-slate-700'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    online ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                />
                <span className="max-w-[96px] truncate">{p.name}</span>
                {p.id === room.hostId && (
                  <span className="text-[10px] font-bold text-[#E85D3F]">房主</span>
                )}
              </div>
            );
          })}
          {players.length < 2 && (
            <div className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 border border-dashed border-slate-300 text-slate-400 shrink-0">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <span>等好友进房...</span>
            </div>
          )}
        </div>

        <span className="inline-flex items-center rounded-full bg-slate-200/70 text-slate-600 px-2.5 py-1 text-[11px] font-semibold shrink-0">
          {gameTitle}
        </span>
      </div>
    </header>
  );
}
