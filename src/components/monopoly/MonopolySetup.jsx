import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Clock,
  Gauge,
  LogIn,
  Maximize2,
  Minimize2,
  Play,
  PlusSquare,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { CHARACTERS, CHARACTER_MAP, RANK_META } from '../../data/characters';
import { COMPLETED_PLAYABLE_AGENT_IDS, createInitialGameState } from '../../utils/monopolyEngine';
import { createMultiplayerSession, createRoomCode } from '../../utils/multiplayerRoom';
import { playPullConfirm, playUiClick } from '../../utils/soundEffects';
import CharacterArtwork from '../CharacterArtwork';
import { BoardCharacterSprite, ExpressionAvatar } from './BoardCharacterSprite';
import PrivateRoomLobby from './PrivateRoomLobby';

const PREVIEW_EMOTIONS = ['normal', 'happy', 'wink', 'thinking', 'surprised', 'shy', 'sad', 'angry'];

export default function MonopolySetup({
  inventory,
  initialRoomCode = '',
  isFullscreen = false,
  onToggleFullscreen,
  onStartMatch,
  onBackToGacha,
}) {
  // Hanya tampilkan 5 Karakter Agent yang sudah selesai (ber-sprite sheet penuh)
  const agents = useMemo(() => CHARACTERS.filter((c) => c.type === 'AGENT'), []);

  const [selectedId, setSelectedId] = useState(() => {
    const owned = agents.find((a) => (inventory[a.id] || 0) > 0);
    return owned ? owned.id : agents[0]?.id || 'black-shark';
  });

  const [playTab, setPlayTab] = useState(initialRoomCode ? 'join' : 'solo'); // 'solo' | 'host' | 'join'
  const [aiCount, setAiCount] = useState(2);
  const [maxTurns, setMaxTurns] = useState(20);
  const [speed, setSpeed] = useState('normal');
  const [previewAnim, setPreviewAnim] = useState('idle');
  const [previewDir, setPreviewDir] = useState('front');
  const [previewEmotionIdx, setPreviewEmotionIdx] = useState(0);

  // Mabar / Private Room States
  const [nickname, setNickname] = useState(() => {
    const saved = localStorage.getItem('rgr-mabar-nickname');
    return saved || `Agent-${Math.floor(100 + Math.random() * 899)}`;
  });
  const [joinCodeInput, setJoinCodeInput] = useState(initialRoomCode.toUpperCase());
  const [activeRoomCode, setActiveRoomCode] = useState('');
  const [inRoom, setInRoom] = useState(false);
  const [isHostRoom, setIsHostRoom] = useState(false);
  const [myPeerId, setMyPeerId] = useState('');
  const [seats, setSeats] = useState([]);
  const [roomRules, setRoomRules] = useState({ maxTurns: 20, speed: 'normal' });
  const [connectionStatus, setConnectionStatus] = useState('OFFLINE');
  const [roomError, setRoomError] = useState('');
  const [lobbyEmotes, setLobbyEmotes] = useState({});

  const sessionRef = useRef(null);
  const seatsRef = useRef([]);
  const rulesRef = useRef(roomRules);
  const myInfoRef = useRef({ nickname, charId: selectedId });

  seatsRef.current = seats;
  rulesRef.current = roomRules;
  myInfoRef.current = { nickname, charId: selectedId };

  useEffect(() => {
    localStorage.setItem('rgr-mabar-nickname', nickname);
  }, [nickname]);

  // Cleanup session if component unmounts WITHOUT handing off to active game
  const handedOffRef = useRef(false);
  useEffect(() => {
    return () => {
      if (!handedOffRef.current && sessionRef.current) {
        sessionRef.current.destroy();
        sessionRef.current = null;
      }
    };
  }, []);

  const broadcastRoomState = (nextSeats, nextRules = rulesRef.current) => {
    setSeats(nextSeats);
    seatsRef.current = nextSeats;
    setRoomRules(nextRules);
    rulesRef.current = nextRules;
    sessionRef.current?.broadcast({
      type: 'ROOM_UPDATE',
      seats: nextSeats,
      maxTurns: nextRules.maxTurns,
      speed: nextRules.speed,
    });
  };

  const leaveActiveRoom = () => {
    if (sessionRef.current) {
      sessionRef.current.destroy();
      sessionRef.current = null;
    }
    setInRoom(false);
    setActiveRoomCode('');
    setSeats([]);
    setConnectionStatus('OFFLINE');
    setRoomError('');
  };

  const showLobbyEmote = (key, emotion, label) => {
    setLobbyEmotes((prev) => ({ ...prev, [key]: { emotion, label } }));
    setTimeout(() => {
      setLobbyEmotes((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, 2400);
  };

  const handleHostRoom = () => {
    playPullConfirm(6);
    leaveActiveRoom();
    const code = createRoomCode();
    setActiveRoomCode(code);
    setIsHostRoom(true);
    setInRoom(true);
    setConnectionStatus('MEMBUKA ROOM...');
    setRoomError('');

    const sess = createMultiplayerSession({
      mode: 'host',
      roomCode: code,
      onReady: (assignedId) => {
        setMyPeerId(assignedId);
        setConnectionStatus('ONLINE // MENUNGGU TEMAN');
        const initialSeats = [
          {
            peerId: assignedId,
            nickname: myInfoRef.current.nickname.trim() || 'HOST',
            charId: myInfoRef.current.charId,
            isAI: false,
            isHost: true,
            ready: true,
          },
        ];
        broadcastRoomState(initialSeats, { maxTurns, speed });
      },
      onPeerConnect: () => {
        setConnectionStatus('TERHUBUNG P2P');
      },
      onPeerDisconnect: (pid) => {
        const filtered = seatsRef.current.filter((s) => s.peerId !== pid);
        if (filtered.length !== seatsRef.current.length) {
          broadcastRoomState(filtered);
        }
      },
      onMessage: (pkt, senderId) => {
        const pid = pkt.peerId || senderId;
        if (pkt.type === 'JOIN_HELLO') {
          const cur = [...seatsRef.current];
          const existingIdx = cur.findIndex((s) => s.peerId === pid);
          if (existingIdx >= 0) {
            cur[existingIdx] = {
              ...cur[existingIdx],
              nickname: pkt.nickname || cur[existingIdx].nickname,
              charId: pkt.charId || cur[existingIdx].charId,
            };
            broadcastRoomState(cur);
          } else {
            if (cur.length >= 4) {
              sessionRef.current?.sendTo(pid, {
                type: 'ROOM_REJECTED',
                reason: 'Room sudah penuh (maksimal 4 pemain).',
              });
              return;
            }
            const usedChars = new Set(cur.map((s) => s.charId));
            const fallbackChar =
              pkt.charId ||
              COMPLETED_PLAYABLE_AGENT_IDS.find((id) => !usedChars.has(id)) ||
              'black-shark';
            cur.push({
              peerId: pid,
              nickname: pkt.nickname || `Teman ${cur.length + 1}`,
              charId: fallbackChar,
              isAI: false,
              isHost: false,
              ready: false,
            });
            broadcastRoomState(cur);
          }
        } else if (pkt.type === 'CLIENT_LOBBY_UPDATE') {
          const cur = seatsRef.current.map((s) =>
            s.peerId === pid
              ? {
                  ...s,
                  charId: pkt.charId ?? s.charId,
                  ready: pkt.ready ?? s.ready,
                  nickname: pkt.nickname ?? s.nickname,
                }
              : s
          );
          broadcastRoomState(cur);
        } else if (pkt.type === 'PLAYER_EMOTE') {
          showLobbyEmote(pid, pkt.emotion, pkt.label);
          sessionRef.current?.broadcast({
            type: 'PLAYER_EMOTE',
            peerId: pid,
            emotion: pkt.emotion,
            label: pkt.label,
          });
        }
      },
      onError: (msg) => {
        setRoomError(msg);
        setConnectionStatus('ERROR');
      },
    });

    sessionRef.current = sess;
  };

  const handleJoinRoom = () => {
    const cleanCode = joinCodeInput.trim().toUpperCase();
    if (cleanCode.length < 4) {
      setRoomError('Masukkan 5-digit Kode Room teman yang valid.');
      return;
    }
    playPullConfirm(6);
    leaveActiveRoom();
    setActiveRoomCode(cleanCode);
    setIsHostRoom(false);
    setInRoom(true);
    setConnectionStatus(`MENGHUBUNGI ${cleanCode}...`);
    setRoomError('');

    const sess = createMultiplayerSession({
      mode: 'client',
      roomCode: cleanCode,
      onReady: (assignedId) => {
        setMyPeerId(assignedId);
        setConnectionStatus('TERHUBUNG KE HOST');
        sess.sendToHost({
          type: 'JOIN_HELLO',
          peerId: assignedId,
          nickname: myInfoRef.current.nickname.trim() || 'GUEST',
          charId: myInfoRef.current.charId,
        });
      },
      onPeerDisconnect: () => {
        setRoomError('Koneksi ke Host terputus.');
        setConnectionStatus('TERPUTUS');
      },
      onMessage: (pkt) => {
        if (pkt.type === 'ROOM_UPDATE') {
          setSeats(pkt.seats || []);
          setRoomRules({ maxTurns: pkt.maxTurns || 20, speed: pkt.speed || 'normal' });
        } else if (pkt.type === 'ROOM_REJECTED') {
          setRoomError(pkt.reason || 'Gagal bergabung ke room.');
        } else if (pkt.type === 'PLAYER_EMOTE') {
          showLobbyEmote(pkt.peerId, pkt.emotion, pkt.label);
        } else if (pkt.type === 'START_MATCH') {
          playPullConfirm(10);
          handedOffRef.current = true;
          onStartMatch({
            isMabar: true,
            isHost: false,
            myPeerId: sess.getSelfId(),
            roomCode: cleanCode,
            session: sess,
            initialState: pkt.initialState,
            maxTurns: pkt.maxTurns,
            speed: pkt.speed,
          });
        }
      },
      onError: (msg) => {
        setRoomError(msg);
        setConnectionStatus('GANGGUAN');
      },
    });

    sessionRef.current = sess;
  };

  // Sinkronkan pilihan Agent jika pemain mengganti Agent saat berada di dalam Room
  const handleSelectAgent = (agentId) => {
    playUiClick(740);
    setSelectedId(agentId);
    if (!inRoom || !sessionRef.current) return;
    if (isHostRoom) {
      const next = seatsRef.current.map((s) =>
        s.peerId === myPeerId ? { ...s, charId: agentId } : s
      );
      broadcastRoomState(next);
    } else {
      sessionRef.current.sendToHost({
        type: 'CLIENT_LOBBY_UPDATE',
        charId: agentId,
      });
    }
  };

  const handleToggleReady = () => {
    if (isHostRoom || !sessionRef.current) return;
    playUiClick(820);
    const mine = seatsRef.current.find((s) => s.peerId === myPeerId);
    sessionRef.current.sendToHost({
      type: 'CLIENT_LOBBY_UPDATE',
      ready: !mine?.ready,
    });
  };

  const handleAddBot = () => {
    if (!isHostRoom || seatsRef.current.length >= 4) return;
    playUiClick(760);
    const usedChars = new Set(seatsRef.current.map((s) => s.charId));
    const botChar =
      COMPLETED_PLAYABLE_AGENT_IDS.find((id) => !usedChars.has(id)) || 'milanomochi';
    const char = CHARACTER_MAP[botChar];
    const next = [
      ...seatsRef.current,
      {
        peerId: null,
        nickname: `${char.name} (BOT)`,
        charId: botChar,
        isAI: true,
        isHost: false,
        ready: true,
      },
    ];
    broadcastRoomState(next);
  };

  const handleRemoveBot = (slotIdx) => {
    if (!isHostRoom) return;
    playUiClick(620);
    const next = seatsRef.current.filter((_, idx) => idx !== slotIdx);
    broadcastRoomState(next);
  };

  const handleChangeRules = (nextRules) => {
    if (!isHostRoom) return;
    playUiClick(700);
    broadcastRoomState(seatsRef.current, nextRules);
  };

  const handleSendLobbyEmote = (emotion, label) => {
    playUiClick(860);
    showLobbyEmote(myPeerId, emotion, label);
    if (isHostRoom) {
      sessionRef.current?.broadcast({
        type: 'PLAYER_EMOTE',
        peerId: myPeerId,
        emotion,
        label,
      });
    } else {
      sessionRef.current?.sendToHost({
        type: 'PLAYER_EMOTE',
        emotion,
        label,
      });
    }
  };

  const handleHostStartMabar = () => {
    if (!isHostRoom || !sessionRef.current) return;
    playPullConfirm(10);
    const initialState = createInitialGameState({
      seats: seatsRef.current,
      maxTurns: rulesRef.current.maxTurns,
      speed: rulesRef.current.speed,
      isMabar: true,
      roomCode: activeRoomCode,
    });
    sessionRef.current.broadcast({
      type: 'START_MATCH',
      initialState,
      roomCode: activeRoomCode,
      maxTurns: rulesRef.current.maxTurns,
      speed: rulesRef.current.speed,
    });
    handedOffRef.current = true;
    onStartMatch({
      isMabar: true,
      isHost: true,
      myPeerId,
      roomCode: activeRoomCode,
      session: sessionRef.current,
      initialState,
      maxTurns: rulesRef.current.maxTurns,
      speed: rulesRef.current.speed,
    });
  };

  const selectedChar = CHARACTER_MAP[selectedId] || agents[0];
  const skill = selectedChar?.monopolySkill;
  const previewEmotion = PREVIEW_EMOTIONS[previewEmotionIdx];

  return (
    <div className="min-h-screen bg-[#0d0e12] text-white flex flex-col overflow-x-hidden">
      <div className="h-1.5 w-full hazard-stripes opacity-90" />

      {/* Top Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-8 py-3.5 bg-black/60 border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              playUiClick(640);
              leaveActiveRoom();
              onBackToGacha();
            }}
            className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/15 -skew-x-6 text-xs font-tech font-bold uppercase cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 skew-x-6" />
            <span className="skew-x-6">BACK TO GACHA</span>
          </button>

          <div>
            <h1 className="font-display italic text-xl sm:text-2xl text-white uppercase leading-none">
              MONOPOLY // PLAY &amp; MABAR LOBBY
            </h1>
            <span className="font-tech text-[10px] tracking-[0.22em] text-[#d8fa00] uppercase">
              5 AGENT AKTIF BER-SPRITE SHEET // SOLO AI ATAU PRIVATE ROOM
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            playUiClick(780);
            onToggleFullscreen?.();
          }}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:border-[#d8fa00] hover:text-[#d8fa00] font-tech font-bold text-xs cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          <span>{isFullscreen ? 'EXIT FULLSCREEN' : 'FULLSCREEN'}</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: 5 Completed Agent Roster + Sprite Preview */}
        <section className="lg:col-span-6 flex flex-col gap-4">
          <div className="bg-[#12141d] border border-white/15 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display italic text-lg text-white uppercase">
                PILIH KARAKTER AGENT (5 TERSEDIA)
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#d8fa00]/15 border border-[#d8fa00]/45 font-tech text-[10px] font-bold text-[#d8fa00]">
                100% ANIMATED SPRITE READY
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {agents.map((agent) => {
                const isSelected = selectedChar.id === agent.id;
                const rankColor = RANK_META[agent.rank].color;
                const ownedCopies = inventory[agent.id] || 0;

                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => handleSelectAgent(agent.id)}
                    className={`group relative flex flex-col rounded-xl p-1.5 border-2 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#d8fa00] bg-[#1c202e] shadow-[0_0_20px_rgba(216,250,0,0.3)]'
                        : 'border-white/15 bg-[#151822] hover:border-white/40'
                    }`}
                  >
                    <div className="relative w-full aspect-[3/4] rounded-lg overflow-hidden bg-[#0a0b10]">
                      <CharacterArtwork
                        character={agent}
                        animated={false}
                        imgClassName="object-cover object-[center_18%]"
                      />
                      <div className="absolute top-1.5 left-1.5 flex items-center gap-1 flex-wrap">
                        <span
                          className="px-1.5 py-0.5 font-display italic text-[10px] text-black"
                          style={{ backgroundColor: rankColor }}
                        >
                          {agent.rank}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-black/80 text-[#d8fa00] font-tech text-[8px] border border-[#d8fa00]/50">
                          SPRITE
                        </span>
                        {agent.video && (
                          <span className="px-1.5 py-0.5 rounded bg-black/80 text-cyan-300 font-tech text-[8px] border border-cyan-400/50">
                            VIDEO
                          </span>
                        )}
                      </div>
                      {ownedCopies > 0 && (
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/85 border border-white/25 font-tech text-[8px] text-white">
                          GACHA M{Math.min(6, ownedCopies - 1)}
                        </span>
                      )}
                    </div>

                    <div className="pt-2 px-1">
                      <div className="font-display italic text-xs text-white truncate">
                        {agent.name}
                      </div>
                      <div className="font-tech text-[9px] text-white/55 truncate">
                        {agent.monopolySkill?.activeName}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Agent Live Sprite & Skill Preview */}
          <div className="bg-[#12141d] border border-white/15 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <div className="w-24 aspect-[3/4] rounded-xl overflow-hidden border-2 border-[#d8fa00] bg-[#0a0b10] shrink-0">
                <CharacterArtwork
                  character={selectedChar}
                  animated={true}
                  imgClassName="object-cover object-[center_18%]"
                />
              </div>

              <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
                <div className="font-tech text-[10px] tracking-[0.2em] text-[#d8fa00] uppercase">
                  {selectedChar.faction}
                </div>
                <h3 className="font-display italic text-xl text-white uppercase leading-none">
                  {selectedChar.name}
                </h3>

                <div className="flex items-center justify-center sm:justify-start gap-3">
                  <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-black/50 border border-white/10">
                    <BoardCharacterSprite
                      character={selectedChar}
                      animState={previewAnim}
                      direction={previewDir}
                      playerColor="#d8fa00"
                      isCurrentTurn={true}
                    />
                    <span className="font-tech text-[8px] text-white/60 uppercase">
                      PION PAPAN
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playUiClick(780);
                      setPreviewEmotionIdx((i) => (i + 1) % PREVIEW_EMOTIONS.length);
                    }}
                    className="flex flex-col items-center gap-1 p-2 rounded-xl bg-black/50 border border-white/10 hover:border-[#d8fa00]/60 cursor-pointer"
                    title="Klik untuk ganti ekspresi"
                  >
                    <ExpressionAvatar
                      character={selectedChar}
                      emotion={previewEmotion}
                      playerColor="#d8fa00"
                      className="w-12 h-12"
                    />
                    <span className="font-tech text-[8px] text-[#d8fa00] uppercase">
                      {previewEmotion}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl bg-black/45 border border-white/10">
              <div className="flex items-center gap-1">
                {[
                  { id: 'idle', label: 'IDLE' },
                  { id: 'walk', label: 'JALAN' },
                  { id: 'run', label: 'LARI' },
                ].map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      playUiClick(720);
                      setPreviewAnim(a.id);
                    }}
                    className={`px-2.5 py-1 rounded font-tech font-bold text-[10px] cursor-pointer ${
                      previewAnim === a.id
                        ? 'bg-[#d8fa00] text-black'
                        : 'bg-white/10 text-white/70 hover:bg-white/20'
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                {['front', 'right', 'back', 'left'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      playUiClick(680);
                      setPreviewDir(d);
                    }}
                    className={`px-2 py-1 rounded font-tech text-[9px] uppercase cursor-pointer ${
                      previewDir === d
                        ? 'bg-cyan-400 text-black font-bold'
                        : 'bg-white/10 text-white/60 hover:bg-white/20'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {skill && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="flex items-center gap-1.5 font-tech font-bold text-[10px] text-cyan-300 uppercase">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>PASSIVE // {skill.passiveName}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-white/75 leading-snug">{skill.passiveDesc}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.03] border border-[#d8fa00]/30">
                  <div className="flex items-center gap-1.5 font-tech font-bold text-[10px] text-[#d8fa00] uppercase">
                    <Zap className="w-3.5 h-3.5" />
                    <span>ACTIVE // {skill.activeName}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-white/75 leading-snug">{skill.activeDesc}</p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right: Mode Selection (SOLO vs AI / BUAT PRIVATE ROOM / GABUNG ROOM) */}
        <section className="lg:col-span-6 flex flex-col gap-4">
          {/* Mode Tabs */}
          {!inRoom && (
            <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-[#12141d] border border-white/15">
              {[
                { id: 'solo', label: 'SOLO VS AI', icon: Bot },
                { id: 'host', label: 'BUAT ROOM', icon: PlusSquare },
                { id: 'join', label: 'GABUNG ROOM', icon: LogIn },
              ].map((t) => {
                const Icon = t.icon;
                const active = playTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playUiClick(740);
                      setRoomError('');
                      setPlayTab(t.id);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl font-display italic text-xs sm:text-sm transition-all cursor-pointer ${
                      active
                        ? 'bg-[#d8fa00] text-black shadow-[0_0_20px_rgba(216,250,0,0.3)]'
                        : 'bg-white/5 text-white/70 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Private Room Lobby */}
          {inRoom ? (
            <PrivateRoomLobby
              isHost={isHostRoom}
              roomCode={activeRoomCode}
              myPeerId={myPeerId}
              seats={seats}
              maxTurns={roomRules.maxTurns}
              speed={roomRules.speed}
              connectionStatus={connectionStatus}
              errorMsg={roomError}
              lobbyEmotes={lobbyEmotes}
              selectedCharId={selectedChar.id}
              onChangeRules={handleChangeRules}
              onToggleReady={handleToggleReady}
              onAddBot={handleAddBot}
              onRemoveBot={handleRemoveBot}
              onStartMabar={handleHostStartMabar}
              onLeaveRoom={leaveActiveRoom}
              onSendEmote={handleSendLobbyEmote}
            />
          ) : playTab === 'solo' ? (
            /* SOLO VS AI SETTINGS */
            <div className="bg-[#12141d] border border-white/15 rounded-2xl p-5 space-y-5">
              <div>
                <h2 className="font-display italic text-lg text-white uppercase">
                  SOLO MATCH // MELAWAN AI
                </h2>
                <p className="font-tech text-xs text-white/60 mt-1">
                  Main langsung melawan 1–3 Bot AI dari 5 karakter Agent ber-sprite sheet lengkap.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="flex items-center gap-1 font-tech text-[10px] text-white/60 uppercase mb-1.5">
                    <Bot className="w-3.5 h-3.5 text-cyan-400" />
                    <span>LAWAN AI</span>
                  </label>
                  <div className="flex gap-1">
                    {[1, 2, 3].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setAiCount(n)}
                        className={`flex-1 py-2 rounded font-display italic text-xs cursor-pointer ${
                          aiCount === n ? 'bg-[#d8fa00] text-black' : 'bg-white/10 text-white/70'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1 font-tech text-[10px] text-white/60 uppercase mb-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#ffb800]" />
                    <span>BATAS TURN</span>
                  </label>
                  <div className="flex gap-1">
                    {[15, 20, 30].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setMaxTurns(t)}
                        className={`flex-1 py-2 rounded font-display italic text-xs cursor-pointer ${
                          maxTurns === t ? 'bg-[#d8fa00] text-black' : 'bg-white/10 text-white/70'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1 font-tech text-[10px] text-white/60 uppercase mb-1.5">
                    <Gauge className="w-3.5 h-3.5 text-pink-400" />
                    <span>KECEPATAN</span>
                  </label>
                  <div className="flex gap-1">
                    {[
                      { id: 'normal', label: 'NORM' },
                      { id: 'fast', label: 'FAST' },
                    ].map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => setSpeed(sp.id)}
                        className={`flex-1 py-2 rounded font-tech font-bold text-[10px] cursor-pointer ${
                          speed === sp.id ? 'bg-[#d8fa00] text-black' : 'bg-white/10 text-white/70'
                        }`}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playPullConfirm(10);
                  onStartMatch({
                    isMabar: false,
                    humanCharId: selectedChar.id,
                    aiCount,
                    maxTurns,
                    speed,
                  });
                }}
                className="w-full flex items-center justify-center gap-3 py-4 bg-[#d8fa00] hover:bg-white text-black font-display italic text-lg tracking-wider -skew-x-6 shadow-[0_0_28px_rgba(216,250,0,0.45)] transition-all active:scale-95 cursor-pointer"
              >
                <Play className="w-5 h-5 skew-x-6 fill-black" />
                <span className="skew-x-6">START MONOPOLY MATCH (FULLSCREEN)</span>
              </button>
            </div>
          ) : playTab === 'host' ? (
            /* HOST PRIVATE ROOM ENTRY */
            <div className="bg-[#12141d] border border-cyan-400/30 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-cyan-400" />
                <h2 className="font-display italic text-lg text-white uppercase">
                  BUAT PRIVATE ROOM MABAR
                </h2>
              </div>
              <p className="font-tech text-xs text-white/65 leading-relaxed">
                Buat ruang privat dengan kode 5 digit. Bagikan Kode Room atau Invite Link ke teman-teman (hingga 4 pemain, bisa campur Bot AI).
              </p>

              <div>
                <label className="block font-tech text-[10px] text-white/60 uppercase mb-1.5">
                  NICKNAME KAMU DI ROOM:
                </label>
                <input
                  type="text"
                  maxLength={16}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Masukkan Nickname..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/20 focus:border-[#d8fa00] outline-none font-tech text-sm text-white"
                />
              </div>

              <button
                type="button"
                onClick={handleHostRoom}
                className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-cyan-400 hover:bg-white text-black font-display italic text-lg tracking-wider -skew-x-6 shadow-[0_0_25px_rgba(34,211,238,0.4)] transition-all active:scale-95 cursor-pointer"
              >
                <PlusSquare className="w-5 h-5 skew-x-6" />
                <span className="skew-x-6">BUAT PRIVATE ROOM SEKARANG</span>
              </button>
            </div>
          ) : (
            /* JOIN PRIVATE ROOM ENTRY */
            <div className="bg-[#12141d] border border-[#d8fa00]/30 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <LogIn className="w-5 h-5 text-[#d8fa00]" />
                <h2 className="font-display italic text-lg text-white uppercase">
                  GABUNG PRIVATE ROOM TEMAN
                </h2>
              </div>
              <p className="font-tech text-xs text-white/65 leading-relaxed">
                Masukkan Nickname dan 5-Digit Kode Room dari Host untuk masuk ke ruang tunggu, memilih Agent, dan bermain real-time.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-tech text-[10px] text-white/60 uppercase mb-1.5">
                    NICKNAME:
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Nama Kamu..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/20 focus:border-[#d8fa00] outline-none font-tech text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block font-tech text-[10px] text-white/60 uppercase mb-1.5">
                    KODE ROOM (5 DIGIT):
                  </label>
                  <input
                    type="text"
                    maxLength={8}
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="Contoh: RGR8K"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/20 focus:border-[#d8fa00] outline-none font-display italic text-base tracking-widest text-[#d8fa00] uppercase"
                  />
                </div>
              </div>

              {roomError && (
                <div className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 font-tech text-xs text-rose-200">
                  {roomError}
                </div>
              )}

              <button
                type="button"
                onClick={handleJoinRoom}
                className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-[#d8fa00] hover:bg-white text-black font-display italic text-lg tracking-wider -skew-x-6 shadow-[0_0_25px_rgba(216,250,0,0.4)] transition-all active:scale-95 cursor-pointer"
              >
                <LogIn className="w-5 h-5 skew-x-6" />
                <span className="skew-x-6">GABUNG KE ROOM</span>
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
