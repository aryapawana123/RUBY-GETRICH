import React, { useEffect, useState } from 'react';
import { loadCharacterSpriteAssets } from '../../data/characterSprites';
import CharacterArtwork from '../CharacterArtwork';

const EMOTION_BADGES = {
  normal: null,
  happy: { emoji: '😄', bg: '#22c55e', label: 'SENANG' },
  surprised: { emoji: '😱', bg: '#f59e0b', label: 'KAGET!' },
  thinking: { emoji: '🤔', bg: '#38bdf8', label: 'PIKIR' },
  shy: { emoji: '😳', bg: '#f472b6', label: 'MALU' },
  sad: { emoji: '😢', bg: '#64748b', label: 'SEDIH' },
  angry: { emoji: '😠', bg: '#ef4444', label: 'MARAH!' },
  wink: { emoji: '😉', bg: '#d8fa00', label: 'WINK!' },
};

function useSpriteAssets(char) {
  const spriteKey = char?.spriteId || null;
  const [assets, setAssets] = useState(null);

  useEffect(() => {
    let active = true;
    if (!spriteKey) {
      setAssets(null);
      return;
    }
    loadCharacterSpriteAssets(spriteKey).then((res) => {
      if (active) setAssets(res);
    });
    return () => {
      active = false;
    };
  }, [spriteKey]);

  return assets;
}

/**
 * Pion Karakter Beranimasi di atas Papan Monopoly:
 * - Mendukung Sprite Sheet 8-Frame (Idle, Walk, Run) + 4 Arah Isometrik
 * - Fallback Chibi Standee beranimasi halus untuk karakter lain
 */
export function BoardCharacterSprite({
  character,
  animState = 'idle', // 'idle' | 'walk' | 'run'
  direction = 'front', // 'front' | 'right' | 'back' | 'left'
  playerColor = '#d8fa00',
  isCurrentTurn = false,
  isJumping = false,
  sizeClass = 'w-11 h-14 sm:w-12 sm:h-16',
}) {
  const assets = useSpriteAssets(character);
  const [frameIdx, setFrameIdx] = useState(0);

  const frames = assets?.animations?.[animState] || assets?.animations?.idle || null;
  const intervalMs = animState === 'run' ? 58 : animState === 'walk' ? 82 : 120;

  useEffect(() => {
    if (!frames || frames.length === 0) return;
    const timer = setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % frames.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [frames, intervalMs]);

  // Saat idle dan tidak menghadap depan, gunakan tampak isometrik 4 arah bila tersedia
  const useDirectionalPose =
    animState === 'idle' && direction !== 'front' && Boolean(assets?.directions?.[direction]);

  const spriteSrc = useDirectionalPose
    ? assets.directions[direction]
    : frames
      ? frames[frameIdx % frames.length]
      : null;

  const flipLeft = direction === 'left' && !useDirectionalPose;
  const jumpOffset = isJumping
    ? animState === 'run'
      ? '-translate-y-6 scale-110'
      : '-translate-y-4 scale-105'
    : animState === 'run'
      ? '-translate-y-1.5 scale-105'
      : animState === 'walk'
        ? '-translate-y-1'
        : '';

  return (
    <div
      className={`relative flex flex-col items-center justify-end select-none pointer-events-none ${sizeClass}`}
    >
      {/* Dynamic Oval Ground Shadow & Glowing Pedestal Ring */}
      <div
        className={`absolute bottom-0 h-3 rounded-full blur-[1px] transition-all duration-150 ${
          isJumping ? 'w-6 opacity-50 scale-75' : isCurrentTurn ? 'w-10 animate-pulse scale-110' : 'w-9 opacity-80'
        }`}
        style={{
          backgroundColor: playerColor,
          boxShadow: isCurrentTurn ? `0 0 16px ${playerColor}` : `0 0 6px ${playerColor}`,
        }}
      />

      {/* Upright Hop Arc Body Wrapper */}
      <div
        className={`relative z-10 w-full h-full flex items-end justify-center transition-transform duration-150 ease-out ${jumpOffset}`}
      >
        {spriteSrc ? (
          <img
            src={spriteSrc}
            alt={character?.name}
            className="w-full h-full object-contain drop-shadow-[0_4px_7px_rgba(0,0,0,0.92)]"
            style={{
              imageRendering: 'pixelated',
              transform: flipLeft ? 'scaleX(-1)' : undefined,
            }}
            draggable={false}
          />
        ) : (
          /* Fallback Chibi Standee Beranimasi */
          <div
            className="w-9 h-11 sm:w-10 sm:h-12 rounded-lg overflow-hidden border-2 bg-[#12141c] shadow-lg"
            style={{
              borderColor: playerColor,
              transform: direction === 'left' ? 'scaleX(-1)' : undefined,
            }}
          >
            <CharacterArtwork
              character={character}
              animated={false}
              imgClassName="object-cover object-[center_18%]"
            />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Avatar Ekspresi Wajah Dinamis di HUD Pemain (8 Ekspresi dari Sprite Sheet atau Fallback Badge)
 */
export function ExpressionAvatar({
  character,
  emotion = 'normal',
  playerColor = '#d8fa00',
  className = 'w-14 h-14',
}) {
  const assets = useSpriteAssets(character);
  const exprSrc = assets?.expressions?.[emotion] || assets?.expressions?.normal || null;
  const badge = EMOTION_BADGES[emotion] || null;

  return (
    <div className={`relative shrink-0 ${className}`}>
      <div
        className="w-full h-full rounded-xl overflow-hidden border-2 bg-[#0d0e12]"
        style={{ borderColor: playerColor }}
      >
        {exprSrc ? (
          <img
            src={exprSrc}
            alt={`${character?.name} ${emotion}`}
            className="w-full h-full object-cover"
            style={{ imageRendering: 'pixelated' }}
            draggable={false}
          />
        ) : (
          <CharacterArtwork
            character={character}
            animated={false}
            imgClassName="object-cover object-[center_15%]"
          />
        )}
      </div>

      {badge && (
        <span
          className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-lg border border-black animate-bounce"
          style={{ backgroundColor: badge.bg }}
          title={badge.label}
        >
          {badge.emoji}
        </span>
      )}
    </div>
  );
}
