import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Eraser, Send, Trash2, Undo2 } from 'lucide-react';
import { playClick, playSubmit } from '../../utils/sound';

const LOGICAL_WIDTH = 600;
const LOGICAL_HEIGHT = 480;
const RELAY_SEAM_LOGICAL_PX = 22; // ~15px visually on mobile width
const MAX_UNDO_STEPS = 20;

const BRUSH_COLORS = [
  { label: '炭黑', hex: '#1E293B' },
  { label: '珊瑚红', hex: '#EF4444' },
  { label: '琥珀黄', hex: '#F59E0B' },
  { label: '草木绿', hex: '#22C55E' },
  { label: '晴空蓝', hex: '#3B82F6' },
  { label: '葡萄紫', hex: '#A855F7' },
];

const BRUSH_SIZES = [
  { label: '细', width: 4, dotClass: 'w-2 h-2' },
  { label: '中', width: 10, dotClass: 'w-3.5 h-3.5' },
  { label: '粗', width: 20, dotClass: 'w-5 h-5' },
];

/**
 * Independent CSS/SVG anchor overlay for Sync mode.
 * Kept strictly separate from <canvas> so composite artwork has clean seams.
 */
function SeamAnchorOverlay({ role }) {
  const isTop = role === 'top';
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
    >
      <svg
        viewBox="0 0 600 480"
        preserveAspectRatio="none"
        className="w-full h-full"
      >
        {/* Subtle dashed seam edge indicator */}
        <line
          x1="0"
          y1={isTop ? 477 : 3}
          x2="600"
          y2={isTop ? 477 : 3}
          stroke="#FB923C"
          strokeWidth="2"
          strokeDasharray="8 6"
          strokeOpacity="0.65"
        />

        {/* Two alignment anchor points at 35% (210) and 65% (390) */}
        {[210, 390].map((cx) => {
          const cy = isTop ? 468 : 12;
          return (
            <g key={cx}>
              <line
                x1={cx}
                y1={isTop ? 452 : 0}
                x2={cx}
                y2={isTop ? 480 : 28}
                stroke="#EA580C"
                strokeWidth="2.5"
                strokeDasharray="4 3"
                strokeOpacity="0.75"
              />
              <circle
                cx={cx}
                cy={cy}
                r="7"
                fill="#FFF7ED"
                stroke="#EA580C"
                strokeWidth="2.5"
              />
            </g>
          );
        })}
      </svg>

      <div
        className={`absolute left-1/2 -translate-x-1/2 ${
          isTop ? 'bottom-1.5' : 'top-1.5'
        } rounded-full bg-orange-50/90 border border-orange-200 px-2.5 py-0.5 text-[10px] font-bold text-orange-700 whitespace-nowrap shadow-xs`}
      >
        {isTop ? '▼ 接缝对齐参考点（不会画进成品）' : '▲ 接缝对齐参考点（不会画进成品）'}
      </div>
    </div>
  );
}

export default function DrawingCanvas({
  sketch,
  myId,
  partnerName,
  onSubmitDrawing,
}) {
  const canvasRef = useRef(null);
  const undoStackRef = useRef([]);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef(null);

  const [color, setColor] = useState(BRUSH_COLORS[0].hex);
  const [brushSize, setBrushSize] = useState(BRUSH_SIZES[1].width);
  const [isEraser, setIsEraser] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [hasStroke, setHasStroke] = useState(false);

  const isTop = sketch.topPlayerId === myId;
  const role = isTop ? 'top' : 'bottom';
  const mySubmission = sketch.submissions?.[role];
  const partnerRole = isTop ? 'bottom' : 'top';
  const partnerSubmission = sketch.submissions?.[partnerRole];

  const isRelay = sketch.mode === 'relay';
  const topSubmitted = Boolean(sketch.submissions?.top?.submitted);
  const waitingForTopInRelay = isRelay && !isTop && !topSubmitted;
  const alreadySubmitted = Boolean(mySubmission?.submitted);

  // Fill canvas with pure white background and seed undo stack
  const initWhiteCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    const snapshot = ctx.getImageData(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    undoStackRef.current = [snapshot];
    setCanUndo(false);
    setHasStroke(false);
  }, []);

  useEffect(() => {
    if (!waitingForTopInRelay && !alreadySubmitted) {
      initWhiteCanvas();
    }
  }, [sketch.round, role, waitingForTopInRelay, alreadySubmitted, initWhiteCanvas]);

  const pushUndoSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const snapshot = ctx.getImageData(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    const stack = undoStackRef.current;
    stack.push(snapshot);
    if (stack.length > MAX_UNDO_STEPS + 1) {
      stack.shift();
    }
    setCanUndo(stack.length > 1);
  };

  const getLogicalCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_WIDTH / rect.width;
    const scaleY = LOGICAL_HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const drawSegment = (from, to) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = isEraser ? '#FFFFFF' : color;
    ctx.lineWidth = isEraser ? brushSize * 1.8 : brushSize;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.restore();
  };

  const handlePointerDown = (e) => {
    if (alreadySubmitted || waitingForTopInRelay) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture?.(e.pointerId);
    const point = getLogicalCoords(e);
    isDrawingRef.current = true;
    lastPointRef.current = point;
    drawSegment(point, { x: point.x + 0.01, y: point.y + 0.01 });
    setHasStroke(true);
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current || alreadySubmitted) return;
    e.preventDefault();
    const point = getLogicalCoords(e);
    if (lastPointRef.current) {
      drawSegment(lastPointRef.current, point);
    }
    lastPointRef.current = point;
  };

  const handlePointerEnd = (e) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    isDrawingRef.current = false;
    lastPointRef.current = null;
    pushUndoSnapshot();
  };

  const handleUndo = () => {
    const stack = undoStackRef.current;
    if (stack.length <= 1) return;
    playClick();
    stack.pop();
    const previous = stack[stack.length - 1];
    const canvas = canvasRef.current;
    if (canvas && previous) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.putImageData(previous, 0, 0);
    }
    setCanUndo(stack.length > 1);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    playClick();
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    pushUndoSnapshot();
  };

  const canvasToOptimizedDataUrl = (canvasEl, quality = 0.85) => {
    try {
      const webpUrl = canvasEl.toDataURL('image/webp', quality);
      if (webpUrl.startsWith('data:image/webp')) {
        return webpUrl;
      }
    } catch {
      // Fallback to PNG if browser does not support WebP encoding
    }
    return canvasEl.toDataURL('image/png');
  };

  const handleSubmit = () => {
    const canvas = canvasRef.current;
    if (!canvas || alreadySubmitted) return;
    playSubmit();

    const imageData = canvasToOptimizedDataUrl(canvas, 0.85);
    let seamStrip = null;

    if (isRelay && isTop) {
      const stripCanvas = document.createElement('canvas');
      stripCanvas.width = LOGICAL_WIDTH;
      stripCanvas.height = RELAY_SEAM_LOGICAL_PX;
      const stripCtx = stripCanvas.getContext('2d');
      stripCtx.fillStyle = '#FFFFFF';
      stripCtx.fillRect(0, 0, LOGICAL_WIDTH, RELAY_SEAM_LOGICAL_PX);
      stripCtx.drawImage(
        canvas,
        0,
        LOGICAL_HEIGHT - RELAY_SEAM_LOGICAL_PX,
        LOGICAL_WIDTH,
        RELAY_SEAM_LOGICAL_PX,
        0,
        0,
        LOGICAL_WIDTH,
        RELAY_SEAM_LOGICAL_PX
      );
      seamStrip = canvasToOptimizedDataUrl(stripCanvas, 0.85);
    }

    onSubmitDrawing?.(role, imageData, seamStrip);
  };

  // Partner status copy
  let partnerStatusText = `${partnerName || '好友'} 正在认真作画...`;
  let partnerDone = false;
  if (partnerSubmission?.submitted) {
    partnerStatusText = `${partnerName || '好友'} 已画完，等你揭晓！`;
    partnerDone = true;
  } else if (isRelay && isTop && !alreadySubmitted) {
    partnerStatusText = `${partnerName || '好友'} 正在等你画完上半身接力`;
  }

  return (
    <div className="flex-1 px-3.5 py-3 pb-24 space-y-3">
      {/* Top Info Banner */}
      <div className="rounded-2xl bg-white border border-slate-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                isTop ? 'bg-sky-100 text-sky-700' : 'bg-violet-100 text-violet-700'
              }`}
            >
              {isTop ? '你画上半身' : '你画下半身'}
            </span>
            <span className="text-xs font-bold text-slate-400">
              {isRelay ? '接力模式' : '同步盲画'}
            </span>
          </div>
          <div className="text-sm font-extrabold text-slate-900 truncate mt-0.5">
            题目：《{sketch.prompt}》
          </div>
        </div>

        <div
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shrink-0 ${
            partnerDone
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-amber-50 text-amber-700 border border-amber-200/80'
          }`}
        >
          {partnerDone ? (
            <CheckCircle2 className="w-3.5 h-3.5" />
          ) : (
            <Clock className="w-3.5 h-3.5 animate-pulse" />
          )}
          <span className="max-w-[140px] truncate">{partnerStatusText}</span>
        </div>
      </div>

      {/* Relay Waiting Screen (Bottom player waits while Top player draws) */}
      {waitingForTopInRelay ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 mx-auto flex items-center justify-center">
            <Clock className="w-6 h-6 animate-spin" style={{ animationDuration: '4s' }} />
          </div>
          <h3 className="text-base font-extrabold text-slate-900">
            接力模式：等待 {partnerName || '上半身画手'} 完稿
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            对方画完提交后，系统会把上半身底部的 15px 接缝边缘透给你参考，轮到你接着画完下半身！
          </p>
        </div>
      ) : alreadySubmitted ? (
        /* Submitted Waiting Card */
        <div className="rounded-2xl bg-white border border-emerald-200 p-5 text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-700 px-3 py-1 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4" />
            <span>你的画作已锁定提交</span>
          </div>
          <p className="text-sm font-bold text-slate-700">
            正在等待 {partnerName || '对方'} 提交画作，提交后立即 3 秒倒计时拼合揭晓！
          </p>
          {mySubmission?.imageData && (
            <div className="mx-auto max-w-[260px] rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs">
              <img
                src={mySubmission.imageData}
                alt="已提交画作预览"
                className="w-full h-auto block"
              />
            </div>
          )}
        </div>
      ) : (
        /* Active Drawing Workspace */
        <div className="space-y-3">
          {/* Relay 15px seam reference strip above bottom player's canvas */}
          {isRelay && !isTop && sketch.submissions?.top?.seamStrip && (
            <div className="space-y-1">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold text-violet-700">
                  ▼ 上半身底部接缝参考条（顺着线条往下接）
                </span>
              </div>
              <div className="rounded-t-2xl overflow-hidden border-2 border-b-0 border-violet-300 bg-white">
                <img
                  src={sketch.submissions.top.seamStrip}
                  alt="接力模式接缝参考条"
                  className="w-full block select-none pointer-events-none"
                />
              </div>
            </div>
          )}

          {/* Canvas Container (600x480 logical, aspect-[5/4]) */}
          <div
            className={`relative w-full aspect-[5/4] bg-white overflow-hidden shadow-sm border-2 ${
              isRelay && !isTop && sketch.submissions?.top?.seamStrip
                ? 'rounded-b-2xl border-t border-violet-300 -mt-3'
                : 'rounded-2xl border-slate-300'
            }`}
          >
            <canvas
              ref={canvasRef}
              width={LOGICAL_WIDTH}
              height={LOGICAL_HEIGHT}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              style={{ touchAction: 'none' }}
              className="w-full h-full block cursor-crosshair select-none bg-white"
            />

            {/* Independent CSS/SVG anchor overlay ONLY in sync mode */}
            {!isRelay && <SeamAnchorOverlay role={role} />}
          </div>

          {/* Drawing Toolbar */}
          <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm p-3 space-y-2.5">
            {/* Colors + Brush Sizes */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {BRUSH_COLORS.map((item) => {
                  const selected = !isEraser && color === item.hex;
                  return (
                    <button
                      key={item.hex}
                      type="button"
                      onClick={() => {
                        playClick();
                        setIsEraser(false);
                        setColor(item.hex);
                      }}
                      className={`min-h-[44px] min-w-[38px] flex-1 rounded-xl flex items-center justify-center transition ${
                        selected ? 'bg-slate-100 ring-2 ring-slate-900' : 'hover:bg-slate-50'
                      }`}
                      aria-label={item.label}
                      title={item.label}
                    >
                      <span
                        className="w-6 h-6 rounded-full border border-black/10 shadow-xs"
                        style={{ backgroundColor: item.hex }}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="h-6 w-px bg-slate-200 shrink-0" />

              <div className="flex items-center gap-1">
                {BRUSH_SIZES.map((sz) => {
                  const selected = brushSize === sz.width;
                  return (
                    <button
                      key={sz.width}
                      type="button"
                      onClick={() => {
                        playClick();
                        setBrushSize(sz.width);
                      }}
                      className={`min-h-[44px] min-w-[40px] rounded-xl flex items-center justify-center transition ${
                        selected ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                      aria-label={`笔刷${sz.label}`}
                      title={`笔刷${sz.label}`}
                    >
                      <span
                        className={`rounded-full ${sz.dotClass} ${
                          selected ? 'bg-white' : 'bg-slate-800'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setIsEraser((prev) => !prev);
                }}
                className={`min-h-[44px] rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition ${
                  isEraser
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <Eraser className="w-4 h-4" />
                <span>橡皮</span>
              </button>

              <button
                type="button"
                disabled={!canUndo}
                onClick={handleUndo}
                className="min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-bold text-xs flex items-center justify-center gap-1 transition"
              >
                <Undo2 className="w-4 h-4" />
                <span>撤销</span>
              </button>

              <button
                type="button"
                onClick={handleClear}
                className="min-h-[44px] rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700 font-bold text-xs flex items-center justify-center gap-1 transition"
              >
                <Trash2 className="w-4 h-4" />
                <span>清空</span>
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                className="min-h-[44px] rounded-xl bg-[#E85D3F] hover:bg-[#d84e31] active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-1 shadow-sm transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{hasStroke ? '提交画作' : '直接提交'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
