import { useState } from 'react';
import { ChevronDown, Smile } from 'lucide-react';
import { playEmoji } from '../utils/sound';

const QUICK_EMOJIS = ['😂', '❓', '💀', '👏', '💢', '❤️'];

export default function EmojiBar({ onSendEmoji }) {
  const [expanded, setExpanded] = useState(false);

  const handleEmojiClick = (emoji) => {
    playEmoji();
    onSendEmoji?.(emoji);
  };

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-full max-w-[480px] px-3.5 z-40 pointer-events-none">
      <div className="flex justify-end">
        {!expanded ? (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="pointer-events-auto min-h-[46px] px-4 rounded-full bg-white/95 backdrop-blur-md border border-slate-200 shadow-lg flex items-center gap-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 transition"
          >
            <Smile className="w-4 h-4 text-[#E85D3F]" />
            <span>发表情</span>
          </button>
        ) : (
          <div className="pointer-events-auto w-full rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-xl p-1.5 flex items-center justify-between gap-1">
            <div className="flex items-center justify-around flex-1 gap-1">
              {QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleEmojiClick(emoji)}
                  className="min-h-[44px] min-w-[44px] flex-1 rounded-xl hover:bg-orange-50 active:scale-90 text-2xl flex items-center justify-center transition"
                  aria-label={`发送表情 ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-500 flex items-center justify-center shrink-0 transition"
              aria-label="收起表情栏"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
