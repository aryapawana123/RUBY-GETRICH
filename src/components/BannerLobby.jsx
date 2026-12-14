import React, { useEffect, useState } from 'react';
import {
  CassetteTape,
  Coins,
  Film,
  FlaskConical,
  Gamepad2,
  History,
  Info,
  Music,
  Plus,
  Radio,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHARACTER_MAP, RANK_META } from '../data/characters';
import { playPullConfirm, playUiClick } from '../utils/soundEffects';
import CharacterArtwork from './CharacterArtwork';

/**
 * Lobby Utama Signal Search bergaya Zenless Zone Zero untuk "Ruby Gets Rich".
 */
export default function BannerLobby({
  banners,
  activeBanner,
  onSelectBanner,
  preferredFeaturedS,
  onSelectPreferredFeatured,
  tapes,
  rubyChips,
  pityState,
  forceSRank,
  onToggleForceSRank,
  muted,
  bgmPlaying,
  bgmVolume,
  onChangeBgmVolume,
  onStartBgm,
  onToggleMute,
  onPull,
  onAddFreeChips,
  onOpenCollection,
  onOpenHistory,
  onOpenDetails,
  onPlayMonopoly,
}) {
  const featuredSList = Array.isArray(activeBanner.featuredS)
    ? activeBanner.featuredS
    : activeBanner.featuredS
      ? [activeBanner.featuredS]
      : [];
  const featuredChars = featuredSList.map((id) => CHARACTER_MAP[id]).filter(Boolean);
  const [showcaseCharId, setShowcaseCharId] = useState(
    () => featuredSList[0] || activeBanner.standardS[0]
  );

  useEffect(() => {
    setShowcaseCharId(featuredSList[0] || activeBanner.standardS[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBanner.id]);

  const heroChar =
    CHARACTER_MAP[showcaseCharId] ||
    featuredChars[0] ||
    CHARACTER_MAP[activeBanner.standardS[0]];

  const featuredLabel =
    featuredChars.length > 0 ? featuredChars.map((c) => c.name).join(' / ') : '';
  const isFantasy = activeBanner.theme === 'fantasy';
  const isEmber = activeBanner.theme === 'ember';

  const rateUpAChars = activeBanner.rateUpA.map((id) => CHARACTER_MAP[id]).filter(Boolean);
  const pullsRemaining = Math.max(1, 90 - (pityState?.sPity || 0));
  const aRemaining = Math.max(1, 10 - (pityState?.aPity || 0));

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-hidden bg-[#0d0e12]">
      {/* Background Halftone, Grid & Theme Glow */}
      <div className="fixed inset-0 halftone-bg opacity-35 pointer-events-none" />
      <div
        className="fixed inset-0 pointer-events-none transition-all duration-500"
        style={{
          background: isFantasy
            ? 'radial-gradient(circle at 70% 38%, rgba(244,114,182,0.24) 0%, rgba(147,197,253,0.14) 34%, rgba(13,14,18,0.96) 70%)'
            : isEmber
              ? 'radial-gradient(circle at 70% 38%, rgba(255,42,85,0.24) 0%, rgba(168,85,247,0.16) 36%, rgba(13,14,18,0.96) 70%)'
              : `radial-gradient(circle at 68% 42%, ${activeBanner.themeColor}26 0%, rgba(13,14,18,0.96) 65%)`,
        }}
      />
      {/* Top & Bottom Hazard Strip Accent */}
      <div className="relative z-20 h-1.5 w-full hazard-stripes opacity-90" />

      {/* Top Navigation & Currencies Bar */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-8 py-3.5 bg-black/55 backdrop-blur-md border-b border-white/10">
        {/* Brand Title */}
        <div className="flex items-center gap-3">
          <div className="px-2.5 py-1 bg-[#d8fa00] text-black font-display italic text-sm tracking-wider -skew-x-12 shadow-[0_0_16px_rgba(216,250,0,0.45)]">
            <span className="inline-block skew-x-12">ZZZ // SIGNAL</span>
          </div>
          <div>
            <h1 className="font-display italic text-lg sm:text-xl tracking-wide text-white leading-none">
              RUBY GETS RICH
            </h1>
            <span className="font-tech text-[10px] tracking-[0.25em] text-white/55 uppercase">
              URBAN HEIST GACHA SYSTEM
            </span>
          </div>
        </div>

        {/* Right Controls: PLAY MONOPOLY, Demo Force S, Currencies, Audio, Modals */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Primary PLAY // BOARD GAME Button */}
          {onPlayMonopoly && (
            <button
              type="button"
              onClick={() => {
                playUiClick(920);
                onPlayMonopoly();
              }}
              className="flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-[#d8fa00] to-[#00d4ff] hover:from-white hover:to-white text-black font-display italic text-xs sm:text-sm tracking-wider -skew-x-6 shadow-[0_0_22px_rgba(216,250,0,0.45)] transition-all active:scale-95 cursor-pointer"
              title="Masuk ke Mode Gameplay Monopoly!"
            >
              <Gamepad2 className="w-4 h-4 skew-x-6" />
              <span className="skew-x-6">PLAY // MONOPOLY</span>
            </button>
          )}

          {/* Demo Mode: Force S-Rank Toggle */}
          <button
            type="button"
            onClick={() => {
              playUiClick(840);
              onToggleForceSRank();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-tech font-bold tracking-wider transition-all cursor-pointer ${
              forceSRank
                ? 'bg-[#ffb800] text-black border-[#d8fa00] shadow-[0_0_18px_rgba(255,184,0,0.65)]'
                : 'bg-white/5 text-white/75 border-white/20 hover:border-[#ffb800]/60'
            }`}
            title="Mode Demo: Paksa hasil pull berikutnya menjamin S-Rank agar bisa melihat animasi CRT Glitch!"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>DEMO S-RANK: {forceSRank ? 'ON' : 'OFF'}</span>
          </button>

          {/* Master Tapes Counter */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#161822] border border-white/15 -skew-x-6">
            <CassetteTape className="w-4 h-4 skew-x-6 text-[#ff2a55]" />
            <span className="skew-x-6 font-display italic text-sm text-white">{tapes}</span>
            <span className="skew-x-6 hidden sm:inline font-tech text-[10px] text-white/55">
              TAPES
            </span>
          </div>

          {/* Ruby Chips + Free Top-Up */}
          <div className="flex items-center gap-1.5 pl-3 pr-1.5 py-1 bg-[#161822] border border-white/15 -skew-x-6">
            <Coins className="w-4 h-4 skew-x-6 text-[#d8fa00]" />
            <span className="skew-x-6 font-display italic text-sm text-white">
              {rubyChips.toLocaleString('id-ID')}
            </span>
            <button
              type="button"
              onClick={() => {
                playUiClick(900);
                onAddFreeChips();
              }}
              className="ml-1 p-1 bg-[#d8fa00] hover:bg-white text-black transition-colors cursor-pointer"
              title="Tambah +10 Master Tape & +1.600 Ruby Chips Gratis"
            >
              <Plus className="w-3.5 h-3.5 skew-x-6" />
            </button>
          </div>

          {/* Collection / History / Mute */}
          <button
            type="button"
            onClick={() => {
              playUiClick(700);
              onOpenCollection();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-tech font-bold tracking-wider -skew-x-6 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 skew-x-6 text-[#d8fa00]" />
            <span className="skew-x-6">AGENTS</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playUiClick(700);
              onOpenHistory();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-tech font-bold tracking-wider -skew-x-6 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 skew-x-6 text-cyan-400" />
            <span className="skew-x-6 hidden md:inline">HISTORY</span>
          </button>

          {/* BGM + SFX Audio Control Pill */}
          <div className="flex items-center gap-2 px-2.5 py-1 bg-[#161822] border border-white/15 rounded">
            <button
              type="button"
              onClick={() => {
                if (muted) {
                  onToggleMute();
                } else if (!bgmPlaying && onStartBgm) {
                  onStartBgm();
                } else {
                  onToggleMute();
                }
              }}
              className="flex items-center gap-1.5 cursor-pointer"
              title={
                muted
                  ? 'Aktifkan Backsound & SFX'
                  : bgmPlaying
                    ? 'Bisukan Backsound & SFX'
                    : 'Klik untuk Memutar Backsound'
              }
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-red-400" />
              ) : bgmPlaying ? (
                <Music className="w-4 h-4 text-[#d8fa00] animate-pulse" />
              ) : (
                <Volume2 className="w-4 h-4 text-cyan-400" />
              )}
              <span
                className={`hidden sm:inline font-tech font-bold text-[10px] tracking-wider uppercase ${
                  muted ? 'text-red-300' : bgmPlaying ? 'text-[#d8fa00]' : 'text-cyan-300'
                }`}
              >
                {muted ? 'MUTED' : bgmPlaying ? 'BGM ON' : 'PLAY BGM'}
              </span>
            </button>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={muted ? 0 : bgmVolume}
              onChange={(e) => onChangeBgmVolume(parseFloat(e.target.value))}
              aria-label="Volume Backsound"
              title={`Volume BGM: ${Math.round((muted ? 0 : bgmVolume) * 100)}%`}
              className="w-14 sm:w-16 h-1 accent-[#d8fa00] cursor-pointer bg-white/15 rounded-lg"
            />
          </div>
        </div>
      </header>

      {/* Main Content Area: Channel Selector + Center Banner Stage */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-5 flex flex-col lg:flex-row gap-6 items-stretch">
        {/* Left Sidebar: Banner Channel Tabs */}
        <aside className="w-full lg:w-64 flex flex-col gap-3 shrink-0">
          <div className="grid grid-cols-2 lg:flex lg:flex-col gap-2.5">
            {banners.map((b) => {
              const isActive = b.id === activeBanner.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    playUiClick(680);
                    onSelectBanner(b.id);
                  }}
                  className={`relative text-left p-3 rounded-xl border-2 transition-all cursor-pointer overflow-hidden ${
                    isActive
                      ? 'bg-[#1a1d28] border-[#d8fa00] shadow-[0_0_24px_rgba(216,250,0,0.22)]'
                      : 'bg-[#12141c]/80 border-white/10 hover:border-white/30 opacity-75 hover:opacity-100'
                  }`}
                >
                  {isActive && (
                    <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#d8fa00]" />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-tech text-[9px] tracking-[0.18em] text-white/60 uppercase truncate">
                      {b.channelCode}
                    </span>
                    <Radio
                      className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#d8fa00] animate-pulse' : 'text-white/30'}`}
                    />
                  </div>
                  <div className="mt-1 font-display italic text-sm sm:text-base text-white uppercase leading-tight truncate">
                    {b.name}
                  </div>
                  <div
                    className="mt-1.5 inline-block px-2 py-0.5 font-tech font-bold text-[9px] tracking-wider uppercase text-black"
                    style={{ backgroundColor: b.themeColor }}
                  >
                    {b.badgeText}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Pity Status Card */}
          <div className="hidden lg:flex flex-col gap-2.5 mt-auto p-4 rounded-xl bg-[#12141c]/90 border border-white/10">
            <div className="flex items-center justify-between">
              <span className="font-tech text-[11px] tracking-[0.2em] text-white/55 uppercase">
                SIGNAL PITY
              </span>
              <button
                type="button"
                onClick={() => {
                  playUiClick(720);
                  onOpenDetails();
                }}
                className="flex items-center gap-1 text-[11px] font-tech text-[#d8fa00] hover:underline cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
                <span>DETAILS</span>
              </button>
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-white/75">S-Rank Dijamin</span>
                <span className="font-display italic text-xl text-[#ffb800]">
                  {pullsRemaining} <span className="text-xs font-tech text-white/60">PULL</span>
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full rounded-full bg-black/70 overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-[#ffb800] to-[#d8fa00] transition-all duration-300"
                  style={{ width: `${Math.min(100, ((pityState?.sPity || 0) / 90) * 100)}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-white/70 pt-1 border-t border-white/10">
              <span>A-Rank Pity</span>
              <span className="font-tech font-bold text-[#d8b4fe]">{aRemaining} pull lagi</span>
            </div>

            {featuredChars.length > 0 && (
              <div
                className={`mt-1 px-2.5 py-1.5 rounded text-[11px] font-tech font-bold tracking-wider text-center ${
                  pityState?.guaranteedFeaturedS
                    ? 'bg-[#d8fa00]/20 text-[#d8fa00] border border-[#d8fa00]/50'
                    : 'bg-white/5 text-white/70 border border-white/10'
                }`}
              >
                {pityState?.guaranteedFeaturedS
                  ? `★ NEXT S-RANK: 100% ${featuredLabel}!`
                  : 'NEXT S-RANK: 50/50 RATE-UP'}
              </div>
            )}
          </div>
        </aside>

        {/* Center Hero Banner Display */}
        <section
          className={`relative flex-1 rounded-2xl overflow-hidden border-2 bg-[#12141c] shadow-[0_25px_70px_rgba(0,0,0,0.8)] flex flex-col justify-between min-h-[490px] ${
            isFantasy
              ? 'border-[#f472b6]/55 fantasy-border-glow'
              : isEmber
                ? 'border-[#ff2a55]/60 shadow-[0_0_38px_rgba(255,42,85,0.28)]'
                : 'border-white/15'
          }`}
        >
          {/* Diagonal Comic Slash Background */}
          <div
            className="absolute -inset-y-16 -right-12 w-[62%] -skew-x-12 opacity-25 pointer-events-none"
            style={{
              background: isFantasy
                ? 'linear-gradient(135deg, #f472b6 0%, #93c5fd 52%, transparent 100%)'
                : isEmber
                  ? 'linear-gradient(135deg, #ff2a55 0%, #a855f7 52%, transparent 100%)'
                  : `linear-gradient(135deg, ${activeBanner.themeColor} 0%, #ffb800 50%, transparent 100%)`,
            }}
          />
          {isFantasy && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {[
                { left: '12%', delay: '0s', color: '#f9a8d4', size: 10 },
                { left: '28%', delay: '1.2s', color: '#bfdbfe', size: 8 },
                { left: '46%', delay: '2.4s', color: '#fbcfe8', size: 11 },
                { left: '64%', delay: '0.8s', color: '#fde68a', size: 9 },
                { left: '82%', delay: '1.8s', color: '#f9a8d4', size: 10 },
                { left: '91%', delay: '3.1s', color: '#bfdbfe', size: 8 },
              ].map((p, i) => (
                <span
                  key={i}
                  className="absolute top-6 rounded-full animate-petal-float opacity-70"
                  style={{
                    left: p.left,
                    width: `${p.size}px`,
                    height: `${p.size * 0.65}px`,
                    backgroundColor: p.color,
                    animationDelay: p.delay,
                    boxShadow: `0 0 10px ${p.color}`,
                  }}
                />
              ))}
            </div>
          )}
          {isEmber && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {[
                { left: '15%', top: '76%', delay: '0s', color: '#fb923c', size: 8 },
                { left: '34%', top: '82%', delay: '0.6s', color: '#ff2a55', size: 10 },
                { left: '54%', top: '72%', delay: '1.1s', color: '#a855f7', size: 9 },
                { left: '72%', top: '85%', delay: '0.3s', color: '#fb923c', size: 8 },
                { left: '88%', top: '74%', delay: '0.9s', color: '#ff2a55', size: 10 },
              ].map((sp, i) => (
                <span
                  key={i}
                  className="absolute animate-spark-rise opacity-75"
                  style={{
                    left: sp.left,
                    top: sp.top,
                    width: `${sp.size}px`,
                    height: `${sp.size}px`,
                    backgroundColor: sp.color,
                    animationDelay: sp.delay,
                    boxShadow: `0 0 12px ${sp.color}`,
                  }}
                />
              ))}
            </div>
          )}
          <div className="absolute inset-0 crt-scanlines opacity-25 pointer-events-none" />

          {/* Top Ticker Inside Banner */}
          <div className="relative z-10 flex items-center justify-between px-5 sm:px-7 py-3 bg-black/60 border-b border-white/10">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#d8fa00]" />
              <span className="font-tech font-bold text-xs tracking-[0.22em] text-[#d8fa00] uppercase">
                {activeBanner.subtitle}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                playUiClick(720);
                onOpenDetails();
              }}
              className="lg:hidden flex items-center gap-1 text-xs font-tech text-[#d8fa00] cursor-pointer"
            >
              <Info className="w-4 h-4" />
              <span>PITY: {pullsRemaining}</span>
            </button>
          </div>

          {/* Center Split: Hero Info & Splash Portrait */}
          <div className="relative z-10 flex-1 grid grid-cols-1 md:grid-cols-12 items-center gap-4 px-5 sm:px-8 py-4">
            <div className="md:col-span-6 flex flex-col items-start z-10">
              <div className="flex items-center gap-2.5 mb-2">
                <span className="px-2.5 py-0.5 s-rank-holo text-white font-display italic text-lg -skew-x-6">
                  <span className="inline-block skew-x-6">S</span>
                </span>
                <span className="font-tech text-xs tracking-[0.22em] text-white/80 uppercase">
                  {heroChar.faction}
                </span>
              </div>

              <h2 className="font-display italic text-4xl sm:text-6xl text-white uppercase leading-[0.94] drop-shadow-lg">
                {heroChar.name}
              </h2>
              <p
                className="mt-1.5 font-tech font-bold text-sm tracking-[0.25em] uppercase"
                style={{ color: activeBanner.themeColor }}
              >
                {heroChar.codename}
              </p>

              <p className="mt-3 text-xs sm:text-sm text-white/75 max-w-md leading-relaxed">
                {activeBanner.description}
              </p>

              {/* Dual S-Rank Preview & Target Selector */}
              {featuredChars.length > 1 && (
                <div className="mt-4 w-full max-w-md space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`font-tech text-[10px] tracking-[0.2em] uppercase ${
                        isFantasy ? 'text-[#f9a8d4]' : 'text-[#ff7597]'
                      }`}
                    >
                      {isFantasy
                        ? 'DUAL FANTASY S-RANK // PREVIEW'
                        : 'DUAL FEATURED S-RANK // PREVIEW'}
                    </span>
                    {onSelectPreferredFeatured && (
                      <div className="flex flex-wrap items-center gap-1">
                        {[
                          { id: null, label: '50/50 DUAL' },
                          ...featuredChars.map((fc) => ({ id: fc.id, label: `FOKUS ${fc.name}` })),
                        ].map((opt) => (
                          <button
                            key={opt.id || 'dual'}
                            type="button"
                            onClick={() => {
                              playUiClick(760);
                              onSelectPreferredFeatured(opt.id);
                              if (opt.id) setShowcaseCharId(opt.id);
                            }}
                            className={`px-2 py-0.5 rounded font-tech text-[9px] font-bold tracking-wider transition-all cursor-pointer ${
                              preferredFeaturedS === opt.id
                                ? 'bg-[#d8fa00] text-black'
                                : 'bg-white/10 text-white/70 hover:bg-white/20'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {featuredChars.map((fc) => {
                      const isPreview = heroChar.id === fc.id;
                      return (
                        <button
                          key={fc.id}
                          type="button"
                          onClick={() => {
                            playUiClick(780);
                            setShowcaseCharId(fc.id);
                          }}
                          className={`flex items-center gap-2.5 p-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                            isPreview
                              ? 'bg-white/15 border-[#d8fa00] shadow-[0_0_16px_rgba(216,250,0,0.3)]'
                              : 'bg-black/60 border-white/15 hover:border-white/40'
                          }`}
                        >
                          <div className="w-10 aspect-[3/4] rounded-lg overflow-hidden shrink-0 bg-[#0d0e12]">
                            <CharacterArtwork
                              character={fc}
                              animated={false}
                              imgClassName="object-cover object-[center_18%]"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <span className="font-display italic text-xs text-white truncate">
                                {fc.name}
                              </span>
                            </div>
                            <div className="font-tech text-[9px] text-white/60 uppercase truncate">
                              {fc.element} // {fc.role}
                            </div>
                            {fc.video && (
                              <div className="mt-0.5 inline-flex items-center gap-1 text-[8px] font-tech text-[#d8fa00]">
                                <Film className="w-2.5 h-2.5" />
                                <span>LIVE VIDEO</span>
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Featured A-Rank Mini Cards */}
              {rateUpAChars.length > 0 && (
                <div className="mt-4">
                  <div className="font-tech text-[10px] tracking-[0.22em] text-white/55 uppercase mb-2">
                    A-RANK RATE-UP AGENTS
                  </div>
                  <div className="flex items-center gap-2.5">
                    {rateUpAChars.map((ac) => (
                      <div
                        key={ac.id}
                        className="flex items-center gap-2 pr-3 pl-1 py-1 rounded-lg bg-black/70 border border-[#b845ff]/50"
                      >
                        <div className="w-9 aspect-[3/4] rounded overflow-hidden bg-[#151822]">
                          <CharacterArtwork
                            character={ac}
                            imgClassName="object-cover object-[center_18%]"
                          />
                        </div>
                        <div>
                          <div className="font-display italic text-xs text-white leading-none">
                            {ac.name}
                          </div>
                          <div className="font-tech text-[9px] text-[#d8b4fe] uppercase mt-0.5">
                            {ac.role}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Hero Portrait Frame (Upright 3:4 agar Video & Potret Utuh Tanpa Celah Sudut) */}
            <div className="md:col-span-6 flex items-center justify-center relative py-2">
              <div className="relative w-56 sm:w-64 md:w-[270px] lg:w-[295px] aspect-[3/4]">
                <div
                  className="absolute inset-0 -translate-x-3 translate-y-3 rounded-2xl opacity-80"
                  style={{
                    backgroundColor: heroChar.accentColor || activeBanner.themeColor,
                    boxShadow: `0 0 40px ${RANK_META.S.glow}`,
                  }}
                />
                <div className="relative w-full h-full rounded-2xl overflow-hidden border-2 border-[#d8fa00] bg-[#0e1017] shadow-2xl">
                  <CharacterArtwork
                    character={heroChar}
                    animated={true}
                    imgClassName="object-cover object-[center_18%]"
                  />
                  {heroChar.video && (
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/80 border border-[#d8fa00]/70">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#d8fa00] animate-ping" />
                      <span className="font-tech font-bold text-[9px] tracking-widest text-[#d8fa00]">
                        LIVE MOTION
                      </span>
                    </div>
                  )}
                  <div className="absolute bottom-3 left-3 right-3 px-3 py-1.5 bg-black/80 backdrop-blur-sm border-l-2 border-[#d8fa00]">
                    <p className="text-[11px] italic text-white/90 line-clamp-2">
                      &ldquo;{heroChar.quote}&rdquo;
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Search Action Bar */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-4 px-5 sm:px-8 py-4 bg-black/75 border-t border-white/10">
            <div className="font-tech text-xs text-white/65">
              BIAYA: <span className="text-white font-bold">1 TAPE</span> atau{' '}
              <span className="text-[#d8fa00] font-bold">160 RUBY CHIPS</span> / SEARCH
            </div>

            <div className="flex items-center gap-3 sm:gap-4 ml-auto">
              <button
                type="button"
                onClick={() => {
                  playPullConfirm(1);
                  onPull(1);
                }}
                className="group relative px-6 py-3 bg-[#1d202b] hover:bg-white text-white hover:text-black border-2 border-white/30 hover:border-white -skew-x-6 transition-all active:scale-95 cursor-pointer"
              >
                <div className="skew-x-6 flex flex-col items-center leading-none">
                  <span className="font-display italic text-sm sm:text-base tracking-wider">
                    1x SEARCH
                  </span>
                  <span className="mt-1 font-tech text-[10px] opacity-75">
                    {tapes >= 1 ? '1 TAPE' : '160 CHIPS'}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  playPullConfirm(10);
                  onPull(10);
                }}
                className="group relative px-7 sm:px-9 py-3 bg-[#d8fa00] hover:bg-white text-black border-2 border-[#d8fa00] -skew-x-6 shadow-[0_0_26px_rgba(216,250,0,0.45)] transition-all active:scale-95 cursor-pointer"
              >
                <div className="skew-x-6 flex flex-col items-center leading-none">
                  <span className="font-display italic text-sm sm:text-base tracking-wider">
                    10x SEARCH
                  </span>
                  <span className="mt-1 font-tech font-bold text-[10px] text-black/80">
                    {tapes >= 10
                      ? '10 TAPES'
                      : tapes > 0
                        ? `${tapes} TAPE + ${(10 - tapes) * 160} CHIPS`
                        : '1.600 CHIPS'}
                  </span>
                </div>
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
