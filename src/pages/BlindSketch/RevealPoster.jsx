import { useEffect, useState } from 'react';
import { ArrowUpDown, Download, LayoutGrid, Smartphone } from 'lucide-react';
import { generatePoster } from '../../utils/posterGenerator';
import { playClick } from '../../utils/sound';

export default function RevealPoster({
  room,
  sketch,
  myId,
  onPlayAgainSwapped,
  onBackToLobby,
}) {
  const [posterUrl, setPosterUrl] = useState(null);
  const [generating, setGenerating] = useState(true);

  const isHost = room.hostId === myId;
  const players = room.players || {};
  const topName = players[sketch.topPlayerId]?.name || '神秘玩家';
  const bottomName = players[sketch.bottomPlayerId]?.name || '神秘玩家';
  const topImageData = sketch.submissions?.top?.imageData;
  const bottomImageData = sketch.submissions?.bottom?.imageData;

  useEffect(() => {
    let cancelled = false;
    setGenerating(true);

    generatePoster({
      topImageData,
      bottomImageData,
      prompt: sketch.prompt,
      topPlayerName: topName,
      bottomPlayerName: bottomName,
      dateStr: new Date().toLocaleDateString('zh-CN'),
      mode: sketch.mode,
    })
      .then((url) => {
        if (!cancelled) {
          setPosterUrl(url);
          setGenerating(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setGenerating(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [topImageData, bottomImageData, sketch.prompt, sketch.mode, topName, bottomName]);

  const handleDownload = () => {
    if (!posterUrl) return;
    playClick();
    const link = document.createElement('a');
    link.href = posterUrl;
    const safeTitle = (sketch.prompt || '盲画拼接').replace(/[\\/:*?"<>|]/g, '_');
    link.download = `DuoPlay_${safeTitle}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex-1 px-4 py-4 pb-24 space-y-4">
      <div className="text-center space-y-1">
        <span className="inline-block rounded-full bg-emerald-100 text-emerald-700 px-3 py-0.5 text-xs font-bold">
          灵魂大作拼合完成！
        </span>
        <h2 className="text-lg font-extrabold text-slate-900">《{sketch.prompt}》</h2>
      </div>

      {/* Rendered Composite Poster as <img> for native mobile long-press save */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-md p-2.5 animate-merge-top">
        {generating ? (
          <div className="aspect-[680/1260] w-full rounded-xl bg-slate-100 flex items-center justify-center text-sm font-semibold text-slate-500">
            正在合成高清海报...
          </div>
        ) : posterUrl ? (
          <img
            src={posterUrl}
            alt={`盲画拼接海报：${sketch.prompt}`}
            className="w-full h-auto rounded-xl block"
          />
        ) : (
          /* Fallback seamless stack if poster data URL failed */
          <div className="w-full rounded-xl overflow-hidden bg-white border border-slate-200">
            {topImageData && <img src={topImageData} alt="上半身" className="w-full block" />}
            {bottomImageData && <img src={bottomImageData} alt="下半身" className="w-full block" />}
          </div>
        )}
      </div>

      <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
        <Smartphone className="w-3.5 h-3.5" />
        <span>手机端可直接长按上方海报图片保存到相册</span>
      </p>

      {/* Action Buttons */}
      <div className="space-y-2.5">
        <button
          type="button"
          disabled={!posterUrl}
          onClick={handleDownload}
          className="w-full min-h-[50px] rounded-2xl bg-[#E85D3F] hover:bg-[#d84e31] disabled:opacity-50 active:scale-[0.98] text-white font-bold text-base shadow-md shadow-orange-500/20 flex items-center justify-center gap-2 transition"
        >
          <Download className="w-5 h-5" />
          <span>保存成海报 (PNG)</span>
        </button>

        {isHost ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                playClick();
                onPlayAgainSwapped?.();
              }}
              className="min-h-[48px] rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 px-3 transition"
            >
              <ArrowUpDown className="w-4 h-4 shrink-0" />
              <span>互换上下半身再来一局</span>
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
        ) : (
          <div className="rounded-2xl bg-slate-100 border border-slate-200 py-3 px-4 text-center text-xs font-semibold text-slate-500">
            保存好海报后，可等房主开启下一局或切换其他游戏
          </div>
        )}
      </div>
    </div>
  );
}
