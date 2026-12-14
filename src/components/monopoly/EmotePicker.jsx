import React, { useState } from 'react';
import { CHARACTER_MAP } from '../../data/characters';
import { ExpressionAvatar } from './BoardCharacterSprite';

export const EMOTE_LIST = [
  { key: 'happy', label: 'SENANG' },
  { key: 'wink', label: 'WINK' },
  { key: 'surprised', label: 'KAGET' },
  { key: 'thinking', label: 'PIKIR' },
  { key: 'shy', label: 'MALU' },
  { key: 'angry', label: 'KESAL' },
  { key: 'sad', label: 'SEDIH' },
  { key: 'normal', label: 'COOL' },
];

export default function EmotePicker({ charId, accentColor = '#d8fa00', onSendEmote, compact = false }) {
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const character = CHARACTER_MAP[charId];

  const handleClick = (item) => {
    const now = Date.now();
    if (now < cooldownUntil) return;
    setCooldownUntil(now + 900);
    onSendEmote?.(item.key, item.label);
  };

  return (
    <div
      className={`grid ${compact ? 'grid-cols-4 gap-1.5' : 'grid-cols-4 sm:grid-cols-8 gap-2'} bg-[#0f111a]/95 border border-white/15 rounded-xl p-2 shadow-2xl backdrop-blur-md`}
    >
      {EMOTE_LIST.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => handleClick(item)}
          className="group flex flex-col items-center gap-1 p-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 hover:border-[#d8fa00]/70 transition-all cursor-pointer active:scale-95"
          title={`Kirim ekspresi ${item.label}`}
        >
          <ExpressionAvatar
            character={character}
            emotion={item.key}
            playerColor={accentColor}
            className={compact ? 'w-8 h-8' : 'w-10 h-10'}
          />
          <span className="font-tech text-[9px] font-bold tracking-wider text-white/80 group-hover:text-[#d8fa00]">
            {item.label}
          </span>
        </button>
      ))}
    </div>
  );
}
