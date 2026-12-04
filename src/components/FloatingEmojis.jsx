export default function FloatingEmojis({ items }) {
  if (!items || items.length === 0) return null;

  return (
    <div className="fixed inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] pointer-events-none z-50 overflow-hidden">
      {items.map((item) => (
        <div
          key={item.id}
          style={{ left: `${item.leftPercent}%` }}
          className="absolute bottom-20 -translate-x-1/2 animate-float-emoji flex flex-col items-center"
        >
          <div className="rounded-full bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-lg px-3 py-1.5 flex items-center gap-1.5">
            <span className="text-2xl leading-none">{item.emoji}</span>
            <span className="text-xs font-semibold text-slate-700 max-w-[90px] truncate">
              {item.senderName}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
