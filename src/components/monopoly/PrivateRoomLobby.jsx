import React, { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Crown,
  Link2,
  LogOut,
  Play,
  Plus,
  Trash2,
  UserCheck,
  Users,
  Wifi,
} from 'lucide-react';
import { CHARACTER_MAP } from '../../data/characters';
import { PLAYER_COLORS } from '../../utils/monopolyEngine';
import { ExpressionAvatar } from './BoardCharacterSprite';
import EmotePicker from './EmotePicker';

export default function PrivateRoomLobby({
  isHost,
  roomCode,
  myPeerId,
  seats,
  maxTurns,
  speed,
  connectionStatus,
  errorMsg,
  lobbyEmotes,
  onChangeRules,
  onToggleReady,
  onAddBot,
  onRemoveBot,
  onStartMabar,
  onLeaveRoom,
  onSendEmote,
  selectedCharId,
}) {
  const [copiedType, setCopiedType] = useState(null);

  const mySeat = seats.find((s) => s.peerId === myPeerId);
  const humanSeats = seats.filter((s) => !s.isAI);
  const allHumansReady = humanSeats.every((s) => s.isHost || s.ready);
  const canHostStart = isHost && seats.length >= 2 && allHumansReady;

  const copyRoomCode = () => {
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopiedType('code');
    setTimeout(() => setCopiedType(null), 1800);
  };

  const copyInviteLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedType('link');
    setTimeout(() => setCopiedType(null), 1800);
  };

  return (
    <div className="bg-[#12141d] border-2 border-cyan-400/35 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_0_32px_rgba(34,211,238,0.12)]">
      {/* Room Header & Invite Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-400/15 border border-cyan-400/40 font-tech text-[10px] font-bold text-cyan-300">
              <Wifi className="w-3 h-3" />
              {connectionStatus}
            </span>
            <span className="font-tech text-[10px] text-white/55 uppercase">
              {isHost ? 'KAMU HOST ROOM' : 'TERHUBUNG KE HOST'}
            </span>
          </div>
          <div className="flex items-center gap-2.5 mt-1.5">
            <span className="font-tech text-xs text-white/60 uppercase">KODE ROOM:</span>
            <span className="px-3 py-1 rounded-lg bg-[#d8fa00] text-black font-display italic text-lg tracking-widest shadow">
              {roomCode}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyRoomCode}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 font-tech text-[11px] font-bold cursor-pointer"
          >
            {copiedType === 'code' ? <Check className="w-3.5 h-3.5 text-[#d8fa00]" /> : <Copy className="w-3.5 h-3.5 text-cyan-300" />}
            <span>{copiedType === 'code' ? 'TERSALIN!' : 'COPY CODE'}</span>
          </button>

          <button
            type="button"
            onClick={copyInviteLink}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 font-tech text-[11px] font-bold text-cyan-200 cursor-pointer"
          >
            {copiedType === 'link' ? <Check className="w-3.5 h-3.5 text-[#d8fa00]" /> : <Link2 className="w-3.5 h-3.5" />}
            <span>{copiedType === 'link' ? 'LINK TERSALIN!' : 'COPY INVITE LINK'}</span>
          </button>

          <button
            type="button"
            onClick={onLeaveRoom}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 font-tech text-[11px] font-bold text-rose-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>KELUAR</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 font-tech text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* 4 Player Slots */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((slotIdx) => {
          const seat = seats[slotIdx];
          const color = PLAYER_COLORS[slotIdx];
          if (!seat) {
            return (
              <div
                key={slotIdx}
                className="flex items-center justify-between gap-2 p-3 rounded-xl border border-dashed border-white/15 bg-black/30 min-h-[78px]"
              >
                <div className="flex items-center gap-2.5 text-white/40">
                  <Users className="w-5 h-5" />
                  <div>
                    <div className="font-tech text-xs font-bold">SLOT #{slotIdx + 1} KOSONG</div>
                    <div className="font-tech text-[10px]">Menunggu teman bergabung...</div>
                  </div>
                </div>
                {isHost && (
                  <button
                    type="button"
                    onClick={onAddBot}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-[#d8fa00] hover:text-black border border-white/15 font-tech text-[10px] font-bold transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ BOT AI</span>
                  </button>
                )}
              </div>
            );
          }

          const char = CHARACTER_MAP[seat.charId];
          const isMe = !seat.isAI && seat.peerId === myPeerId;
          const liveEmote = lobbyEmotes?.[seat.peerId || `bot-${slotIdx}`];

          return (
            <div
              key={seat.peerId || `slot-${slotIdx}`}
              className={`relative flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${
                isMe ? 'bg-[#1a2030] border-[#d8fa00]' : 'bg-[#0e1018] border-white/15'
              }`}
            >
              <ExpressionAvatar
                character={char}
                emotion={liveEmote?.emotion || (seat.ready || seat.isHost ? 'happy' : 'normal')}
                playerColor={color}
                className="w-12 h-12"
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-display italic text-sm text-white truncate">
                    {seat.nickname}
                  </span>
                  {seat.isHost && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#ffb800] text-black font-tech text-[9px] font-bold">
                      <Crown className="w-2.5 h-2.5" />
                      HOST
                    </span>
                  )}
                  {isMe && !seat.isHost && (
                    <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-black font-tech text-[9px] font-bold">
                      YOU
                    </span>
                  )}
                  {seat.isAI && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-purple-500/30 border border-purple-400/50 text-purple-200 font-tech text-[9px] font-bold">
                      <Bot className="w-2.5 h-2.5" />
                      BOT AI
                    </span>
                  )}
                </div>

                <div className="font-tech text-[10px] text-white/65 truncate mt-0.5">
                  AGENT: <span className="text-[#d8fa00] font-bold">{char?.name}</span>
                </div>
                <div className="font-tech text-[9px] text-white/45 truncate">
                  {char?.monopolySkill?.activeName}
                </div>
              </div>

              <div className="flex flex-col items-end gap-1">
                <span
                  className={`px-2 py-0.5 rounded font-tech text-[9px] font-bold ${
                    seat.isHost || seat.isAI || seat.ready
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                      : 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                  }`}
                >
                  {seat.isHost ? 'HOST SIAP' : seat.isAI ? 'BOT SIAP' : seat.ready ? 'SIAP!' : 'PILIH...'}
                </span>

                {isHost && seat.isAI && (
                  <button
                    type="button"
                    onClick={() => onRemoveBot(slotIdx)}
                    className="p-1 rounded bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 cursor-pointer"
                    title="Hapus Bot"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {liveEmote && (
                <div className="absolute -top-2.5 left-12 px-2 py-0.5 rounded-full bg-white text-black font-tech text-[9px] font-bold shadow-lg border border-black animate-bounce">
                  {liveEmote.label}!
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Lobby Quick Emotes */}
      <div>
        <div className="font-tech text-[10px] text-white/60 uppercase mb-1.5">
          KIRIM REAKSI LOBBY KE TEMAN:
        </div>
        <EmotePicker
          charId={selectedCharId}
          accentColor="#22d3ee"
          onSendEmote={onSendEmote}
        />
      </div>

      {/* Rules & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="font-tech text-[10px] text-white/55">TURN:</span>
            {[15, 20, 30].map((t) => (
              <button
                key={t}
                type="button"
                disabled={!isHost}
                onClick={() => onChangeRules({ maxTurns: t, speed })}
                className={`px-2 py-1 rounded font-display italic text-xs ${
                  maxTurns === t
                    ? 'bg-[#d8fa00] text-black'
                    : 'bg-white/10 text-white/65'
                } ${!isHost ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer hover:bg-white/20'}`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-tech text-[10px] text-white/55">SPEED:</span>
            {['normal', 'fast'].map((sp) => (
              <button
                key={sp}
                type="button"
                disabled={!isHost}
                onClick={() => onChangeRules({ maxTurns, speed: sp })}
                className={`px-2 py-1 rounded font-tech font-bold text-[10px] uppercase ${
                  speed === sp ? 'bg-[#d8fa00] text-black' : 'bg-white/10 text-white/65'
                } ${!isHost ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer hover:bg-white/20'}`}
              >
                {sp === 'normal' ? 'NORM' : 'FAST'}
              </button>
            ))}
          </div>
        </div>

        {isHost ? (
          <button
            type="button"
            disabled={!canHostStart}
            onClick={onStartMabar}
            className={`flex items-center gap-2 px-6 py-3 font-display italic text-base tracking-wider -skew-x-6 transition-all ${
              canHostStart
                ? 'bg-[#d8fa00] hover:bg-white text-black shadow-[0_0_25px_rgba(216,250,0,0.45)] cursor-pointer active:scale-95'
                : 'bg-white/10 text-white/40 cursor-not-allowed'
            }`}
          >
            <Play className="w-4 h-4 skew-x-6 fill-current" />
            <span className="skew-x-6">
              {seats.length < 2
                ? 'BUTUH MIN. 2 PESERTA'
                : !allHumansReady
                  ? 'MENUNGGU TEMAN READY...'
                  : 'START MABAR MATCH'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleReady}
            className={`flex items-center gap-2 px-6 py-3 font-display italic text-base tracking-wider -skew-x-6 transition-all cursor-pointer active:scale-95 ${
              mySeat?.ready
                ? 'bg-emerald-400 text-black shadow-[0_0_20px_rgba(52,211,153,0.45)]'
                : 'bg-[#d8fa00] hover:bg-white text-black shadow-[0_0_24px_rgba(216,250,0,0.45)]'
            }`}
          >
            <UserCheck className="w-4 h-4 skew-x-6" />
            <span className="skew-x-6">{mySeat?.ready ? 'SUDAH SIAP (BATAL?)' : 'SIAP / READY'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
