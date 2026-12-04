import { useCallback, useEffect, useRef, useState } from 'react';
import Layout from './components/Layout';
import RoomHeader from './components/RoomHeader';
import EmojiBar from './components/EmojiBar';
import FloatingEmojis from './components/FloatingEmojis';
import HomePage from './pages/HomePage';
import RoomLobby from './pages/RoomLobby';
import BlindSketch from './pages/BlindSketch';
import SpeedBomb from './pages/SpeedBomb';
import {
  MAX_PLAYERS,
  createInitialBombState,
  createInitialSketchState,
  createRoom,
  getRoom,
  getStoredIdentity,
  joinRoom,
  leaveRoom,
  mutateRoom,
  sendEmoji,
  sendHeartbeat,
  subscribeRoom,
} from './services/syncService';

function getRoomCodeFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('room');
  return code && /^\d{4}$/.test(code) ? code : '';
}

function setRoomCodeInUrl(roomId) {
  const url = new URL(window.location.href);
  if (roomId) {
    url.searchParams.set('room', roomId);
  } else {
    url.searchParams.delete('room');
  }
  window.history.replaceState({}, '', url.toString());
}

export default function App() {
  const [inviteRoomCode, setInviteRoomCode] = useState(() => getRoomCodeFromUrl());
  const [room, setRoom] = useState(null);
  const [player, setPlayer] = useState(() => getStoredIdentity());
  const [errorMsg, setErrorMsg] = useState('');
  const [floatingEmojis, setFloatingEmojis] = useState([]);
  const emojiTimeoutsRef = useRef([]);

  // Auto-restore session on F5 refresh / mobile reopen or check room capacity when ?room=XXXX is in URL
  useEffect(() => {
    const code = getRoomCodeFromUrl();
    if (!code) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const existingRoom = await getRoom(code);
        if (cancelled) return;
        const stored = getStoredIdentity();

        if (!existingRoom) {
          setErrorMsg(`房间 #${code} 不存在或已关闭`);
          return;
        }

        if (stored?.id && existingRoom.players?.[stored.id]) {
          const { room: restoredRoom, player: restoredPlayer } = await joinRoom(code, stored.name);
          if (cancelled) return;
          setRoom(restoredRoom);
          setPlayer(restoredPlayer);
          setErrorMsg('');
        } else if (Object.keys(existingRoom.players || {}).length >= MAX_PLAYERS) {
          setErrorMsg('该房间已满（最多 2 人），无法加入');
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err.message || '恢复房间失败');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const pushFloatingEmoji = useCallback((payload) => {
    const leftPercent = 18 + Math.random() * 64;
    const item = { ...payload, leftPercent };
    setFloatingEmojis((prev) => [...prev.slice(-14), item]);

    const timer = setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((x) => x.id !== item.id));
    }, 2500);
    emojiTimeoutsRef.current.push(timer);
  }, []);

  useEffect(() => {
    return () => {
      emojiTimeoutsRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  // Subscribe to real-time room & emoji events when inside a room
  useEffect(() => {
    if (!room?.roomId || !player?.id) return undefined;

    const unsubscribe = subscribeRoom(room.roomId, {
      onRoomUpdate: (nextRoom) => {
        setRoom(nextRoom);
      },
      onEmoji: (payload) => {
        pushFloatingEmoji(payload);
      },
    });

    // Heartbeat every 3s + immediate heartbeat on tab visibility restore
    sendHeartbeat(room.roomId, player.id, true);
    const hbTimer = setInterval(() => {
      sendHeartbeat(room.roomId, player.id, true);
    }, 3000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        getRoom(room.roomId)
          .then((latest) => {
            if (latest) setRoom(latest);
          })
          .catch(() => {});
        sendHeartbeat(room.roomId, player.id, true);
      }
    };

    const handlePageHide = () => {
      sendHeartbeat(room.roomId, player.id, false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      unsubscribe();
      clearInterval(hbTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [room?.roomId, player?.id, pushFloatingEmoji]);

  const handleCreateRoom = async (nickname) => {
    try {
      setErrorMsg('');
      const { room: created, player: me } = await createRoom(nickname);
      setRoomCodeInUrl(created.roomId);
      setInviteRoomCode(created.roomId);
      setPlayer(me);
      setRoom(created);
    } catch (err) {
      setErrorMsg(err.message || '创建房间失败');
    }
  };

  const handleJoinRoom = async (code, nickname) => {
    try {
      setErrorMsg('');
      const { room: joined, player: me } = await joinRoom(code, nickname);
      setRoomCodeInUrl(joined.roomId);
      setInviteRoomCode(joined.roomId);
      setPlayer(me);
      setRoom(joined);
    } catch (err) {
      setErrorMsg(err.message || '加入房间失败');
    }
  };

  const handleClearInviteCode = () => {
    setRoomCodeInUrl('');
    setInviteRoomCode('');
    setErrorMsg('');
  };

  const handleSelectGame = (gameId) => {
    if (!room || room.hostId !== player?.id) return;
    mutateRoom(room.roomId, (draft) => {
      draft.currentGame = gameId;
      draft.status = 'playing';
      if (gameId === 'blind-sketch') {
        const ids = Object.keys(draft.players || {});
        const topId = draft.sketch?.topPlayerId || ids[0] || null;
        const bottomId =
          draft.sketch?.bottomPlayerId && draft.sketch.bottomPlayerId !== topId
            ? draft.sketch.bottomPlayerId
            : ids.find((id) => id !== topId) || null;
        draft.sketch = createInitialSketchState(topId, bottomId, 1);
      } else if (gameId === 'bomb-defusal') {
        draft.bomb = createInitialBombState('easy', 1);
      }
    });
  };

  const handleSwitchGame = () => {
    if (!room || room.hostId !== player?.id) return;
    mutateRoom(room.roomId, (draft) => {
      draft.currentGame = null;
      draft.status = 'lobby';
    });
  };

  const handleLeaveRoom = () => {
    if (room?.roomId && player?.id) {
      leaveRoom(room.roomId, player.id);
    }
    setRoom(null);
    setInviteRoomCode('');
    setRoomCodeInUrl('');
    setErrorMsg('');
  };

  const handleSendEmoji = (emoji) => {
    if (!room?.roomId || !player) return;
    sendEmoji(room.roomId, emoji, player);
  };

  const inRoom = Boolean(room && player && room.players?.[player.id]);

  return (
    <Layout>
      {!inRoom ? (
        <HomePage
          initialRoomCode={inviteRoomCode}
          initialNickname={player?.name || ''}
          errorMsg={errorMsg}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onClearInviteCode={handleClearInviteCode}
        />
      ) : (
        <>
          <RoomHeader
            room={room}
            myId={player.id}
            onSwitchGame={handleSwitchGame}
            onLeaveRoom={handleLeaveRoom}
          />

          {room.currentGame === 'blind-sketch' ? (
            <BlindSketch
              room={room}
              myId={player.id}
              onBackToLobby={handleSwitchGame}
            />
          ) : room.currentGame === 'bomb-defusal' ? (
            <SpeedBomb
              room={room}
              myId={player.id}
              onBackToLobby={handleSwitchGame}
            />
          ) : (
            <RoomLobby
              room={room}
              myId={player.id}
              onSelectGame={handleSelectGame}
            />
          )}

          <FloatingEmojis items={floatingEmojis} />
          <EmojiBar onSendEmoji={handleSendEmoji} />
        </>
      )}
    </Layout>
  );
}
