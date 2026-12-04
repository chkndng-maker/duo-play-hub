import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { getRandomPrompt } from '../../data/sketchPrompts';
import { createInitialSketchState, mutateRoom } from '../../services/syncService';
import { playReveal, playTick } from '../../utils/sound';
import SetupPanel from './SetupPanel';
import DrawingCanvas from './DrawingCanvas';
import RevealPoster from './RevealPoster';

const REVEAL_DURATION_MS = 3000;

export default function BlindSketch({ room, myId, onBackToLobby }) {
  const sketch = room.sketch;
  const [countdownNum, setCountdownNum] = useState(3);
  const lastTickRef = useRef(null);

  const players = room.players || {};
  const partner = Object.values(players).find((p) => p.id !== myId);

  // Handle 3-second reveal countdown -> transition to 'result'
  useEffect(() => {
    if (!sketch || sketch.phase !== 'revealing' || !sketch.revealStartAt) {
      lastTickRef.current = null;
      return undefined;
    }

    const updateTimer = () => {
      const elapsed = Date.now() - sketch.revealStartAt;
      const remainingMs = Math.max(0, REVEAL_DURATION_MS - elapsed);
      const num = Math.max(1, Math.ceil(remainingMs / 1000));

      if (remainingMs > 0) {
        setCountdownNum(num);
        if (lastTickRef.current !== num) {
          lastTickRef.current = num;
          playTick(num === 1);
        }
      } else {
        // Transition to result once countdown finishes
        playReveal();
        mutateRoom(room.roomId, (draft) => {
          if (draft.sketch && draft.sketch.phase === 'revealing') {
            draft.sketch.phase = 'result';
          }
        });
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 150);
    return () => clearInterval(interval);
  }, [room.roomId, sketch?.phase, sketch?.revealStartAt]);

  if (!sketch) return null;

  const handleRerollPrompt = () => {
    mutateRoom(room.roomId, (draft) => {
      if (draft.sketch) {
        draft.sketch.prompt = getRandomPrompt(draft.sketch.prompt);
      }
    });
  };

  const handleSetCustomPrompt = (customPrompt) => {
    mutateRoom(room.roomId, (draft) => {
      if (draft.sketch) {
        draft.sketch.prompt = customPrompt;
      }
    });
  };

  const handleChangeMode = (nextMode) => {
    mutateRoom(room.roomId, (draft) => {
      if (draft.sketch) {
        draft.sketch.mode = nextMode;
      }
    });
  };

  const handleSwapRoles = () => {
    mutateRoom(room.roomId, (draft) => {
      if (!draft.sketch) return;
      const oldTop = draft.sketch.topPlayerId;
      const oldBottom = draft.sketch.bottomPlayerId;
      draft.sketch.topPlayerId = oldBottom;
      draft.sketch.bottomPlayerId = oldTop;
      draft.sketch.submissions.top.playerId = oldBottom;
      draft.sketch.submissions.bottom.playerId = oldTop;
    });
  };

  const handleStartDrawing = () => {
    mutateRoom(room.roomId, (draft) => {
      if (!draft.sketch) return;
      const playerIds = Object.keys(draft.players || {});
      if (!draft.sketch.topPlayerId && playerIds[0]) {
        draft.sketch.topPlayerId = playerIds[0];
      }
      if (!draft.sketch.bottomPlayerId) {
        const other = playerIds.find((id) => id !== draft.sketch.topPlayerId);
        if (other) draft.sketch.bottomPlayerId = other;
      }
      draft.sketch.phase = 'drawing';
      draft.sketch.revealStartAt = null;
      draft.sketch.submissions = {
        top: {
          playerId: draft.sketch.topPlayerId,
          submitted: false,
          imageData: null,
          seamStrip: null,
          submittedAt: null,
        },
        bottom: {
          playerId: draft.sketch.bottomPlayerId,
          submitted: false,
          imageData: null,
          seamStrip: null,
          submittedAt: null,
        },
      };
    });
  };

  const handleSubmitDrawing = (role, imageData, seamStrip) => {
    mutateRoom(room.roomId, (draft) => {
      if (!draft.sketch) return;
      draft.sketch.submissions[role] = {
        playerId: myId,
        submitted: true,
        imageData,
        seamStrip: seamStrip || null,
        submittedAt: Date.now(),
      };

      const bothDone =
        Boolean(draft.sketch.submissions.top?.submitted) &&
        Boolean(draft.sketch.submissions.bottom?.submitted);

      if (bothDone) {
        draft.sketch.phase = 'revealing';
        draft.sketch.revealStartAt = Date.now();
      }
    });
  };

  const handlePlayAgainSwapped = () => {
    mutateRoom(room.roomId, (draft) => {
      if (!draft.sketch) return;
      const nextTop = draft.sketch.bottomPlayerId;
      const nextBottom = draft.sketch.topPlayerId;
      const prevMode = draft.sketch.mode;
      const nextState = createInitialSketchState(
        nextTop,
        nextBottom,
        (draft.sketch.round || 1) + 1,
        draft.sketch.prompt
      );
      nextState.mode = prevMode;
      draft.sketch = nextState;
    });
  };

  if (sketch.phase === 'setup') {
    return (
      <SetupPanel
        room={room}
        sketch={sketch}
        myId={myId}
        onRerollPrompt={handleRerollPrompt}
        onSetCustomPrompt={handleSetCustomPrompt}
        onChangeMode={handleChangeMode}
        onSwapRoles={handleSwapRoles}
        onStartDrawing={handleStartDrawing}
      />
    );
  }

  if (sketch.phase === 'drawing') {
    return (
      <DrawingCanvas
        sketch={sketch}
        myId={myId}
        partnerName={partner?.name}
        onSubmitDrawing={handleSubmitDrawing}
      />
    );
  }

  if (sketch.phase === 'revealing') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-20 text-center space-y-5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 text-[#E85D3F] px-3.5 py-1 text-xs font-bold">
          <Sparkles className="w-4 h-4" />
          <span>双方均已交卷，即将揭晓！</span>
        </div>

        <div
          key={countdownNum}
          className="w-28 h-28 rounded-3xl bg-[#E85D3F] text-white shadow-xl shadow-orange-500/30 flex items-center justify-center text-6xl font-black animate-countdown-pop"
        >
          {countdownNum}
        </div>

        <div className="space-y-1">
          <p className="text-base font-extrabold text-slate-800">《{sketch.prompt}》</p>
          <p className="text-xs text-slate-500">正在将上下两幅灵魂大作无缝拼合...</p>
        </div>
      </div>
    );
  }

  return (
    <RevealPoster
      room={room}
      sketch={sketch}
      myId={myId}
      onPlayAgainSwapped={handlePlayAgainSwapped}
      onBackToLobby={onBackToLobby}
    />
  );
}
