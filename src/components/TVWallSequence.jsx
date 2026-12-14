import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, FastForward, Radio, Sparkles, Tv, Zap } from 'lucide-react';
import {
  playSRankGlitchDrop,
  playSRankRiser,
  playScannerTick,
  playTapeInsert,
  playTvChannelLight,
  playTvStaticBurst,
  playZoomWhoosh,
  restoreBgmVolume,
} from '../utils/soundEffects';

const BURST_SPARKS = [
  { left: '12%', top: '65%', delay: '0ms', size: 12 },
  { left: '22%', top: '35%', delay: '120ms', size: 16 },
  { left: '30%', top: '78%', delay: '240ms', size: 10 },
  { left: '38%', top: '22%', delay: '80ms', size: 14 },
  { left: '46%', top: '82%', delay: '300ms', size: 15 },
  { left: '54%', top: '18%', delay: '150ms', size: 18 },
  { left: '62%', top: '74%', delay: '60ms', size: 12 },
  { left: '70%', top: '28%', delay: '210ms', size: 16 },
  { left: '78%', top: '68%', delay: '110ms', size: 14 },
  { left: '86%', top: '38%', delay: '260ms', size: 12 },
  { left: '16%', top: '24%', delay: '190ms', size: 10 },
  { left: '88%', top: '76%', delay: '40ms', size: 15 },
];

/**
 * Animasi Ikonik ZZZ: Dinding TV CRT Retro (10 Monitor Tabung)
 * - Tempo Medium yang enak diikuti mata untuk 10x pull (~340ms/TV + scanner lock)
 * - S-Rank memicu efek sinematik 2 tahap:
 *   1) SIGNAL ANOMALY: Hazard warning tape, gelap dramatis, synth riser, & overload glitch
 *   2) SUPERNOVA BURST: Golden shockwave, impact flash, sparks, & TV emas pelangi!
 */
export default function TVWallSequence({ results, onComplete, onSkip }) {
  const isSingle = results.length === 1;
  const [stage, setStage] = useState('tuning'); // 'tuning' | 'lighting' | 'zoom'
  const [litSlots, setLitSlots] = useState({}); // { [slotIndex]: 'B' | 'A' | 'S' }
  const [scanningSlot, setScanningSlot] = useState(null);
  const [glitchingSlot, setGlitchingSlot] = useState(null);
  const [sRankPhase, setSRankPhase] = useState('idle'); // 'idle' | 'anomaly' | 'burst'
  const [wallGlitch, setWallGlitch] = useState(false);
  const [activeZoomSlot, setActiveZoomSlot] = useState(null);
  const [autoCountdown, setAutoCountdown] = useState(1.2);
  const timersRef = useRef([]);

  const heroSlotIndex = useMemo(() => {
    if (isSingle) return 4;
    const sIdx = results.findIndex((r) => r.rank === 'S');
    if (sIdx !== -1) return sIdx;
    const aIdx = results.findIndex((r) => r.rank === 'A');
    return aIdx !== -1 ? aIdx : 0;
  }, [results, isSingle]);

  const hasSRank = useMemo(() => results.some((r) => r.rank === 'S'), [results]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  const schedule = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  useEffect(() => {
    if (stage !== 'tuning') return;
    const interval = setInterval(() => {
      setAutoCountdown((prev) => Math.max(0, Number((prev - 0.1).toFixed(1))));
    }, 100);
    const autoId = setTimeout(() => {
      startLightingSequence();
    }, 1250);

    return () => {
      clearInterval(interval);
      clearTimeout(autoId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  useEffect(() => {
    return () => {
      clearTimers();
      restoreBgmVolume();
    };
  }, []);

  const scheduleSRankSpectacle = (slot, startAt, slotIndexForAudio, isFakeOut) => {
    let t = startAt;

    // Kunci target TV sebentar
    schedule(() => {
      setScanningSlot(slot);
      playScannerTick(slot);
    }, t);

    if (isFakeOut) {
      // Fake-out: nyala Ungu dulu lalu mendadak glitch!
      schedule(() => {
        setScanningSlot(null);
        setLitSlots((prev) => ({ ...prev, [slot]: 'A' }));
        playTvChannelLight('A', slotIndexForAudio);
      }, t + 120);
      t += 440;
    } else {
      t += 130;
    }

    // Tahap 1: SIGNAL ANOMALY (580ms)
    schedule(() => {
      setScanningSlot(null);
      setGlitchingSlot(slot);
      setSRankPhase('anomaly');
      setWallGlitch(true);
      playSRankRiser(0.56);
    }, t);
    t += 580;

    // Tahap 2: SUPERNOVA BURST (880ms)
    schedule(() => {
      setGlitchingSlot(null);
      setSRankPhase('burst');
      setLitSlots((prev) => ({ ...prev, [slot]: 'S' }));
      playSRankGlitchDrop();
    }, t);

    schedule(() => {
      setWallGlitch(false);
    }, t + 360);

    schedule(() => {
      setSRankPhase('idle');
    }, t + 820);

    return t + 900;
  };

  const startLightingSequence = () => {
    if (stage !== 'tuning') return;
    setStage('lighting');
    playTapeInsert();
    schedule(() => playTvStaticBurst(0.28), 90);

    let elapsed = 280;

    if (isSingle) {
      const entry = results[0];
      const slot = 4;
      if (entry.rank === 'S') {
        elapsed = scheduleSRankSpectacle(slot, elapsed, 0, entry.isFakeOut);
      } else {
        schedule(() => {
          setScanningSlot(slot);
          playScannerTick(slot);
        }, elapsed);
        schedule(() => {
          setScanningSlot(null);
          setLitSlots({ [slot]: entry.rank });
          playTvChannelLight(entry.rank, 2);
        }, elapsed + 160);
        elapsed += 720;
      }
    } else {
      // 10-Pull Medium Cadence dengan Scanner Lock
      results.forEach((entry, idx) => {
        if (entry.rank === 'S') {
          elapsed = scheduleSRankSpectacle(idx, elapsed, idx, entry.isFakeOut);
        } else if (entry.rank === 'A') {
          schedule(() => {
            setScanningSlot(idx);
            playScannerTick(idx);
          }, elapsed);
          schedule(() => {
            setScanningSlot(null);
            setLitSlots((prev) => ({ ...prev, [idx]: 'A' }));
            playTvChannelLight('A', idx);
          }, elapsed + 130);
          elapsed += 480;
        } else {
          schedule(() => {
            setScanningSlot(idx);
            playScannerTick(idx);
          }, elapsed);
          schedule(() => {
            setScanningSlot(null);
            setLitSlots((prev) => ({ ...prev, [idx]: 'B' }));
            playTvChannelLight('B', idx);
          }, elapsed + 110);
          elapsed += 340;
        }
      });
    }

    // Jeda sejenak untuk menikmati hasil dinding TV sebelum zoom-in
    elapsed += hasSRank ? 1050 : 850;

    const highestPullRank = hasSRank
      ? 'S'
      : results.some((r) => r.rank === 'A')
        ? 'A'
        : 'B';

    schedule(() => {
      setActiveZoomSlot(heroSlotIndex);
      setStage('zoom');
      playZoomWhoosh(highestPullRank);
    }, elapsed);

    schedule(() => {
      onComplete();
    }, elapsed + 620);
  };

  const handleSkip = () => {
    clearTimers();
    restoreBgmVolume();
    onSkip();
  };

  const tvIndices = Array.from({ length: 10 }, (_, i) => i);
  const warningText =
    '⚠ WARNING // S-RANK SIGNAL ANOMALY // JACKPOT OVERDRIVE // FORTUNA FREQUENCY LOCKED // ';

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#07080c] select-none ${
        wallGlitch ? 'animate-tv-shake' : ''
      }`}
    >
      {/* Background Studio Grid & Radial Spotlight */}
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(216,250,0,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(216,250,0,0.08) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none transition-all duration-300"
        style={{
          background:
            sRankPhase === 'anomaly'
              ? 'radial-gradient(circle at center, rgba(255,42,85,0.22) 0%, rgba(2,3,6,0.98) 65%)'
              : hasSRank && Object.values(litSlots).includes('S')
                ? 'radial-gradient(circle at center, rgba(255,184,0,0.34) 0%, rgba(7,8,12,0.95) 68%)'
                : 'radial-gradient(circle at center, rgba(0,212,255,0.12) 0%, rgba(7,8,12,0.96) 70%)',
        }}
      />

      {/* S-RANK SPECTACLE: Scrolling Warning Hazard Tapes (Top & Bottom) */}
      {(sRankPhase === 'anomaly' || sRankPhase === 'burst') && (
        <>
          <div className="fixed top-14 inset-x-0 z-30 overflow-hidden bg-[#ffb800] text-black py-1 border-y-2 border-black shadow-[0_0_24px_rgba(255,184,0,0.75)] pointer-events-none">
            <div className="flex whitespace-nowrap animate-hazard-marquee font-display italic text-xs tracking-widest">
              <span>{warningText.repeat(4)}</span>
              <span>{warningText.repeat(4)}</span>
            </div>
          </div>
          <div className="fixed bottom-14 inset-x-0 z-30 overflow-hidden bg-[#ff2a55] text-white py-1 border-y-2 border-black shadow-[0_0_24px_rgba(255,42,85,0.75)] pointer-events-none">
            <div className="flex whitespace-nowrap animate-hazard-marquee font-display italic text-xs tracking-widest">
              <span>{warningText.repeat(4)}</span>
              <span>{warningText.repeat(4)}</span>
            </div>
          </div>
        </>
      )}

      {/* S-RANK BURST: Dual Shockwave Rings, Sparks, Kinetic Backdrop & Flash */}
      {sRankPhase === 'burst' && (
        <>
          {/* Full-screen Golden-White Impact Flash */}
          <div className="fixed inset-0 z-40 bg-gradient-to-br from-[#fffbeb] via-[#ffb800] to-[#ff2a55] pointer-events-none animate-impact-flash" />

          {/* Expanding Shockwave Rings */}
          <div
            className="fixed left-1/2 top-1/2 w-[360px] h-[360px] rounded-full border-4 border-[#d8fa00] pointer-events-none z-20 animate-shockwave"
            style={{ boxShadow: '0 0 40px #ffb800, inset 0 0 30px #ffb800' }}
          />
          <div
            className="fixed left-1/2 top-1/2 w-[300px] h-[300px] rounded-full border-4 border-[#ff2a55] pointer-events-none z-20 animate-shockwave"
            style={{ animationDelay: '110ms' }}
          />

          {/* Giant Kinetic Stamp Behind TV Wall */}
          <div className="fixed inset-0 z-0 flex items-center justify-center pointer-events-none opacity-20">
            <div className="font-display italic text-[90px] sm:text-[150px] text-[#ffb800] tracking-tighter -rotate-6 whitespace-nowrap">
              JACKPOT S-RANK
            </div>
          </div>

          {/* Bursting Golden Diamond Sparks */}
          <div className="fixed inset-0 z-30 pointer-events-none overflow-hidden">
            {BURST_SPARKS.map((sp, i) => (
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
        </>
      )}

      {/* Top HUD Bar */}
      <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-black/80 border border-white/15 -skew-x-6">
            <Radio
              className={`w-4 h-4 skew-x-6 ${
                sRankPhase !== 'idle'
                  ? 'text-[#ffb800] animate-ping'
                  : stage === 'lighting'
                    ? 'text-[#d8fa00] animate-pulse'
                    : 'text-cyan-400'
              }`}
            />
            <span className="skew-x-6 font-tech text-xs tracking-[0.2em] uppercase text-white/90">
              {sRankPhase === 'anomaly'
                ? '!! SIGNAL ANOMALY DETECTED !!'
                : sRankPhase === 'burst'
                  ? '★ S-RANK JACKPOT CONFIRMED ★'
                  : stage === 'tuning'
                    ? 'SIGNAL TUNING // STANDBY'
                    : stage === 'lighting'
                      ? 'DECODING BROADCAST...'
                      : 'ENTERING CRT TUBE...'}
            </span>
          </div>
          {sRankPhase !== 'idle' && (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-[#ff2a55] text-white font-display italic text-xs tracking-widest -skew-x-6 animate-pulse">
              <AlertTriangle className="w-3.5 h-3.5 skew-x-6" />
              <span className="skew-x-6">OVERDRIVE!</span>
            </div>
          )}
        </div>

        <button
          onClick={handleSkip}
          className="group flex items-center gap-2 px-4 py-2 bg-black/80 hover:bg-[#d8fa00] text-white hover:text-black border border-white/25 hover:border-[#d8fa00] -skew-x-6 transition-all cursor-pointer"
        >
          <span className="skew-x-6 font-tech font-bold text-xs tracking-widest">SKIP</span>
          <FastForward className="w-4 h-4 skew-x-6" />
        </button>
      </div>

      {/* 3D Perspective CRT TV Wall */}
      <div
        className={`relative z-10 w-full max-w-5xl px-4 transition-all duration-500 ease-in ${
          stage === 'zoom' ? 'scale-[3.8] opacity-0' : 'scale-100 opacity-100'
        } ${wallGlitch ? 'animate-vhs-glitch' : ''}`}
        style={{
          perspective: '1200px',
        }}
      >
        <div
          className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4 p-4 sm:p-6 rounded-2xl bg-[#11131a]/90 border-2 border-white/10 shadow-[0_30px_90px_rgba(0,0,0,0.9)]"
          style={{
            transform: stage === 'zoom' ? 'rotateX(0deg)' : 'rotateX(6deg)',
            transition: 'transform 500ms ease',
          }}
        >
          {tvIndices.map((slotIdx) => {
            const isHeroSingle = isSingle && slotIdx === 4;
            const isActivePull = !isSingle || isHeroSingle;
            const rank = litSlots[slotIdx];
            const isScanning = scanningSlot === slotIdx;
            const isGlitching = glitchingSlot === slotIdx;
            const isZoomTarget = stage === 'zoom' && activeZoomSlot === slotIdx;

            const rankColor =
              rank === 'S'
                ? '#ffb800'
                : rank === 'A'
                  ? '#b845ff'
                  : rank === 'B'
                    ? '#00d4ff'
                    : null;

            return (
              <div
                key={slotIdx}
                className={`relative rounded-xl p-2 bg-[#1c1f29] border-2 transition-all duration-200 ${
                  isZoomTarget ? 'z-30 scale-125' : ''
                } ${
                  isGlitching
                    ? 'border-[#ff2a55] shadow-[0_0_32px_rgba(255,42,85,0.85)] scale-105 z-20 animate-vhs-glitch'
                    : rank === 'S'
                      ? 'border-[#ffb800] animate-chromatic-pulse scale-[1.03] z-10'
                      : rank === 'A'
                        ? 'border-[#b845ff] shadow-[0_0_24px_rgba(184,69,255,0.55)]'
                        : rank === 'B'
                          ? 'border-[#00d4ff] shadow-[0_0_16px_rgba(0,212,255,0.4)]'
                          : isScanning
                            ? 'border-[#d8fa00] shadow-[0_0_22px_rgba(216,250,0,0.6)] scale-[1.03]'
                            : isHeroSingle
                              ? 'border-[#d8fa00]/60 shadow-[0_0_20px_rgba(216,250,0,0.2)]'
                              : 'border-white/10'
                }`}
              >
                {/* CRT Curved Screen */}
                <div
                  className={`relative h-24 sm:h-32 rounded-lg overflow-hidden border border-black/80 flex flex-col items-center justify-center ${
                    rank === 'S' ? 's-rank-holo' : 'bg-[#090b10]'
                  }`}
                >
                  {/* Static Snow saat belum menyala */}
                  {!rank && (
                    <div
                      className={`absolute inset-0 animate-snow ${
                        isScanning || isGlitching ? 'opacity-70' : 'opacity-35'
                      }`}
                      style={{
                        backgroundImage:
                          'repeating-radial-gradient(circle at 17% 32%, rgba(255,255,255,0.28) 0, rgba(0,0,0,0.85) 2px)',
                        backgroundSize: '6px 6px',
                      }}
                    />
                  )}

                  {/* Colored CRT Glow Background */}
                  {rank && rank !== 'S' && (
                    <div
                      className="absolute inset-0 opacity-85"
                      style={{
                        background: `radial-gradient(circle at center, ${rankColor}55 0%, #090b10 85%)`,
                      }}
                    />
                  )}

                  {/* S-Rank Gloss Sweep & Corner Target Brackets */}
                  {rank === 'S' && (
                    <>
                      <div className="absolute inset-y-0 w-12 bg-white/45 blur-[2px] animate-sheen-sweep pointer-events-none" />
                      <div className="absolute inset-1.5 border border-[#d8fa00]/70 rounded pointer-events-none" />
                    </>
                  )}

                  {/* Anomaly Overload Flash inside Target TV */}
                  {isGlitching && (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#ff2a55]/45 via-black/40 to-[#00d4ff]/45 flex flex-col items-center justify-center z-20">
                      <span className="font-display italic text-2xl text-[#d8fa00] animate-ping">
                        !!
                      </span>
                      <span className="mt-1 font-tech font-bold text-[9px] tracking-[0.2em] text-white">
                        OVERLOAD
                      </span>
                    </div>
                  )}

                  {/* Ambient Jackpot Flash on unlit TVs during burst */}
                  {!rank && !isGlitching && sRankPhase === 'burst' && (
                    <div className="absolute inset-0 bg-[#ffb800]/30 flex items-center justify-center z-10">
                      <span className="font-display italic text-[11px] text-[#d8fa00] tracking-widest">
                        JACKPOT!
                      </span>
                    </div>
                  )}

                  {/* Center Screen Content */}
                  {!isGlitching && (
                    <div className="relative z-10 flex flex-col items-center justify-center">
                      {rank ? (
                        <>
                          <span
                            className={`font-display italic leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] ${
                              rank === 'S'
                                ? 'text-5xl text-white scale-110'
                                : rank === 'A'
                                  ? 'text-4xl text-[#e9d5ff]'
                                  : 'text-3xl text-[#cffafe]'
                            }`}
                          >
                            {rank}
                          </span>
                          <span className="mt-1 flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/80 font-tech text-[9px] tracking-[0.18em] text-white uppercase">
                            {rank === 'S' && <Sparkles className="w-2.5 h-2.5 text-[#d8fa00]" />}
                            <span>{rank === 'S' ? 'JACKPOT!!' : `${rank}-RANK`}</span>
                          </span>
                        </>
                      ) : (
                        <div
                          className={`flex flex-col items-center gap-1 ${
                            isScanning ? 'opacity-100 text-[#d8fa00]' : 'opacity-60 text-white/50'
                          }`}
                        >
                          <Tv className="w-5 h-5" />
                          <span className="font-tech text-[9px] tracking-widest">
                            {isScanning
                              ? 'LOCKING...'
                              : isActivePull
                                ? `CH-${String(slotIdx + 1).padStart(2, '0')}`
                                : 'IDLE'}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* CRT Scanlines & Glass Glare */}
                  <div className="absolute inset-0 crt-scanlines pointer-events-none opacity-75" />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, transparent 45%)',
                    }}
                  />
                </div>

                {/* Vintage CRT Bottom Knobs & LED */}
                <div className="mt-2 flex items-center justify-between px-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isGlitching
                          ? 'bg-[#ff2a55] animate-ping'
                          : rank
                            ? rank === 'S'
                              ? 'bg-[#d8fa00] shadow-[0_0_8px_#d8fa00]'
                              : rank === 'A'
                                ? 'bg-[#b845ff]'
                                : 'bg-[#00d4ff]'
                            : isScanning
                              ? 'bg-[#d8fa00]'
                              : 'bg-red-500/60'
                      }`}
                    />
                    <span className="font-tech text-[9px] text-white/45 tracking-wider">
                      TV-{String(slotIdx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-black/80 border border-white/15" />
                    <span className="w-2.5 h-2.5 rounded-full bg-black/80 border border-white/15" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Stage A Interactive Lever / Signal Activation Button */}
      <div className="relative z-20 mt-6 h-16 flex items-center justify-center">
        {stage === 'tuning' && (
          <button
            onClick={startLightingSequence}
            className="group relative flex items-center gap-3 px-8 py-3.5 bg-[#d8fa00] hover:bg-white text-black font-display italic text-base sm:text-lg tracking-wider -skew-x-6 shadow-[0_0_30px_rgba(216,250,0,0.45)] transition-all active:scale-95 cursor-pointer"
          >
            <Zap className="w-5 h-5 skew-x-6 fill-black" />
            <span className="skew-x-6">
              ACTIVATE SIGNAL ({autoCountdown.toFixed(1)}s)
            </span>
          </button>
        )}
        {stage === 'lighting' && (
          <div
            className={`font-tech text-xs tracking-[0.3em] uppercase animate-pulse ${
              sRankPhase !== 'idle' ? 'text-[#ffb800] font-bold' : 'text-[#d8fa00]'
            }`}
          >
            {sRankPhase === 'anomaly'
              ? 'CRITICAL SIGNAL SURGE — STAND BY...'
              : sRankPhase === 'burst'
                ? '★ S-RANK JACKPOT SIGNAL ACQUIRED ★'
                : 'SYNCHRONIZING ETHER FREQUENCY...'}
          </div>
        )}
      </div>

      {/* White CRT Flash Overlay saat Zoom-In */}
      <div
        className={`fixed inset-0 z-40 bg-white pointer-events-none transition-opacity duration-300 ${
          stage === 'zoom' ? 'opacity-90' : 'opacity-0'
        }`}
      />
    </div>
  );
}
