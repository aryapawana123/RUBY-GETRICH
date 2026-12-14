import React from 'react';
import { Crown, Lock, Shield, Sparkles, Zap } from 'lucide-react';
import { CHARACTER_MAP } from '../../data/characters';
import { calculatePlayerNetWorth, getPlayerColorMonopolies } from '../../utils/monopolyEngine';
import { ExpressionAvatar } from './BoardCharacterSprite';

/**
 * Kartu HUD Pemain (mendukung mode dock 4 sudut Fullscreen maupun kartu penuh).
 */
export default function PlayerHudCard({
  player,
  properties,
  isCurrentTurn,
  isMe = false,
  canUseActiveSkill = false,
  onTriggerSkill,
  compactDock = false,
}) {
  const char = CHARACTER_MAP[player.charId];
  const skill = char?.monopolySkill;
  const netWorth = calculatePlayerNetWorth(player, properties);
  const monopolies = getPlayerColorMonopolies(properties, player.id);

  return (
    <div
      className={`relative rounded-xl border-2 backdrop-blur-md transition-all ${
        compactDock ? 'p-2.5 w-60 lg:w-68' : 'p-3'
      } ${
        player.bankrupt
          ? 'opacity-45 grayscale bg-[#0d0e13]/85 border-white/10'
          : isCurrentTurn
            ? 'bg-[#171b28]/95 shadow-2xl'
            : 'bg-[#10121b]/88 border-white/15'
      }`}
      style={{
        borderColor: !player.bankrupt && isCurrentTurn ? player.color : undefined,
        boxShadow:
          !player.bankrupt && isCurrentTurn ? `0 0 24px ${player.color}44` : undefined,
      }}
    >
      {/* Top Row: Expression Avatar + Name & Turn Indicator */}
      <div className="flex items-start gap-2.5">
        <ExpressionAvatar
          character={char}
          emotion={player.emotion}
          playerColor={player.color}
          className={compactDock ? 'w-11 h-11' : 'w-14 h-14'}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: player.color }}
              />
              <span className="font-display italic text-xs sm:text-sm text-white uppercase truncate">
                {player.nickname || player.name}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {player.isHost && !player.isAI && (
                <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-[#ffb800] text-black font-tech text-[8px] font-bold">
                  <Crown className="w-2.5 h-2.5" />
                  HOST
                </span>
              )}
              <span
                className={`px-1.5 py-0.5 rounded font-tech text-[8px] font-bold uppercase ${
                  player.isAI
                    ? 'bg-purple-500/30 text-purple-200 border border-purple-400/40'
                    : isMe
                      ? 'bg-[#d8fa00] text-black'
                      : 'bg-cyan-400/25 text-cyan-200 border border-cyan-400/40'
                }`}
              >
                {player.isAI ? 'AI' : isMe ? 'YOU' : 'TEMAN'}
              </span>
            </div>
          </div>

          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-display italic text-base sm:text-lg text-[#d8fa00] leading-none">
              ${player.cash.toLocaleString('id-ID')}
            </span>
            <span className="font-tech text-[9px] text-white/60">
              NW ${netWorth.toLocaleString('id-ID')}
            </span>
          </div>

          {/* Speech Bubble Reaction */}
          {player.bubble && (
            <div className="mt-1 px-2 py-0.5 rounded bg-black/65 border border-white/10 text-[9px] text-white/85 truncate">
              &ldquo;{player.bubble}&rdquo;
            </div>
          )}
        </div>
      </div>

      {/* Status Chips & Monopoly Count */}
      {(monopolies.length > 0 ||
        player.shields > 0 ||
        player.doubleRentTurns > 0 ||
        player.jailTurns > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-1 text-[8px] font-tech">
          {monopolies.length > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-[#ffb800]/20 border border-[#ffb800]/60 text-[#ffb800] font-bold">
              ★ {monopolies.length} MONOPOLY
            </span>
          )}
          {player.shields > 0 && (
            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/50 text-cyan-300">
              <Shield className="w-2.5 h-2.5" />
              SHIELD x{player.shields}
            </span>
          )}
          {player.doubleRentTurns > 0 && (
            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-pink-500/20 border border-pink-400/50 text-pink-300">
              <Sparkles className="w-2.5 h-2.5" />
              SEWA 2x ({player.doubleRentTurns}T)
            </span>
          )}
          {player.jailTurns > 0 && (
            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-500/20 border border-red-400/50 text-red-300">
              <Lock className="w-2.5 h-2.5" />
              DETENTION ({player.jailTurns}T)
            </span>
          )}
        </div>
      )}

      {/* Interactive Active Skill Button for Local Player */}
      {isMe && !player.isAI && !player.bankrupt && skill && (
        <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-tech font-bold text-[9px] text-[#d8fa00] truncate">
              {skill.activeName}
            </div>
            <div className="text-[8px] text-white/55 truncate" title={skill.activeDesc}>
              {skill.activeDesc}
            </div>
          </div>
          <button
            type="button"
            onClick={onTriggerSkill}
            disabled={!canUseActiveSkill || player.skillCooldown > 0}
            className={`shrink-0 flex items-center gap-1 px-2 py-1 rounded font-tech font-bold text-[9px] uppercase transition-all ${
              canUseActiveSkill && player.skillCooldown === 0
                ? 'bg-[#d8fa00] hover:bg-white text-black shadow-[0_0_12px_rgba(216,250,0,0.5)] cursor-pointer'
                : 'bg-white/10 text-white/40 cursor-not-allowed'
            }`}
          >
            <Zap className="w-3 h-3" />
            <span>{player.skillCooldown > 0 ? `CD ${player.skillCooldown}` : 'SKILL'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
