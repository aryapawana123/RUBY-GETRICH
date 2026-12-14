import React from 'react';
import { Building2, Crown, Dices, Flag, Home, Lock, Plane, Receipt, Sparkles, Vault } from 'lucide-react';
import { CHARACTER_MAP } from '../../data/characters';
import { DISTRICT_COLORS, getTileFacingDirection, getTileGridPosition } from '../../utils/monopolyEngine';
import { BoardCharacterSprite } from './BoardCharacterSprite';

/**
 * Satu petak di atas papan Monopoly 7x7.
 */
export default function MonopolyTile({
  tile,
  propState,
  playersOnTile,
  players,
  currentPlayerId,
  movingPlayerId,
  movingAnimState,
  hasFullMonopoly,
  isWarpSelectable,
  onSelectWarp,
}) {
  const pos = getTileGridPosition(tile.id);
  const owner = propState ? players.find((p) => p.id === propState.ownerId) : null;
  const district = tile.group ? DISTRICT_COLORS[tile.group] : null;
  const direction = getTileFacingDirection(tile.id);

  const renderTileIcon = () => {
    switch (tile.type) {
      case 'START':
        return <Flag className="w-4 h-4 text-[#d8fa00]" />;
      case 'DETENTION':
        return <Lock className="w-4 h-4 text-red-400" />;
      case 'JACKPOT_VAULT':
        return <Vault className="w-4 h-4 text-[#ffb800]" />;
      case 'SUBWAY_WARP':
        return <Plane className="w-4 h-4 text-cyan-400" />;
      case 'CASINO':
        return <Dices className="w-4 h-4 text-pink-400" />;
      case 'CHANCE':
        return <Sparkles className="w-4 h-4 text-purple-300" />;
      case 'TAX':
        return <Receipt className="w-4 h-4 text-orange-400" />;
      default:
        return null;
    }
  };

  const level = propState?.level || 0;

  return (
    <div
      onClick={() => {
        if (isWarpSelectable && onSelectWarp) onSelectWarp(tile.id);
      }}
      style={{
        gridRow: pos.row,
        gridColumn: pos.col,
        borderColor: owner ? owner.color : isWarpSelectable ? '#d8fa00' : undefined,
        boxShadow:
          hasFullMonopoly && owner
            ? `inset 0 0 18px ${owner.color}44, 0 0 12px ${owner.color}55`
            : isWarpSelectable
              ? '0 0 16px rgba(216,250,0,0.65)'
              : undefined,
      }}
      className={`relative min-h-[76px] sm:min-h-[88px] rounded-lg border bg-[#131620] overflow-visible flex flex-col justify-between transition-all ${
        isWarpSelectable
          ? 'cursor-pointer ring-2 ring-[#d8fa00] hover:scale-105 z-20'
          : owner
            ? 'border-2'
            : 'border-white/10'
      }`}
    >
      {/* District Header Color Bar (Property) atau Corner Accent */}
      {district ? (
        <div
          className="h-2.5 w-full rounded-t-md flex items-center justify-between px-1"
          style={{ backgroundColor: district.hex }}
        >
          {hasFullMonopoly && (
            <span className="text-[7px] font-display italic text-black bg-[#d8fa00] px-1 rounded-sm leading-tight">
              2X
            </span>
          )}
        </div>
      ) : (
        <div className="h-1.5 w-full rounded-t-md bg-white/10" />
      )}

      {/* Tile Label & Price / Building Level */}
      <div className="px-1 py-0.5 flex-1 flex flex-col items-center justify-center text-center leading-tight">
        {renderTileIcon()}
        <span className="mt-0.5 font-tech font-bold text-[9px] sm:text-[10px] text-white uppercase tracking-tight line-clamp-1">
          {tile.short}
        </span>

        {tile.type === 'PROPERTY' && (
          <div className="mt-0.5 flex items-center justify-center gap-0.5">
            {level === 0 ? (
              <span className="font-tech text-[9px] text-white/55">${tile.price}</span>
            ) : level === 1 ? (
              <Home className="w-3 h-3" style={{ color: owner?.color || '#fff' }} />
            ) : level === 2 ? (
              <div className="flex items-center gap-0.5">
                <Building2 className="w-3 h-3" style={{ color: owner?.color || '#fff' }} />
                <span className="font-tech text-[8px] text-white/80">Lv2</span>
              </div>
            ) : (
              <div className="flex items-center gap-0.5 px-1 rounded bg-[#ffb800]/20 border border-[#ffb800]/70">
                <Crown className="w-2.5 h-2.5 text-[#ffb800]" />
                <span className="font-tech font-bold text-[8px] text-[#ffb800]">LM</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Owner Bottom Strip */}
      {owner && (
        <div
          className="h-1 w-full rounded-b-md"
          style={{ backgroundColor: owner.color }}
        />
      )}

      {/* Animated Player Pions Standing on This Tile */}
      {playersOnTile.length > 0 && (
        <div className="absolute inset-0 z-30 flex items-end justify-center gap-0.5 pb-1 pointer-events-none">
          {playersOnTile.map((p) => {
            const char = CHARACTER_MAP[p.charId];
            const isMoving = movingPlayerId === p.id;
            return (
              <BoardCharacterSprite
                key={p.id}
                character={char}
                animState={isMoving ? movingAnimState : 'idle'}
                direction={direction}
                playerColor={p.color}
                isCurrentTurn={currentPlayerId === p.id}
                sizeClass="w-10 h-12 sm:w-11 sm:h-14"
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
