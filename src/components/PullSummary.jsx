import React, { useEffect, useMemo, useState } from 'react';
import { Check, RefreshCw, Sparkles } from 'lucide-react';
import { RANK_META } from '../data/characters';
import { playPullConfirm, playSummaryFanfare, playUiClick } from '../utils/soundEffects';
import CharacterArtwork from './CharacterArtwork';

/**
 * Layar Ringkasan Hasil Pull (khususnya tampilan ikonik 10 strip miring -skew-x-6 ZZZ).
 */
export default function PullSummary({
  results,
  banner,
  canPullAgain10,
  onClose,
  onPullAgain10,
}) {
  const [selected, setSelected] = useState(null);

  const highestRank = useMemo(() => {
    if (results.some((r) => r.rank === 'S')) return 'S';
    if (results.some((r) => r.rank === 'A')) return 'A';
    return 'B';
  }, [results]);

  useEffect(() => {
    playSummaryFanfare(highestRank);
  }, [highestRank]);

  // Urutkan sedikit atau tampilkan sesuai urutan pull (ZZZ menampilkan strip miring sejajar)
  const isSingle = results.length === 1;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between bg-[#090a0f] overflow-y-auto overflow-x-hidden select-none">
      {/* Background Halftone & Glow */}
      <div className="fixed inset-0 halftone-bg opacity-35 pointer-events-none" />
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            highestRank === 'S'
              ? 'radial-gradient(circle at 50% 45%, rgba(255,184,0,0.22) 0%, rgba(9,10,15,0.96) 72%)'
              : highestRank === 'A'
                ? 'radial-gradient(circle at 50% 45%, rgba(184,69,255,0.18) 0%, rgba(9,10,15,0.96) 72%)'
                : 'radial-gradient(circle at 50% 45%, rgba(0,212,255,0.14) 0%, rgba(9,10,15,0.96) 72%)',
        }}
      />

      {/* Top Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-2">
        <div>
          <span className="font-tech text-xs tracking-[0.25em] text-[#d8fa00] uppercase">
            {banner.channelCode} // SIGNAL REPORT
          </span>
          <h2 className="font-display italic text-2xl sm:text-3xl text-white uppercase tracking-tight">
            {isSingle ? 'SIGNAL SEARCH RESULT' : '10x SIGNAL SEARCH SUMMARY'}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {results.filter((r) => r.rank === 'S').length > 0 && (
            <span className="flex items-center gap-1.5 px-3 py-1.5 s-rank-holo text-white font-display italic text-xs -skew-x-6 shadow-lg">
              <Sparkles className="w-3.5 h-3.5 skew-x-6" />
              <span className="skew-x-6">
                {results.filter((r) => r.rank === 'S').length}x S-RANK!
              </span>
            </span>
          )}
          {results.filter((r) => r.rank === 'A').length > 0 && (
            <span className="px-3 py-1.5 bg-[#b845ff] text-white font-display italic text-xs -skew-x-6">
              <span className="inline-block skew-x-6">
                {results.filter((r) => r.rank === 'A').length}x A-RANK
              </span>
            </span>
          )}
        </div>
      </div>

      {/* 3:4 Portrait Card Grid (Kompatibel Penuh dengan Animasi & Potret 3:4) */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-8 py-4">
        <div
          className={
            isSingle
              ? 'w-64 sm:w-72 mx-auto'
              : 'w-full max-w-4xl grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4'
          }
        >
          {results.map((entry, idx) => {
            const { item, rank, isNew } = entry;
            const rankMeta = RANK_META[rank];
            const isS = rank === 'S';
            const isA = rank === 'A';

            return (
              <button
                key={entry.uid}
                type="button"
                onClick={() => {
                  playUiClick(780);
                  setSelected(entry);
                }}
                style={{ animationDelay: `${idx * 55}ms` }}
                className={`group relative w-full aspect-[3/4] animate-strip-enter flex flex-col justify-between overflow-hidden rounded-xl border-2 transition-transform duration-200 hover:-translate-y-2 hover:z-20 cursor-pointer ${
                  isS
                    ? 'border-[#ffb800] animate-chromatic-pulse z-10 shadow-[0_0_24px_rgba(255,184,0,0.4)]'
                    : isA
                      ? 'border-[#b845ff] shadow-[0_0_18px_rgba(184,69,255,0.35)]'
                      : 'border-cyan-500/45 bg-[#121620]'
                }`}
              >
                {/* S-Rank Animated Holo Frame & Sheen */}
                {isS && (
                  <>
                    <div className="absolute inset-0 s-rank-holo opacity-25 pointer-events-none" />
                    <div className="absolute inset-y-0 w-12 bg-white/30 blur-[2px] animate-sheen-sweep pointer-events-none z-10" />
                  </>
                )}

                {/* Upright 3:4 Portrait / Live Animation */}
                <div className="absolute inset-0 bg-[#10131b]">
                  <CharacterArtwork
                    character={item}
                    animated={true}
                    compact={!isSingle && item.type === 'GADGET'}
                    imgClassName="object-cover object-[center_18%] group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                {/* Gradient Bottom Overlay */}
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black via-black/75 to-transparent pointer-events-none" />

                {/* Top Badges */}
                <div className="relative z-10 flex items-center justify-between p-2">
                  <span
                    className={`px-2 py-0.5 font-display italic text-sm leading-none -skew-x-6 ${
                      isS ? 's-rank-holo text-white' : 'text-black'
                    }`}
                    style={{
                      backgroundColor: !isS ? rankMeta.color : undefined,
                    }}
                  >
                    <span className="inline-block skew-x-6">{rank}</span>
                  </span>
                  {isNew && (
                    <span className="px-1.5 py-0.5 bg-[#d8fa00] text-black font-tech font-bold text-[9px] tracking-wider uppercase">
                      NEW
                    </span>
                  )}
                </div>

                {/* Bottom Name */}
                <div className="relative z-10 p-2.5 text-left">
                  <div className="font-tech text-[9px] tracking-widest text-white/75 uppercase truncate">
                    {item.role}
                  </div>
                  <div className="font-display italic text-xs sm:text-sm text-white uppercase truncate leading-tight">
                    {item.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Card Quick Inspector */}
      {selected && (
        <div
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full bg-[#151720] border-2 border-[#d8fa00] rounded-2xl p-5 shadow-2xl"
          >
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <div className="w-36 sm:w-44 aspect-[3/4] rounded-xl overflow-hidden border border-white/20 shrink-0 bg-[#0d0e12]">
                <CharacterArtwork
                  character={selected.item}
                  animated={true}
                  compact={selected.item.type === 'GADGET'}
                  imgClassName="object-cover object-[center_18%]"
                />
              </div>
              <div className="flex-1 min-w-0 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <span
                    className="px-2 py-0.5 font-display italic text-xs text-black"
                    style={{ backgroundColor: RANK_META[selected.rank].color }}
                  >
                    {selected.rank}-RANK
                  </span>
                  <span className="font-tech text-xs text-white/60 uppercase">
                    {selected.item.faction}
                  </span>
                </div>
                <h3 className="mt-1.5 font-display italic text-2xl text-white uppercase">
                  {selected.item.name}
                </h3>
                <p className="text-xs text-[#d8fa00] font-tech tracking-wider uppercase">
                  {selected.item.codename}
                </p>
                <p className="mt-2.5 text-xs text-white/80 italic leading-relaxed">
                  &ldquo;{selected.item.quote}&rdquo;
                </p>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setSelected(null)}
                className="px-5 py-1.5 bg-[#d8fa00] hover:bg-white text-black font-tech font-bold text-xs tracking-wider uppercase cursor-pointer"
              >
                TUTUP
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 py-4 bg-black/80 border-t border-white/10">
        <p className="font-tech text-xs text-white/55 tracking-wider uppercase">
          KLIK KARTU UNTUK DETAIL // DATA TERSIMPAN OTOMATIS
        </p>

        <div className="flex items-center gap-3">
          {!isSingle && onPullAgain10 && (
            <button
              onClick={() => {
                playPullConfirm(10);
                onPullAgain10();
              }}
              disabled={!canPullAgain10}
              className={`flex items-center gap-2 px-5 py-2.5 -skew-x-6 font-display italic text-sm tracking-wider transition-all cursor-pointer ${
                canPullAgain10
                  ? 'bg-white/10 hover:bg-white/20 text-white border border-white/25'
                  : 'bg-white/5 text-white/30 border border-white/10 cursor-not-allowed'
              }`}
            >
              <RefreshCw className="w-4 h-4 skew-x-6" />
              <span className="skew-x-6">10x SEARCH AGAIN</span>
            </button>
          )}

          <button
            onClick={() => {
              playUiClick(820);
              onClose();
            }}
            className="flex items-center gap-2 px-7 py-2.5 bg-[#d8fa00] hover:bg-white text-black font-display italic text-sm tracking-wider -skew-x-6 shadow-[0_0_20px_rgba(216,250,0,0.4)] transition-all cursor-pointer"
          >
            <Check className="w-4 h-4 skew-x-6" />
            <span className="skew-x-6">CONFIRM</span>
          </button>
        </div>
      </div>
    </div>
  );
}
