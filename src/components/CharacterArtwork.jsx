import React, { useEffect, useRef, useState } from 'react';
import { Cpu, Disc, KeyRound, ShieldAlert, Sparkles, Zap } from 'lucide-react';

/**
 * Menampilkan potret atau animasi video Live Motion karakter dari `public/characters/`
 * dengan fallback vektor bergaya urban ZZZ untuk B-Rank W-Engine / Gadget atau karakter tanpa file gambar.
 */
export default function CharacterArtwork({
  character,
  className = '',
  imgClassName = 'object-cover object-[center_18%]',
  compact = false,
  animated = true,
}) {
  const [imgError, setImgError] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    setImgError(false);
    setVideoError(false);
  }, [character?.id, character?.image, character?.video]);

  const showVideo = animated && Boolean(character?.video) && !videoError;
  const showImage = Boolean(character?.image) && !imgError;
  const showVideoPoster = !animated && !showImage && Boolean(character?.video) && !videoError;

  useEffect(() => {
    const el = videoRef.current;
    if (!showVideo || !el) return;
    el.defaultMuted = true;
    el.muted = true;
    el.play().catch(() => {});
  }, [showVideo, character?.video]);

  if (showVideo) {
    return (
      <video
        ref={videoRef}
        key={character.video}
        src={character.video}
        poster={character.image || undefined}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        onCanPlay={(e) => {
          e.currentTarget.muted = true;
          e.currentTarget.play().catch(() => {});
        }}
        onError={() => setVideoError(true)}
        className={`w-full h-full select-none pointer-events-none ${imgClassName} ${className}`}
      />
    );
  }

  if (showVideoPoster) {
    return (
      <video
        key={`${character.video}-poster`}
        src={character.video}
        muted
        playsInline
        preload="auto"
        onLoadedData={(e) => {
          try {
            e.currentTarget.currentTime = 0.1;
            e.currentTarget.pause();
          } catch {
            // Ignore seek errors on initial load
          }
        }}
        onError={() => setVideoError(true)}
        className={`w-full h-full select-none pointer-events-none ${imgClassName} ${className}`}
      />
    );
  }

  if (showImage) {
    return (
      <img
        src={character.image}
        alt={character.name}
        onError={() => setImgError(true)}
        className={`w-full h-full select-none pointer-events-none ${imgClassName} ${className}`}
        draggable={false}
      />
    );
  }

  // Fallback untuk W-Engine / Vault Gadget (B-Rank)
  if (character?.type === 'GADGET') {
    const IconComp =
      character.id === 'neon-lockpick'
        ? KeyRound
        : character.id === 'thermal-drill'
          ? Zap
          : character.id === 'static-jammer'
            ? ShieldAlert
            : Disc;

    return (
      <div
        className={`relative w-full h-full flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#131926] via-[#0c111b] to-[#080a10] ${className}`}
      >
        <div className="absolute inset-0 halftone-bg opacity-40" />
        {/* Rotating W-Engine Ring */}
        <div
          className={`relative flex items-center justify-center rounded-full border-2 border-dashed ${
            compact ? 'w-16 h-16' : 'w-36 h-36 sm:w-44 sm:h-44'
          }`}
          style={{
            borderColor: character.secondaryColor || '#00d4ff',
            boxShadow: `0 0 32px ${character.accentColor}44, inset 0 0 24px ${character.accentColor}33`,
          }}
        >
          <div
            className={`rounded-full flex items-center justify-center bg-[#0d1422] border border-cyan-400/60 ${
              compact ? 'w-11 h-11' : 'w-24 h-24 sm:w-28 sm:h-28'
            }`}
          >
            <IconComp
              className={compact ? 'w-6 h-6' : 'w-12 h-12 sm:w-14 sm:h-14'}
              style={{ color: character.secondaryColor || '#00d4ff' }}
            />
          </div>
        </div>
        {!compact && (
          <div className="mt-4 px-3 py-1 bg-black/70 border border-cyan-400/40 text-[10px] font-tech tracking-[0.22em] text-cyan-300 uppercase">
            {character.codename}
          </div>
        )}
      </div>
    );
  }

  // Fallback untuk Agent tanpa file gambar (contoh: Zephyr, Nyx, Blitz)
  const initials = (character?.name || 'AG').slice(0, 2);
  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-center overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 30%, ${character?.accentColor || '#d8fa00'}35 0%, #101219 70%)`,
      }}
    >
      <div className="absolute inset-0 halftone-bg opacity-50" />
      <div
        className="absolute -bottom-8 -right-8 font-display italic text-[140px] leading-none opacity-10 select-none"
        style={{ color: character?.accentColor || '#d8fa00' }}
      >
        {initials}
      </div>

      {/* Stylized Cyber Agent Emblem */}
      <div className="relative z-10 flex flex-col items-center">
        <div
          className={`relative flex items-center justify-center rounded-2xl border-2 -skew-x-6 bg-[#12151f]/90 shadow-2xl ${
            compact ? 'w-14 h-14' : 'w-32 h-36 sm:w-40 sm:h-44'
          }`}
          style={{
            borderColor: character?.accentColor || '#d8fa00',
            boxShadow: `0 0 30px ${character?.accentColor || '#d8fa00'}44`,
          }}
        >
          <div className="skew-x-6 flex flex-col items-center gap-1.5">
            {character?.rank === 'S' ? (
              <Sparkles
                className={compact ? 'w-6 h-6' : 'w-12 h-12'}
                style={{ color: character?.accentColor || '#d8fa00' }}
              />
            ) : (
              <Cpu
                className={compact ? 'w-6 h-6' : 'w-12 h-12'}
                style={{ color: character?.accentColor || '#00d4ff' }}
              />
            )}
            <span
              className={`font-display italic tracking-wider ${compact ? 'text-sm' : 'text-3xl'}`}
              style={{ color: character?.accentColor || '#fff' }}
            >
              {initials}
            </span>
          </div>
        </div>
        {!compact && (
          <span className="mt-3 text-[11px] font-tech uppercase tracking-[0.25em] text-white/75 bg-black/70 px-3 py-1 border border-white/15">
            {character?.faction}
          </span>
        )}
      </div>
    </div>
  );
}
