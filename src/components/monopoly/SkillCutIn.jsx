import React, { useEffect } from 'react';
import { Sparkles, Zap } from 'lucide-react';
import { playSkillCutIn } from '../../utils/soundEffects';
import CharacterArtwork from '../CharacterArtwork';

/**
 * Cut-In Animasi Sinematik saat karakter mengaktifkan Skill atau membangun Landmark!
 * Memutar video .mp4 Live Motion bila karakter memilikinya.
 */
export default function SkillCutIn({ cutIn, onClose }) {
  useEffect(() => {
    if (!cutIn) return;
    playSkillCutIn();
    const timer = setTimeout(() => {
      onClose();
    }, 2200);
    return () => clearTimeout(timer);
  }, [cutIn, onClose]);

  if (!cutIn) return null;

  const { character, title, subtitle, accentColor } = cutIn;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-black/85 backdrop-blur-md cursor-pointer select-none"
    >
      {/* Impact Flash */}
      <div
        className="fixed inset-0 pointer-events-none animate-impact-flash"
        style={{
          background: `linear-gradient(135deg, #ffffff 0%, ${accentColor || '#d8fa00'} 60%, #0d0e12 100%)`,
        }}
      />

      {/* Diagonal Slash Backdrop */}
      <div
        className="absolute -inset-x-10 h-72 sm:h-96 -skew-y-3 opacity-35 pointer-events-none"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${accentColor || '#d8fa00'} 50%, transparent 100%)`,
        }}
      />

      {/* Center Cut-In Stage */}
      <div className="relative z-10 max-w-4xl w-full px-6 flex flex-col sm:flex-row items-center justify-center gap-6 animate-char-enter">
        {/* Animated Character Video / Portrait 3:4 */}
        <div
          className="relative w-52 sm:w-64 aspect-[3/4] rounded-2xl overflow-hidden border-2 bg-[#0d0e12] shadow-2xl shrink-0"
          style={{
            borderColor: accentColor || '#d8fa00',
            boxShadow: `0 0 48px ${accentColor || '#d8fa00'}88`,
          }}
        >
          <CharacterArtwork
            character={character}
            animated={true}
            imgClassName="object-cover object-[center_18%]"
          />
          <div className="absolute inset-y-0 w-14 bg-white/35 blur-[3px] animate-sheen-sweep pointer-events-none" />
        </div>

        {/* Giant Skill Text */}
        <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
          <div className="flex items-center gap-2 px-3 py-1 bg-[#d8fa00] text-black font-display italic text-xs tracking-widest -skew-x-6 shadow-lg">
            <Zap className="w-3.5 h-3.5 skew-x-6 fill-black" />
            <span className="skew-x-6">{character.name} // SKILL CUT-IN</span>
          </div>

          <h2 className="mt-3 font-display italic text-3xl sm:text-5xl text-white uppercase leading-none drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]">
            {title}
          </h2>

          <p className="mt-2 flex items-center gap-1.5 font-tech text-sm sm:text-base text-[#d8fa00] tracking-wider">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{subtitle}</span>
          </p>

          <span className="mt-4 font-tech text-[10px] tracking-[0.25em] text-white/50 uppercase">
            KLIK UNTUK LANJUT
          </span>
        </div>
      </div>
    </div>
  );
}
