import React, { useEffect, useState } from 'react';
import { ChevronRight, FastForward, Film, Shield, Sparkles } from 'lucide-react';
import { RANK_META } from '../data/characters';
import { playRevealImpact, playUiClick } from '../utils/soundEffects';
import CharacterArtwork from './CharacterArtwork';

/**
 * Halaman Reveal Karakter bergaya komik urban ZZZ:
 * - Background diagonal slash + halftone dots + marquee nama faksi
 * - Offset solid-color silhouette shadow di belakang potret karakter
 * - Rank emblem raksasa ("S" / "A" / "B") + Element/Role + kutipan karakter
 */
export default function RevealSequence({ results, onComplete, onSkip }) {
  const [index, setIndex] = useState(0);
  const current = results[index];

  useEffect(() => {
    if (!current) return;
    playRevealImpact(current.rank);
  }, [index, current]);

  const goNext = () => {
    playUiClick(740);
    if (index + 1 < results.length) {
      setIndex(index + 1);
    } else {
      onComplete();
    }
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, results.length]);

  if (!current) return null;

  const { item, rank, isNew, mindscapeLevel } = current;
  const rankMeta = RANK_META[rank];
  const marqueeText = `${item.faction} // ${item.name} // ${item.codename} // `;
  const isSRank = rank === 'S';

  return (
    <div
      key={current.uid}
      onClick={goNext}
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#0a0b0f] cursor-pointer select-none"
    >
      {/* Initial S-Rank Golden Impact Flash */}
      {isSRank && (
        <div className="fixed inset-0 z-40 bg-gradient-to-br from-white via-[#ffb800] to-[#ff2a55] pointer-events-none animate-impact-flash" />
      )}

      {/* S-Rank Floating Sparks */}
      {isSRank && (
        <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
          {[
            { left: '15%', top: '70%', delay: '0ms', size: 10 },
            { left: '32%', top: '30%', delay: '220ms', size: 12 },
            { left: '58%', top: '78%', delay: '120ms', size: 14 },
            { left: '72%', top: '24%', delay: '340ms', size: 12 },
            { left: '84%', top: '65%', delay: '90ms', size: 10 },
          ].map((sp, i) => (
            <div
              key={i}
              className="absolute bg-[#d8fa00] animate-spark-rise shadow-[0_0_12px_#ffb800]"
              style={{
                left: sp.left,
                top: sp.top,
                width: `${sp.size}px`,
                height: `${sp.size}px`,
                animationDelay: sp.delay,
              }}
            />
          ))}
        </div>
      )}
      {/* Dynamic Diagonal Accent Slash */}
      <div
        className="absolute -inset-y-24 -right-24 w-[62%] -skew-x-12 opacity-25 pointer-events-none"
        style={{
          background:
            rank === 'S'
              ? 'linear-gradient(135deg, #ffb800 0%, #ff2a55 55%, #d8fa00 100%)'
              : `linear-gradient(135deg, ${item.accentColor} 0%, transparent 90%)`,
        }}
      />
      <div className="absolute inset-0 halftone-bg opacity-45 pointer-events-none" />
      <div className="absolute inset-0 crt-scanlines opacity-30 pointer-events-none" />

      {/* Fantasy Floating Petals for Fantasy Theme Characters */}
      {item.theme === 'fantasy' && (
        <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
          {[
            { left: '10%', delay: '0s', color: '#f9a8d4', size: 12 },
            { left: '24%', delay: '1.1s', color: '#bfdbfe', size: 9 },
            { left: '42%', delay: '0.5s', color: '#fbcfe8', size: 11 },
            { left: '60%', delay: '1.9s', color: '#fde68a', size: 10 },
            { left: '76%', delay: '0.8s', color: '#f9a8d4', size: 12 },
            { left: '90%', delay: '2.5s', color: '#bfdbfe', size: 10 },
          ].map((p, i) => (
            <span
              key={i}
              className="absolute top-4 rounded-full animate-petal-float opacity-75"
              style={{
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size * 0.65}px`,
                backgroundColor: p.color,
                animationDelay: p.delay,
                boxShadow: `0 0 12px ${p.color}`,
              }}
            />
          ))}
        </div>
      )}

      {/* Ember & Violet Sparks for Rize / Black Shark */}
      {item.theme === 'ember' && (
        <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
          {[
            { left: '14%', top: '76%', delay: '0ms', color: '#fb923c', size: 10 },
            { left: '28%', top: '84%', delay: '240ms', color: '#ff2a55', size: 12 },
            { left: '48%', top: '72%', delay: '120ms', color: '#a855f7', size: 11 },
            { left: '66%', top: '86%', delay: '320ms', color: '#fb923c', size: 10 },
            { left: '82%', top: '74%', delay: '180ms', color: '#ff2a55', size: 12 },
          ].map((sp, i) => (
            <span
              key={i}
              className="absolute animate-spark-rise opacity-80"
              style={{
                left: sp.left,
                top: sp.top,
                width: `${sp.size}px`,
                height: `${sp.size}px`,
                backgroundColor: sp.color,
                animationDelay: sp.delay,
                boxShadow: `0 0 14px ${sp.color}`,
              }}
            />
          ))}
        </div>
      )}

      {/* Giant Scrolling Background Marquee */}
      <div className="absolute top-1/2 -translate-y-1/2 inset-x-0 overflow-hidden pointer-events-none opacity-[0.07]">
        <div className="flex whitespace-nowrap animate-marquee font-display italic text-[110px] sm:text-[160px] tracking-tighter text-white">
          <span>{marqueeText.repeat(4)}</span>
          <span>{marqueeText.repeat(4)}</span>
        </div>
      </div>

      {/* Top Navigation & Skip */}
      <div
        className="relative z-20 flex items-center justify-between px-5 py-4 sm:px-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 bg-black/80 border border-white/15 font-tech text-xs tracking-[0.2em] text-white/80 -skew-x-6">
            <span className="inline-block skew-x-6">
              SIGNAL {index + 1} / {results.length}
            </span>
          </span>
          {isSRank && (
            <span className="px-3 py-1 s-rank-holo text-white font-display italic text-xs tracking-wider -skew-x-6 shadow-[0_0_20px_rgba(255,184,0,0.75)]">
              <span className="inline-block skew-x-6">★ S-RANK JACKPOT</span>
            </span>
          )}
          {item.video && (
            <span className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-black/80 border border-[#d8fa00]/60 text-[#d8fa00] font-tech font-bold text-xs tracking-wider -skew-x-6">
              <Film className="w-3.5 h-3.5 skew-x-6" />
              <span className="skew-x-6">LIVE ANIMATION</span>
            </span>
          )}
          {isNew ? (
            <span className="px-3 py-1 bg-[#d8fa00] text-black font-display italic text-xs tracking-wider -skew-x-6 shadow-[0_0_16px_rgba(216,250,0,0.6)]">
              <span className="inline-block skew-x-6">NEW ACQUISITION!</span>
            </span>
          ) : (
            <span className="px-3 py-1 bg-white/10 border border-white/20 text-white/90 font-tech text-xs tracking-wider -skew-x-6">
              <span className="inline-block skew-x-6">
                {item.type === 'AGENT' ? `MINDSCAPE M${mindscapeLevel}` : 'DUPLICATE CORE'}
              </span>
            </span>
          )}
        </div>

        <button
          onClick={onSkip}
          className="flex items-center gap-2 px-4 py-2 bg-black/80 hover:bg-[#d8fa00] text-white hover:text-black border border-white/25 hover:border-[#d8fa00] -skew-x-6 transition-all cursor-pointer"
        >
          <span className="skew-x-6 font-tech font-bold text-xs tracking-widest">
            {results.length > 1 ? 'SKIP TO SUMMARY' : 'SKIP'}
          </span>
          <FastForward className="w-4 h-4 skew-x-6" />
        </button>
      </div>

      {/* Main Split Stage: Left Info + Right Character Splash */}
      <div className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-5 sm:px-10 flex flex-col-reverse md:flex-row items-center justify-center gap-6 md:gap-10">
        {/* Left Character Info Block */}
        <div className="w-full md:w-[48%] flex flex-col items-start">
          {/* Slam Rank Emblem */}
          <div className="flex items-center gap-4 mb-3">
            <div
              className={`animate-slam-badge px-5 py-1.5 font-display italic text-4xl sm:text-5xl text-black shadow-2xl ${
                rank === 'S' ? 's-rank-holo text-white' : ''
              }`}
              style={{
                backgroundColor: rank !== 'S' ? rankMeta.color : undefined,
                boxShadow: `0 0 32px ${rankMeta.glow}`,
              }}
            >
              {rank}
            </div>
            <div className="flex flex-col">
              <span className="font-tech text-xs tracking-[0.25em] text-[#d8fa00] uppercase">
                {item.faction}
              </span>
              <span className="font-tech text-xs tracking-[0.18em] text-white/60 uppercase">
                {item.type === 'AGENT' ? 'COMBAT AGENT' : 'VAULT W-ENGINE'}
              </span>
            </div>
          </div>

          {/* Giant Name & Codename */}
          <h1 className="font-display italic text-5xl sm:text-7xl tracking-tight text-white uppercase leading-[0.92] drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)]">
            {item.name}
          </h1>
          <p
            className="mt-2 font-tech font-bold text-sm sm:text-base tracking-[0.25em] uppercase"
            style={{ color: item.accentColor }}
          >
            // {item.codename}
          </p>

          {/* Element & Role Chips */}
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="flex items-center gap-1.5 px-3 py-1 bg-white/10 border border-white/20 font-tech text-xs tracking-wider uppercase -skew-x-6">
              <Sparkles className="w-3.5 h-3.5 skew-x-6 text-[#d8fa00]" />
              <span className="skew-x-6">{item.element}</span>
            </span>
            <span className="flex items-center gap-1.5 px-3 py-1 bg-white/10 border border-white/20 font-tech text-xs tracking-wider uppercase -skew-x-6">
              <Shield className="w-3.5 h-3.5 skew-x-6 text-cyan-400" />
              <span className="skew-x-6">{item.role}</span>
            </span>
          </div>

          {/* Quote Box */}
          <div className="mt-5 w-full p-4 bg-black/75 border-l-4 border-[#d8fa00] backdrop-blur-sm">
            <p className="text-sm sm:text-base text-white/90 italic leading-relaxed">
              &ldquo;{item.quote}&rdquo;
            </p>
          </div>
        </div>

        {/* Right Character Portrait (Upright 3:4 Frame agar Animasi & Potret Utuh) */}
        <div className="relative w-60 sm:w-72 md:w-[340px] lg:w-[370px] aspect-[3/4] shrink-0 flex items-center justify-center animate-char-enter">
          {/* Colored Offset Silhouette Shadow */}
          <div
            className="absolute inset-0 -translate-x-3.5 translate-y-3.5 rounded-2xl opacity-85"
            style={{
              backgroundColor: rank === 'S' ? '#ffb800' : item.accentColor,
              boxShadow: `0 0 45px ${rankMeta.glow}`,
            }}
          />
          {/* Upright 3:4 Portrait Frame */}
          <div
            className={`relative w-full h-full rounded-2xl overflow-hidden border-2 bg-[#12141c] shadow-2xl ${
              rank === 'S' ? 'border-[#d8fa00] animate-chromatic-pulse' : 'border-white/30'
            }`}
          >
            <CharacterArtwork
              character={item}
              animated={true}
              imgClassName="object-cover object-[center_18%]"
            />
            {isSRank && (
              <div className="absolute inset-y-0 w-16 bg-white/35 blur-[3px] animate-sheen-sweep pointer-events-none" />
            )}
            <div className="absolute inset-0 crt-scanlines opacity-20 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Bottom Tap-to-Continue Prompt */}
      <div className="relative z-20 flex items-center justify-center pb-6 pt-2">
        <div className="flex items-center gap-2 px-5 py-2 bg-black/75 border border-white/15 rounded-full text-xs font-tech tracking-[0.25em] text-white/80 uppercase animate-pulse">
          <span>
            {index + 1 < results.length ? 'TAP OR PRESS SPACE FOR NEXT' : 'TAP TO CONTINUE'}
          </span>
          <ChevronRight className="w-4 h-4 text-[#d8fa00]" />
        </div>
      </div>
    </div>
  );
}
