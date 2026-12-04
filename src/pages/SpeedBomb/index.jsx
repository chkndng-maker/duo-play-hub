import { useEffect, useRef, useState } from 'react';
import { Bomb, LockKeyholeOpen, Radio } from 'lucide-react';
import {
  DIFFICULTIES,
  MAX_STRIKES,
  applyCrossUnlock,
  evaluateButtonRelease,
  evaluateMemoryPress,
  evaluatePasswordSubmit,
  evaluateSimonPress,
  evaluateSymbolPress,
  evaluateWireCut,
  formatBombTime,
  generateCoopBombBoards,
  getRemainingSec,
  getSpeedRate,
} from '../../games/bomb/bombEngine';
import { createInitialBombState, mutateRoom } from '../../services/syncService';
import {
  playBombTick,
  playClick,
  playExplosion,
  playModuleSolved,
  playReveal,
  playShieldUnlock,
  playStrikeBuzz,
  playWireCut,
} from '../../utils/sound';
import SetupPanel from './SetupPanel';
import DefuserView from './DefuserView';
import IntelPanel from './IntelPanel';
import ResultPanel from './ResultPanel';

function makeEvent(type, extra = {}) {
  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    ts: Date.now(),
    ...extra,
  };
}

export default function SpeedBomb({ room, myId, onBackToLobby }) {
  const bomb = room.bomb;
  const [remainingSec, setRemainingSec] = useState(() => getRemainingSec(bomb));
  const [activeTab, setActiveTab] = useState('bomb'); // 'bomb' | 'intel'
  const [unreadIntelCount, setUnreadIntelCount] = useState(0);
  const [unreadArmorSlot, setUnreadArmorSlot] = useState(null);
  const [bannerMsg, setBannerMsg] = useState(null); // { type: 'intel' | 'armor', text, actionTab }

  const lastWholeSecRef = useRef(null);
  const lastEventIdRef = useRef(bomb?.lastEvent?.id || null);

  // Sync SFX & cross-unlock banners from bomb.lastEvent on both tabs
  useEffect(() => {
    const event = bomb?.lastEvent;
    if (!event?.id || event.id === lastEventIdRef.current) return;
    lastEventIdRef.current = event.id;

    if (event.type === 'start') {
      setActiveTab('bomb');
      setUnreadIntelCount(0);
      setUnreadArmorSlot(null);
      setBannerMsg(null);
      return;
    }

    if (event.type === 'strike') {
      playStrikeBuzz();
      return;
    }
    if (event.type === 'defused') {
      playReveal();
      return;
    }
    if (event.type === 'exploded') {
      playExplosion();
      return;
    }

    if (event.type === 'solve') {
      if (event.unlockedPartnerId) {
        playShieldUnlock();
        if (event.solverId === myId) {
          // I unlocked partner's next armor & gained a new intel card!
          setUnreadIntelCount((c) => c + 1);
          if (activeTab === 'bomb') {
            setBannerMsg({
              type: 'intel',
              text: `🔓 已开启搭档 #${event.unlockedSlot} 护盾并解锁专属情报卡！`,
              actionLabel: '查看情报 →',
              actionTab: 'intel',
            });
          }
        } else if (event.unlockedPartnerId === myId) {
          // Partner unlocked my next armor shield!
          setUnreadArmorSlot(event.unlockedSlot);
          if (activeTab === 'intel') {
            setBannerMsg({
              type: 'armor',
              text: `🔓 搭档已为你开启 #${event.unlockedSlot} 机关护盾！`,
              actionLabel: '回去拆弹 →',
              actionTab: 'bomb',
            });
          }
        }
      } else {
        playModuleSolved();
      }
    }
  }, [bomb?.lastEvent, myId, activeTab]);

  // Clear banners when switching to the corresponding tab
  const switchTab = (nextTab) => {
    playClick();
    setActiveTab(nextTab);
    if (nextTab === 'intel') {
      setUnreadIntelCount(0);
      if (bannerMsg?.actionTab === 'intel') setBannerMsg(null);
    } else if (nextTab === 'bomb') {
      setUnreadArmorSlot(null);
      if (bannerMsg?.actionTab === 'bomb') setBannerMsg(null);
    }
  };

  // Local 100ms countdown calculation (zero high-frequency room writes)
  useEffect(() => {
    if (!bomb) return undefined;

    if (bomb.phase !== 'playing') {
      lastWholeSecRef.current = null;
      setRemainingSec(getRemainingSec(bomb, Date.now()));
      return undefined;
    }

    const tick = () => {
      const now = Date.now();
      const rem = getRemainingSec(bomb, now);
      setRemainingSec(rem);

      const wholeSec = Math.ceil(rem);
      if (rem > 0 && lastWholeSecRef.current !== null && wholeSec < lastWholeSecRef.current) {
        playBombTick(bomb.strikes || 0);
      }
      lastWholeSecRef.current = wholeSec;

      if (rem <= 0) {
        mutateRoom(room.roomId, (draft) => {
          if (!draft.bomb || draft.bomb.phase !== 'playing') return;
          draft.bomb.phase = 'result';
          draft.bomb.outcome = 'exploded';
          draft.bomb.explodedReason = 'timeout';
          draft.bomb.explodedModule = null;
          draft.bomb.explodedByPlayerId = null;
          draft.bomb.finalRemainingSec = 0;
          draft.bomb.baseRemainingSec = 0;
          draft.bomb.lastEvent = makeEvent('exploded');
        });
      }
    };

    tick();
    const timer = setInterval(tick, 100);
    return () => clearInterval(timer);
  }, [
    room.roomId,
    bomb?.phase,
    bomb?.baseRemainingSec,
    bomb?.timerUpdatedAt,
    bomb?.strikes,
    bomb?.finalRemainingSec,
  ]);

  if (!bomb) return null;

  const playersMap = room.players || {};
  const partnerPlayer = Object.values(playersMap).find((p) => p.id !== myId);
  const partnerId = partnerPlayer?.id;
  const myBoard = bomb.boards?.[myId];
  const partnerBoard = partnerId ? bomb.boards?.[partnerId] : null;
  const speedRate = getSpeedRate(bomb.strikes || 0);
  const diff = DIFFICULTIES[bomb.difficulty] || DIFFICULTIES.easy;

  // --- Setup Handlers ---

  const handleSelectDifficulty = (difficultyId) => {
    const nextDiff = DIFFICULTIES[difficultyId] || DIFFICULTIES.easy;
    mutateRoom(room.roomId, (draft) => {
      if (!draft.bomb || draft.bomb.phase !== 'setup') return;
      draft.bomb.difficulty = nextDiff.id;
      draft.bomb.baseRemainingSec = nextDiff.durationSec;
    });
  };

  const handleStartBomb = () => {
    mutateRoom(room.roomId, (draft) => {
      if (!draft.bomb) return;
      const playerIds = Object.keys(draft.players || {});
      if (playerIds.length < 2) return;

      const now = Date.now();
      const { boards, durationSec } = generateCoopBombBoards(
        draft.bomb.difficulty,
        playerIds[0],
        playerIds[1],
        now
      );

      draft.bomb.phase = 'playing';
      draft.bomb.boards = boards;
      draft.bomb.baseRemainingSec = durationSec;
      draft.bomb.timerUpdatedAt = now;
      draft.bomb.strikes = 0;
      draft.bomb.maxStrikes = MAX_STRIKES;
      draft.bomb.outcome = null;
      draft.bomb.explodedReason = null;
      draft.bomb.explodedModule = null;
      draft.bomb.explodedByPlayerId = null;
      draft.bomb.finalRemainingSec = null;
      draft.bomb.lastEvent = makeEvent('start');
    });
  };

  // --- Atomic Module Update Helper (on myBoard + Cross-Unlock on partnerBoard) ---

  const applyModuleOutcome = (moduleId, updateModFn, { correct, completed }) => {
    mutateRoom(room.roomId, (draft) => {
      const b = draft.bomb;
      if (!b || b.phase !== 'playing') return;

      const now = Date.now();
      const currentRem = getRemainingSec(b, now);
      if (currentRem <= 0) {
        b.phase = 'result';
        b.outcome = 'exploded';
        b.explodedReason = 'timeout';
        b.finalRemainingSec = 0;
        b.baseRemainingSec = 0;
        b.lastEvent = makeEvent('exploded');
        return;
      }

      const board = b.boards?.[myId];
      const mod = board?.modules?.find((m) => m.id === moduleId);
      if (!mod || !mod.unlocked || mod.solved) return;

      updateModFn(mod);

      if (!correct) {
        const nextStrikes = (b.strikes || 0) + 1;
        b.baseRemainingSec = currentRem;
        b.timerUpdatedAt = now;
        b.strikes = nextStrikes;

        if (nextStrikes >= (b.maxStrikes || MAX_STRIKES)) {
          b.phase = 'result';
          b.outcome = 'exploded';
          b.explodedReason = 'strikes';
          b.explodedModule = mod.type;
          b.explodedByPlayerId = myId;
          b.finalRemainingSec = currentRem;
          b.lastEvent = makeEvent('exploded');
        } else {
          b.lastEvent = makeEvent('strike');
        }
        return;
      }

      if (completed) {
        mod.solved = true;
        const unlockInfo = applyCrossUnlock(b.boards, myId, mod.slot, now);

        const allBoards = Object.values(b.boards || {});
        const allSolved =
          allBoards.length > 0 &&
          allBoards.every((bd) => (bd.modules || []).every((m) => m.solved));

        if (allSolved) {
          b.phase = 'result';
          b.outcome = 'defused';
          b.finalRemainingSec = currentRem;
          b.baseRemainingSec = currentRem;
          b.lastEvent = makeEvent('defused');
        } else {
          b.lastEvent = makeEvent('solve', {
            solverId: myId,
            solvedSlot: mod.slot,
            ...(unlockInfo || {}),
          });
        }
      }
    });
  };

  // --- Module Action Handlers ---

  const findMyMod = (moduleId) => myBoard?.modules?.find((m) => m.id === moduleId);

  const handleCutWire = (moduleId, wireIndex) => {
    const mod = findMyMod(moduleId);
    if (!mod || !mod.unlocked) return;
    const res = evaluateWireCut(mod, myBoard.shell, wireIndex);
    if (res.ignored) return;
    playWireCut();
    applyModuleOutcome(
      moduleId,
      (draftMod) => {
        draftMod.cutIndices = res.nextCutIndices;
      },
      res
    );
  };

  const handleButtonRelease = (moduleId, { wasHeld, displayedTimeText }) => {
    const mod = findMyMod(moduleId);
    if (!mod || !mod.unlocked) return;
    const res = evaluateButtonRelease(mod, myBoard.shell, { wasHeld, displayedTimeText });
    if (res.ignored) return;
    applyModuleOutcome(moduleId, () => {}, res);
  };

  const handlePressSymbol = (moduleId, symbolId) => {
    const mod = findMyMod(moduleId);
    if (!mod || !mod.unlocked) return;
    const res = evaluateSymbolPress(mod, symbolId);
    if (res.ignored) return;
    applyModuleOutcome(
      moduleId,
      (draftMod) => {
        if (res.correct) {
          draftMod.pressedIds = res.nextPressedIds;
        }
      },
      res
    );
  };

  const handlePressMemory = (moduleId, position1Based) => {
    const mod = findMyMod(moduleId);
    if (!mod || !mod.unlocked) return;
    const res = evaluateMemoryPress(mod, position1Based);
    if (res.ignored) return;
    applyModuleOutcome(
      moduleId,
      (draftMod) => {
        draftMod.stage = res.nextStage;
        draftMod.stages = res.nextStages;
        draftMod.history = res.nextHistory;
      },
      res
    );
  };

  const handlePressSimon = (moduleId, pressedColor) => {
    const mod = findMyMod(moduleId);
    if (!mod || !mod.unlocked) return;
    const res = evaluateSimonPress(mod, myBoard.shell, bomb.strikes || 0, pressedColor);
    if (res.ignored) return;
    applyModuleOutcome(
      moduleId,
      (draftMod) => {
        draftMod.stage = res.nextStage;
        draftMod.inputIndex = res.nextInputIndex;
      },
      res
    );
  };

  const handleStepPasswordColumn = (moduleId, colIdx, delta) => {
    mutateRoom(room.roomId, (draft) => {
      const mod = draft.bomb?.boards?.[myId]?.modules?.find((m) => m.id === moduleId);
      if (!mod || !mod.unlocked || mod.solved) return;
      const len = mod.columns[colIdx].length;
      mod.indices[colIdx] = (mod.indices[colIdx] + delta + len) % len;
    });
  };

  const handleSubmitPassword = (moduleId) => {
    const mod = findMyMod(moduleId);
    if (!mod || !mod.unlocked) return;
    const res = evaluatePasswordSubmit(mod);
    if (res.ignored) return;
    applyModuleOutcome(moduleId, () => {}, res);
  };

  // --- Result Handlers ---

  const restartWithDifficulty = (targetDifficultyId) => {
    mutateRoom(room.roomId, (draft) => {
      if (!draft.bomb) return;
      const nextRound = (draft.bomb.round || 1) + 1;
      draft.bomb = createInitialBombState(
        targetDifficultyId || draft.bomb.difficulty,
        nextRound
      );
    });
  };

  if (bomb.phase === 'setup') {
    return (
      <SetupPanel
        room={room}
        bomb={bomb}
        myId={myId}
        onSelectDifficulty={handleSelectDifficulty}
        onStartBomb={handleStartBomb}
      />
    );
  }

  if (bomb.phase === 'playing') {
    const myModules = myBoard?.modules || [];
    const partnerModules = partnerBoard?.modules || [];
    const mySolvedCount = myModules.filter((m) => m.solved).length;
    const partnerSolvedCount = partnerModules.filter((m) => m.solved).length;
    const timeStr = formatBombTime(remainingSec);
    const urgent = remainingSec <= 25;

    // Build zero-leak intel card metadata ONLY for unlocked partner slots
    const unlockedIntelCards = partnerModules
      .filter((m) => m.unlocked)
      .map((m) => ({
        id: m.id,
        slot: m.slot,
        type: m.type,
        solved: m.solved,
        unlockedAt: m.unlockedAt,
      }));
    const partnerLockedCount = partnerModules.filter((m) => !m.unlocked).length;

    return (
      <div className="flex-1 flex flex-col">
        {/* Shared Sticky HUD + Dual-Tab Switcher */}
        <div className="sticky top-[88px] z-30 bg-slate-900 text-white px-3.5 py-2.5 shadow-md space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div
                className={`font-mono text-2xl sm:text-3xl font-black tracking-wider px-2.5 py-0.5 rounded-xl bg-black/50 border ${
                  urgent
                    ? 'text-rose-400 border-rose-500/60 animate-pulse'
                    : 'text-emerald-400 border-slate-700'
                }`}
              >
                {timeStr}
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-[10px] font-bold text-slate-400">{diff.shortLabel}</span>
                <span className="text-[11px] font-extrabold text-amber-300">{speedRate}x 流速</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {/* 2 Strike Lamps */}
              <div className="flex items-center gap-1" title="失误次数（第3次爆炸）">
                {[0, 1].map((idx) => (
                  <span
                    key={idx}
                    className={`w-3.5 h-3.5 rounded-full border-2 ${
                      idx < bomb.strikes
                        ? 'bg-rose-500 border-rose-300 shadow-sm shadow-rose-500'
                        : 'bg-slate-800 border-slate-600'
                    }`}
                  />
                ))}
                <span className="text-[11px] font-bold text-slate-300 ml-0.5">
                  {bomb.strikes}/2 错
                </span>
              </div>

              {/* Dual Progress Pill */}
              <div className="rounded-lg bg-slate-800 border border-slate-700 px-2 py-1 text-[11px] font-extrabold text-slate-200">
                我 {mySolvedCount}/{myModules.length} · 搭档 {partnerSolvedCount}/{partnerModules.length}
              </div>
            </div>
          </div>

          {/* Large Dual-Tab Switcher */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => switchTab('bomb')}
              className={`relative min-h-[46px] rounded-xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition ${
                activeTab === 'bomb'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
            >
              <Bomb className="w-4 h-4 text-rose-500" />
              <span>我的炸弹</span>
              {unreadArmorSlot && activeTab !== 'bomb' && (
                <span className="inline-flex items-center rounded-full bg-emerald-500 text-white px-1.5 py-0.5 text-[10px] font-black animate-bounce">
                  #{unreadArmorSlot}已开
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => switchTab('intel')}
              className={`relative min-h-[46px] rounded-xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition ${
                activeTab === 'intel'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
            >
              <Radio className="w-4 h-4" />
              <span>给搭档的情报</span>
              {unreadIntelCount > 0 && activeTab !== 'intel' && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 rounded-full bg-rose-500 text-white px-1.5 text-[10px] font-black animate-pulse">
                  +{unreadIntelCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Non-blocking Cross-Unlock Quick-Jump Banner */}
        {bannerMsg && (
          <div className="px-3.5 pt-3">
            <div
              className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-xs ${
                bannerMsg.type === 'intel'
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-extrabold min-w-0">
                <LockKeyholeOpen className="w-4 h-4 shrink-0" />
                <span className="truncate">{bannerMsg.text}</span>
              </div>
              <button
                type="button"
                onClick={() => switchTab(bannerMsg.actionTab)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-extrabold text-white shrink-0 ${
                  bannerMsg.type === 'intel' ? 'bg-indigo-600' : 'bg-emerald-600'
                }`}
              >
                {bannerMsg.actionLabel}
              </button>
            </div>
          </div>
        )}

        {/* Active Tab View */}
        {activeTab === 'bomb' ? (
          <DefuserView
            myBoard={myBoard}
            remainingSec={remainingSec}
            onGoToIntel={() => switchTab('intel')}
            onCutWire={handleCutWire}
            onButtonRelease={handleButtonRelease}
            onPressSymbol={handlePressSymbol}
            onPressMemory={handlePressMemory}
            onPressSimon={handlePressSimon}
            onStepPasswordColumn={handleStepPasswordColumn}
            onSubmitPassword={handleSubmitPassword}
          />
        ) : (
          <IntelPanel
            partnerName={partnerPlayer?.name}
            cards={unlockedIntelCards}
            partnerLockedCount={partnerLockedCount}
            myRemainingCount={myModules.length - mySolvedCount}
            strikes={bomb.strikes || 0}
          />
        )}
      </div>
    );
  }

  return (
    <ResultPanel
      room={room}
      bomb={bomb}
      myId={myId}
      onPlayNextDifficulty={(nextId) => restartWithDifficulty(nextId)}
      onPlayAgain={() => restartWithDifficulty(bomb.difficulty)}
      onBackToLobby={onBackToLobby}
    />
  );
}
