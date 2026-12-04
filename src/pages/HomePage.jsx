import { useState } from 'react';
import { ArrowRight, Dices, PlusCircle, Sparkles, Users } from 'lucide-react';
import { generateDefaultNickname } from '../utils/nickname';
import { playClick } from '../utils/sound';
import { isLocalMode } from '../services/syncService';

export default function HomePage({
  initialRoomCode = '',
  initialNickname = '',
  errorMsg = '',
  onCreateRoom,
  onJoinRoom,
  onClearInviteCode,
}) {
  const [nickname, setNickname] = useState(() => initialNickname || generateDefaultNickname());
  const [roomInput, setRoomInput] = useState(initialRoomCode || '');
  const [localError, setLocalError] = useState('');

  const inviteMode = Boolean(initialRoomCode);
  const displayError = localError || errorMsg;

  const handleRerollNickname = () => {
    playClick();
    setNickname(generateDefaultNickname());
  };

  const handleCreate = (e) => {
    e?.preventDefault();
    playClick();
    setLocalError('');
    const finalName = nickname.trim() || generateDefaultNickname();
    setNickname(finalName);
    onCreateRoom?.(finalName);
  };

  const handleJoin = (e) => {
    e?.preventDefault();
    playClick();
    setLocalError('');
    const cleanCode = (inviteMode ? initialRoomCode : roomInput).trim();
    if (!/^\d{4}$/.test(cleanCode)) {
      setLocalError('请输入 4 位数字房间号');
      return;
    }
    const finalName = nickname.trim() || generateDefaultNickname();
    setNickname(finalName);
    onJoinRoom?.(cleanCode, finalName);
  };

  return (
    <div className="flex-1 flex flex-col justify-between px-5 py-6">
      <div className="space-y-6">
        {/* Brand Hero */}
        <div className="pt-2 space-y-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-100/80 text-[#E85D3F] px-3 py-1 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>DuoPlay · 异地双人小游戏大厅</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            发个链接，隔空开玩
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed">
            无需登录注册，起个昵称就能开房。房内可随时切换小游戏，目前支持《盲画拼接》。
          </p>
        </div>

        {/* Nickname Card */}
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-sm p-4 space-y-2.5">
          <label
            htmlFor="nickname-input"
            className="block text-xs font-bold uppercase tracking-wider text-slate-400"
          >
            你的昵称
          </label>
          <div className="flex items-center gap-2">
            <input
              id="nickname-input"
              type="text"
              maxLength={14}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="输入昵称（留空自动生成）"
              className="flex-1 min-h-[46px] rounded-xl bg-slate-50 border border-slate-200 px-3.5 text-base font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#E85D3F]/30 focus:border-[#E85D3F]"
            />
            <button
              type="button"
              onClick={handleRerollNickname}
              className="min-h-[46px] min-w-[46px] rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 flex items-center justify-center transition shrink-0"
              title="随机换个昵称"
              aria-label="随机换个昵称"
            >
              <Dices className="w-5 h-5" />
            </button>
          </div>
        </section>

        {/* Error Alert */}
        {displayError && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-700"
          >
            {displayError}
          </div>
        )}

        {/* Invite Link Direct Confirm vs Home Create/Join */}
        {inviteMode ? (
          <form
            onSubmit={handleJoin}
            className="rounded-2xl bg-white border-2 border-[#E85D3F]/30 shadow-sm p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#E85D3F]">收到好友邀请</p>
                <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
                  加入房间 #{initialRoomCode}
                </h2>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-orange-50 text-[#E85D3F] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[50px] rounded-2xl bg-[#E85D3F] hover:bg-[#d84e31] active:scale-[0.98] text-white font-bold text-base shadow-md shadow-orange-500/20 flex items-center justify-center gap-2 transition"
            >
              <span>确认昵称并进入房间</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                setLocalError('');
                setRoomInput('');
                onClearInviteCode?.();
              }}
              className="w-full min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-semibold transition"
            >
              返回首页自己创建房间
            </button>
          </form>
        ) : (
          <div className="space-y-3.5">
            <button
              type="button"
              onClick={handleCreate}
              className="w-full min-h-[54px] rounded-2xl bg-[#E85D3F] hover:bg-[#d84e31] active:scale-[0.98] text-white font-bold text-base shadow-md shadow-orange-500/20 flex items-center justify-center gap-2 transition"
            >
              <PlusCircle className="w-5 h-5" />
              <span>创建双人房间</span>
            </button>

            <form
              onSubmit={handleJoin}
              className="rounded-2xl bg-white border border-slate-200/80 shadow-sm p-4 space-y-3"
            >
              <label
                htmlFor="room-code-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-400"
              >
                或输入 4 位房间号加入
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="room-code-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  value={roomInput}
                  onChange={(e) => {
                    setLocalError('');
                    setRoomInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                  }}
                  placeholder="例如 4829"
                  className="flex-1 min-h-[46px] rounded-xl bg-slate-50 border border-slate-200 px-3.5 text-lg font-extrabold tracking-[0.25em] text-slate-800 placeholder:tracking-normal placeholder:font-medium placeholder:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
                <button
                  type="submit"
                  className="min-h-[46px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-white text-sm font-bold transition shrink-0"
                >
                  加入
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      <footer className="pt-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/70 text-slate-600 px-3 py-1 text-[11px] font-semibold">
          <span>{isLocalMode() ? '🟡 本地测试' : '🟢 云端联机'}</span>
        </span>
      </footer>
    </div>
  );
}
