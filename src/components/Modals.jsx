import React, { useMemo, useState } from 'react';
import {
  Award,
  Film,
  History,
  Info,
  Lock,
  Maximize2,
  RotateCcw,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { CHARACTERS, CHARACTER_MAP, RANK_META } from '../data/characters';
import { playUiClick } from '../utils/soundEffects';
import CharacterArtwork from './CharacterArtwork';

/**
 * Helper untuk merender Dossier Inspector Cardbox (dipakai di panel kanan desktop & modal mobile).
 */
function CardboxDossier({ char, count, mindscape, onOpenFullLive }) {
  if (!char) return null;
  const unlocked = count > 0;
  const rankMeta = RANK_META[char.rank];

  return (
    <div className="flex flex-col gap-4">
      {/* Large 3:4 Portrait / Live Video Showcase */}
      <div
        className={`relative rounded-2xl p-2 border-2 overflow-hidden ${
          unlocked
            ? char.rank === 'S'
              ? 'border-[#ffb800] bg-gradient-to-b from-[#252013] to-[#101219] shadow-[0_0_28px_rgba(255,184,0,0.22)]'
              : char.rank === 'A'
                ? 'border-[#b845ff] bg-gradient-to-b from-[#20162b] to-[#101219]'
                : 'border-cyan-400/70 bg-gradient-to-b from-[#12202c] to-[#101219]'
            : 'border-white/15 bg-[#101219]'
        }`}
      >
        <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-[#090b10] border border-white/10">
          <div className={`w-full h-full ${unlocked ? '' : 'grayscale opacity-50'}`}>
            <CharacterArtwork
              character={char}
              animated={true}
              compact={false}
              imgClassName="object-cover object-[center_18%]"
            />
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />

          {/* Top Floating Rank & Status */}
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between">
            <span
              className={`px-2.5 py-0.5 font-display italic text-sm -skew-x-6 shadow-lg ${
                char.rank === 'S' ? 's-rank-holo text-white' : 'text-black'
              }`}
              style={{ backgroundColor: char.rank !== 'S' ? rankMeta.color : undefined }}
            >
              <span className="inline-block skew-x-6">{char.rank}-RANK</span>
            </span>

            <span
              className={`px-2.5 py-0.5 font-tech font-bold text-[10px] tracking-wider uppercase -skew-x-6 ${
                unlocked
                  ? 'bg-[#d8fa00] text-black'
                  : 'bg-black/80 text-white/60 border border-white/15'
              }`}
            >
              <span className="inline-block skew-x-6">
                {unlocked ? `OWNED x${count}` : 'LOCKED'}
              </span>
            </span>
          </div>

          {/* Bottom Element, Role & Full Live Button */}
          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 px-2 py-0.5 bg-black/80 border border-white/15 rounded font-tech text-[10px] text-[#d8fa00] uppercase">
              <Sparkles className="w-3 h-3" />
              {char.element}
            </span>
            {char.video && onOpenFullLive ? (
              <button
                type="button"
                onClick={() => onOpenFullLive(char)}
                className="flex items-center gap-1 px-2.5 py-0.5 bg-[#d8fa00] hover:bg-white text-black rounded font-tech font-bold text-[10px] uppercase cursor-pointer shadow-lg"
              >
                <Maximize2 className="w-3 h-3" />
                FULL LIVE
              </button>
            ) : (
              <span className="flex items-center gap-1 px-2 py-0.5 bg-black/80 border border-white/15 rounded font-tech text-[10px] text-cyan-300 uppercase">
                <Shield className="w-3 h-3" />
                {char.role}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Title & Faction */}
      <div>
        <div className="font-tech text-[10px] tracking-[0.22em] text-[#d8fa00] uppercase">
          {char.faction} // {char.type === 'AGENT' ? 'COMBAT AGENT' : 'VAULT W-ENGINE'}
        </div>
        <h3 className="mt-0.5 font-display italic text-2xl text-white uppercase leading-tight">
          {char.name}
        </h3>
        <p className="font-tech text-xs text-white/65 tracking-wider uppercase">
          {char.codename} — {char.title}
        </p>
      </div>

      {/* Mindscape Cinema M0..M6 Pips (khusus Agent) */}
      {char.type === 'AGENT' && (
        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
          <div className="flex items-center justify-between mb-2">
            <span className="font-tech text-[10px] tracking-[0.18em] text-white/60 uppercase">
              MINDSCAPE CINEMA
            </span>
            <span className="font-display italic text-xs text-[#d8fa00]">
              {unlocked ? `M${mindscape} / M6` : 'BELUM TERBUKA'}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {[1, 2, 3, 4, 5, 6].map((pip) => {
              const active = unlocked && mindscape >= pip;
              return (
                <div
                  key={pip}
                  className={`h-2 rounded-sm transition-all ${
                    active
                      ? 'bg-[#d8fa00] shadow-[0_0_8px_rgba(216,250,0,0.65)]'
                      : 'bg-white/10'
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Visual Stat Bars */}
      {char.stats && (
        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
          {[
            { label: 'ATK', value: char.stats.atk, color: '#ff2a55' },
            { label: 'IMPACT', value: char.stats.impact, color: '#00d4ff' },
            { label: 'LUCK', value: char.stats.luck, color: '#d8fa00' },
          ].map((stat) => (
            <div key={stat.label} className="space-y-1">
              <div className="flex items-center justify-between font-tech text-[10px]">
                <span className="text-white/65 tracking-wider">{stat.label}</span>
                <span className="font-bold text-white">{stat.value}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-black/70 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${stat.value}%`, backgroundColor: stat.color }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quote Box */}
      <div className="p-3 rounded-r-xl bg-black/60 border-l-4 border-[#d8fa00]">
        <p className="text-xs text-white/85 italic leading-relaxed">&ldquo;{char.quote}&rdquo;</p>
      </div>
    </div>
  );
}

/**
 * Modal Koleksi Agent & Vault Gadgets ("AGENTS / CARDBOX COLLECTION")
 */
export function CollectionModal({ inventory, onClose }) {
  const [filter, setFilter] = useState('AGENT'); // Default ke 'AGENT' agar langsung fokus ke karakter
  const [selectedId, setSelectedId] = useState(() => {
    const firstUnlocked = CHARACTERS.find((c) => c.type === 'AGENT' && (inventory[c.id] || 0) > 0);
    return firstUnlocked ? firstUnlocked.id : CHARACTERS[0].id;
  });
  const [mobileInspectId, setMobileInspectId] = useState(null);
  const [fullLiveChar, setFullLiveChar] = useState(null);

  const counts = useMemo(
    () => ({
      AGENT: CHARACTERS.filter((c) => c.type === 'AGENT').length,
      GADGET: CHARACTERS.filter((c) => c.type === 'GADGET').length,
      ALL: CHARACTERS.length,
    }),
    []
  );

  const filtered = useMemo(
    () => CHARACTERS.filter((c) => (filter === 'ALL' ? true : c.type === filter)),
    [filter]
  );

  const unlockedAgents = CHARACTERS.filter(
    (c) => c.type === 'AGENT' && (inventory[c.id] || 0) > 0
  ).length;

  const selectedChar = CHARACTER_MAP[selectedId] || filtered[0] || CHARACTERS[0];
  const selectedCount = inventory[selectedChar.id] || 0;
  const selectedMindscape = Math.min(6, Math.max(0, selectedCount - 1));

  const mobileInspectChar = mobileInspectId ? CHARACTER_MAP[mobileInspectId] : null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl h-[88vh] flex flex-col bg-[#12141c] border-2 border-white/15 rounded-2xl overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 bg-[#181b26] border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#d8fa00]/15 border border-[#d8fa00]/40">
              <Users className="w-5 h-5 text-[#d8fa00]" />
            </div>
            <div>
              <h2 className="font-display italic text-lg sm:text-xl text-white uppercase tracking-wide leading-none">
                VAULT ROSTER // CARDBOX COLLECTION
              </h2>
              <p className="mt-1 font-tech text-xs text-white/60 tracking-wider">
                AGENTS TERBUKA:{' '}
                <span className="text-[#d8fa00] font-bold">
                  {unlockedAgents} / {counts.AGENT}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {[
              { id: 'AGENT', label: `AGENT (${counts.AGENT})` },
              { id: 'GADGET', label: `GADGET (${counts.GADGET})` },
              { id: 'ALL', label: `ALL (${counts.ALL})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playUiClick(700);
                  setFilter(tab.id);
                  const firstInTab = CHARACTERS.find((c) =>
                    tab.id === 'ALL' ? true : c.type === tab.id
                  );
                  if (firstInTab && tab.id !== 'ALL' && selectedChar.type !== tab.id) {
                    setSelectedId(firstInTab.id);
                  }
                }}
                className={`px-3 py-1.5 font-tech text-xs font-bold tracking-wider -skew-x-6 cursor-pointer transition-colors ${
                  filter === tab.id
                    ? 'bg-[#d8fa00] text-black shadow-[0_0_14px_rgba(216,250,0,0.35)]'
                    : 'bg-white/5 text-white/70 hover:bg-white/15'
                }`}
              >
                <span className="inline-block skew-x-6">{tab.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={onClose}
              className="ml-1 sm:ml-2 p-1.5 rounded-lg bg-white/10 hover:bg-[#ff2a55] text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body: Left Scrollable Cardbox Grid + Right Dossier Spotlight */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Outer Scroll Wrapper (mencegah grid squishing!) */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 content-start">
              {filtered.map((char) => {
                const count = inventory[char.id] || 0;
                const unlocked = count > 0;
                const mindscape = Math.min(6, Math.max(0, count - 1));
                const rankMeta = RANK_META[char.rank];
                const isSelected = selectedChar.id === char.id;

                const frameClass = unlocked
                  ? char.rank === 'S'
                    ? 'border-[#ffb800] bg-gradient-to-b from-[#231f14] via-[#171923] to-[#11131a] shadow-[0_8px_28px_rgba(255,184,0,0.22)]'
                    : char.rank === 'A'
                      ? 'border-[#b845ff]/80 bg-gradient-to-b from-[#1f162b] via-[#161822] to-[#11131a] shadow-[0_8px_24px_rgba(184,69,255,0.2)]'
                      : 'border-cyan-400/60 bg-gradient-to-b from-[#13202e] via-[#141923] to-[#10131b]'
                  : 'border-white/10 bg-[#0f1118] hover:border-white/25';

                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => {
                      playUiClick(740);
                      setSelectedId(char.id);
                      if (window.innerWidth < 1024) {
                        setMobileInspectId(char.id);
                      }
                    }}
                    className={`group relative flex flex-col rounded-2xl p-2.5 border-2 text-left transition-all duration-200 hover:-translate-y-1.5 cursor-pointer ${frameClass} ${
                      isSelected
                        ? 'ring-2 ring-[#d8fa00] ring-offset-2 ring-offset-[#12141c]'
                        : ''
                    }`}
                  >
                    {/* Cardbox Top Header Strip */}
                    <div className="flex items-center justify-between gap-2 pb-2 px-0.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`px-2 py-0.5 font-display italic text-xs leading-none -skew-x-6 ${
                            char.rank === 'S' ? 's-rank-holo text-white' : 'text-black'
                          }`}
                          style={{
                            backgroundColor: char.rank !== 'S' ? rankMeta.color : undefined,
                          }}
                        >
                          <span className="inline-block skew-x-6">{char.rank}</span>
                        </span>
                        <span className="font-tech text-[10px] tracking-wider text-white/70 uppercase truncate">
                          {char.role}
                        </span>
                      </div>

                      {unlocked ? (
                        char.type === 'AGENT' ? (
                          <span className="px-2 py-0.5 rounded bg-[#d8fa00]/15 border border-[#d8fa00]/60 font-tech font-bold text-[10px] text-[#d8fa00]">
                            M{mindscape}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-cyan-400/15 border border-cyan-400/50 font-tech font-bold text-[10px] text-cyan-300">
                            x{count}
                          </span>
                        )
                      ) : (
                        <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 border border-white/10 font-tech text-[9px] text-white/45 uppercase">
                          <Lock className="w-2.5 h-2.5" />
                          LOCKED
                        </span>
                      )}
                    </div>

                    {/* Full 3:4 Portrait Window */}
                    <div className="relative w-full aspect-[3/4] shrink-0 rounded-xl overflow-hidden bg-[#0a0b10] border border-white/10">
                      <div
                        className={`w-full h-full ${
                          unlocked ? '' : 'grayscale opacity-50 group-hover:opacity-70'
                        } transition-opacity`}
                      >
                        <CharacterArtwork
                          character={char}
                          animated={unlocked}
                          compact={char.type === 'GADGET'}
                          imgClassName="object-cover object-[center_18%] group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>

                      {/* Subtle Bottom Gradient Vignette */}
                      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none" />

                      {/* Live Motion Badge on Video Characters */}
                      {char.video && (
                        <div className="absolute top-2 right-2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/80 border border-[#d8fa00]/60 font-tech font-bold text-[8px] text-[#d8fa00]">
                          <Film className="w-2.5 h-2.5" />
                          <span>LIVE</span>
                        </div>
                      )}

                      {/* Floating Element Badge */}
                      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1">
                        <span className="px-2 py-0.5 rounded bg-black/80 border border-white/15 font-tech text-[9px] tracking-wider text-white/90 uppercase">
                          {char.element}
                        </span>
                        {!unlocked && (
                          <span className="px-2 py-0.5 rounded bg-black/80 border border-white/10 font-tech text-[9px] tracking-wider text-white/55 uppercase">
                            BELUM DIMILIKI
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Cardbox Bottom Nameplate & Mini Stat Grid */}
                    <div className="pt-2.5 pb-0.5 px-0.5 flex flex-col gap-2">
                      <div>
                        <div className="font-tech text-[10px] tracking-[0.18em] text-[#d8fa00]/80 uppercase truncate">
                          {char.faction}
                        </div>
                        <div className="font-display italic text-lg text-white uppercase tracking-wide leading-tight truncate">
                          {char.name}
                        </div>
                        <div className="font-tech text-[11px] text-white/60 truncate">
                          {char.codename}
                        </div>
                      </div>

                      {char.stats && (
                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          {[
                            { label: 'ATK', val: char.stats.atk },
                            { label: 'IMP', val: char.stats.impact },
                            { label: 'LCK', val: char.stats.luck },
                          ].map((st) => (
                            <div
                              key={st.label}
                              className="bg-black/50 rounded px-2 py-1 border border-white/5 flex items-center justify-between font-tech text-[10px]"
                            >
                              <span className="text-white/45">{st.label}</span>
                              <span className="font-bold text-white/90">{st.val}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right-Side Cardbox Dossier Spotlight (Desktop lg+) */}
          <aside className="hidden lg:flex lg:w-80 xl:w-96 shrink-0 flex-col bg-[#0d0f15] border-l border-white/10 overflow-y-auto p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-tech text-[10px] tracking-[0.22em] text-white/50 uppercase">
                CARDBOX DOSSIER // INSPECT
              </span>
              <span className="w-2 h-2 rounded-full bg-[#d8fa00]" />
            </div>
            <CardboxDossier
              char={selectedChar}
              count={selectedCount}
              mindscape={selectedMindscape}
              onOpenFullLive={(c) => {
                playUiClick(820);
                setFullLiveChar(c);
              }}
            />
          </aside>
        </div>
      </div>

      {/* Mobile/Tablet Dossier Popup when tapping a card (< lg) */}
      {mobileInspectChar && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setMobileInspectId(null);
          }}
          className="lg:hidden fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[85vh] overflow-y-auto bg-[#12141c] border-2 border-[#d8fa00] rounded-2xl p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-tech text-xs tracking-widest text-[#d8fa00] uppercase">
                CARDBOX DOSSIER
              </span>
              <button
                type="button"
                onClick={() => setMobileInspectId(null)}
                className="p-1 rounded bg-white/10 hover:bg-[#ff2a55] text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <CardboxDossier
              char={mobileInspectChar}
              count={inventory[mobileInspectChar.id] || 0}
              mindscape={Math.min(6, Math.max(0, (inventory[mobileInspectChar.id] || 0) - 1))}
              onOpenFullLive={(c) => {
                playUiClick(820);
                setFullLiveChar(c);
              }}
            />
          </div>
        </div>
      )}

      {/* Full Live Animation Cinema Modal */}
      {fullLiveChar?.video && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setFullLiveChar(null);
          }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/92 backdrop-blur-md p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full flex flex-col items-center gap-3"
          >
            <div className="w-full flex items-center justify-between px-2">
              <div>
                <span className="font-tech text-xs tracking-[0.2em] text-[#d8fa00] uppercase">
                  LIVE CHARACTER ANIMATION // {fullLiveChar.faction}
                </span>
                <h3 className="font-display italic text-2xl text-white uppercase">
                  {fullLiveChar.name} — {fullLiveChar.codename}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFullLiveChar(null)}
                className="p-2 rounded-lg bg-white/10 hover:bg-[#ff2a55] text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative rounded-2xl overflow-hidden border-2 border-[#d8fa00] bg-black shadow-[0_0_50px_rgba(216,250,0,0.3)]">
              <video
                src={fullLiveChar.video}
                poster={fullLiveChar.image || undefined}
                autoPlay
                loop
                muted
                playsInline
                className="max-h-[78vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Modal Riwayat Signal Search ("SIGNAL HISTORY")
 */
export function HistoryModal({ history, onResetData, onClose }) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[85vh] flex flex-col bg-[#12141c] border-2 border-white/15 rounded-xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#181b26] border-b border-white/10">
          <div className="flex items-center gap-3">
            <History className="w-5 h-5 text-[#d8fa00]" />
            <div>
              <h2 className="font-display italic text-xl text-white uppercase">
                SIGNAL SEARCH HISTORY
              </h2>
              <p className="font-tech text-xs text-white/55">
                MENAMPILKAN {history.length} RIWAYAT TERAKHIR
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                playUiClick(520);
                onResetData();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/15 hover:bg-red-500/30 border border-red-500/40 text-red-300 font-tech text-xs cursor-pointer"
              title="Reset Pity, Inventory & History"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>RESET SAVE</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded bg-white/10 hover:bg-[#ff2a55] text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {history.length === 0 ? (
            <div className="py-16 text-center text-white/50 font-tech text-sm tracking-wider">
              BELUM ADA RIWAYAT SIGNAL SEARCH. COBA LAKUKAN 1x ATAU 10x PULL!
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 font-tech text-[11px] text-white/50 uppercase tracking-wider">
                  <th className="py-2 px-3">RANK</th>
                  <th className="py-2 px-3">SIGNAL / ITEM</th>
                  <th className="py-2 px-3">CHANNEL</th>
                  <th className="py-2 px-3 text-right">WAKTU</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {history.map((h) => {
                  const isS = h.rank === 'S';
                  const isA = h.rank === 'A';
                  return (
                    <tr
                      key={h.id}
                      className={
                        isS
                          ? 'bg-[#ffb800]/10 text-[#ffd56b]'
                          : isA
                            ? 'bg-[#b845ff]/10 text-[#e9d5ff]'
                            : 'text-white/75'
                      }
                    >
                      <td className="py-2.5 px-3 font-display italic">
                        <span
                          className="inline-block px-2 py-0.5 text-xs text-black"
                          style={{ backgroundColor: RANK_META[h.rank].color }}
                        >
                          {h.rank}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-semibold">
                        {h.name}
                        {isS && h.pityAtPull && (
                          <span className="ml-2 text-[11px] font-tech text-[#d8fa00]">
                            (Pity #{h.pityAtPull})
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-tech text-xs text-white/60">
                        {h.bannerName}
                      </td>
                      <td className="py-2.5 px-3 text-right font-tech text-xs text-white/50">
                        {new Date(h.timestamp).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Modal Penjelasan Drop Rate & Sistem Pity ala ZZZ
 */
export function DetailsModal({ banner, pityState, onClose }) {
  const featuredIds = Array.isArray(banner.featuredS)
    ? banner.featuredS
    : banner.featuredS
      ? [banner.featuredS]
      : [];
  const featuredNames =
    featuredIds.length > 0
      ? featuredIds.map((id) => CHARACTER_MAP[id]?.name || id).join(' / ')
      : 'Featured S-Rank';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[#12141c] border-2 border-[#d8fa00]/60 rounded-xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#181b26] border-b border-white/10">
          <div className="flex items-center gap-3">
            <Info className="w-5 h-5 text-[#d8fa00]" />
            <h2 className="font-display italic text-xl text-white uppercase">
              ATURAN SIGNAL SEARCH // {banner.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded bg-white/10 hover:bg-[#ff2a55] text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-sm text-white/85 leading-relaxed">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg bg-[#ffb800]/10 border border-[#ffb800]/40">
              <div className="font-display italic text-xl text-[#ffb800]">0.6%</div>
              <div className="font-tech text-[11px] text-white/70">BASE S-RANK</div>
            </div>
            <div className="p-3 rounded-lg bg-[#b845ff]/10 border border-[#b845ff]/40">
              <div className="font-display italic text-xl text-[#d8b4fe]">9.4%</div>
              <div className="font-tech text-[11px] text-white/70">BASE A-RANK</div>
            </div>
            <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/40">
              <div className="font-display italic text-xl text-cyan-300">90 PULL</div>
              <div className="font-tech text-[11px] text-white/70">HARD PITY S-RANK</div>
            </div>
          </div>

          <ul className="space-y-2 text-xs sm:text-sm list-disc pl-5 text-white/80">
            <li>
              <strong className="text-[#d8fa00]">Soft & Hard Pity (90 Pull):</strong> Peluang dasar
              S-Rank adalah 0.6%. Mulai pull ke-75 peluang naik drastis setiap pull, dan pull ke-90
              menjamin <strong>100% S-Rank</strong>.
            </li>
            <li>
              <strong className="text-[#d8fa00]">Sistem 50/50 Exclusive Channel:</strong> Saat
              mendapatkan S-Rank di banner terbatas, ada 50% peluang mendapat Featured Agent (
              <strong>{featuredNames}</strong>). Jika kalah 50/50 (dapat S-Rank standar), maka S-Rank
              berikutnya <strong>100% dijamin {featuredNames}</strong>!
            </li>
            <li>
              <strong className="text-[#d8fa00]">Jaminan 10 Pull A-Rank:</strong> Setiap maksimal 10
              Signal Search dijamin mendapatkan minimal 1 item <strong>A-Rank atau lebih tinggi</strong>.
            </li>
          </ul>

          <div className="p-3 rounded-lg bg-black/60 border border-white/10 flex items-center justify-between font-tech text-xs">
            <span className="flex items-center gap-2 text-white/75">
              <Award className="w-4 h-4 text-[#d8fa00]" />
              PITY SAAT INI: <strong className="text-white">{pityState.sPity} / 90</strong>
            </span>
            <span className={pityState.guaranteedFeaturedS ? 'text-[#d8fa00] font-bold' : 'text-white/60'}>
              {banner.featuredS
                ? pityState.guaranteedFeaturedS
                  ? 'STATUS: RATE-UP GUARANTEED!'
                  : 'STATUS: 50/50 AKTIF'
                : 'STANDARD POOL'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
