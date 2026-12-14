import React, { useState } from 'react';
import { Building2, Coins, Crown, Dices, Lock, Sparkles, Trophy } from 'lucide-react';
import { CHARACTER_MAP } from '../../data/characters';
import { DISTRICT_COLORS } from '../../utils/monopolyEngine';
import { ExpressionAvatar } from './BoardCharacterSprite';

/**
 * Modal Aksi Gameplay Monopoly:
 * - Beli / Upgrade / Takeover Properti
 * - Mini-game Fortuna Casino
 * - Kartu Ether Chance
 * - Penjara (Hollow Detention)
 * - Game Over + Klaim Hadiah Gacha (Ruby Chips & Master Tapes)
 */
export default function ActionModal({
  modal,
  players,
  onAction,
}) {
  const [casinoResult, setCasinoResult] = useState(null);

  if (!modal) return null;

  // 1. PROPERTY ACTION MODAL
  if (modal.type === 'PROPERTY') {
    const { tile, mode, cost, currentLevel, ownerId, rentPreview, player } = modal;
    const district = DISTRICT_COLORS[tile.group];
    const owner = ownerId ? players.find((p) => p.id === ownerId) : null;
    const canAfford = player.cash >= cost;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
        <div className="w-full max-w-md bg-[#141722] border-2 border-[#d8fa00] rounded-2xl overflow-hidden shadow-2xl">
          <div
            className="px-5 py-3 flex items-center justify-between"
            style={{ backgroundColor: district?.hex || '#d8fa00' }}
          >
            <span className="font-tech font-bold text-xs tracking-widest text-black uppercase">
              {district?.name || 'DISTRIK'} // {mode}
            </span>
            <span className="font-display italic text-sm text-black">
              {currentLevel === 0 ? 'LAHAN KOSONG' : `LV.${currentLevel}`}
            </span>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center gap-3">
              <ExpressionAvatar
                character={CHARACTER_MAP[player.charId]}
                emotion="thinking"
                playerColor={player.color}
              />
              <div>
                <h3 className="font-display italic text-2xl text-white uppercase leading-tight">
                  {tile.name}
                </h3>
                <p className="font-tech text-xs text-white/65">
                  {mode === 'BUY'
                    ? 'Lahan belum dimiliki. Beli untuk menarik uang sewa dari lawan!'
                    : mode === 'UPGRADE'
                      ? currentLevel === 2
                        ? 'Upgrade ke Lv.3 LANDMARK untuk sewa maksimal & kebal Takeover!'
                        : 'Upgrade bangunan ke Lv.2 Gedung untuk menaikkan tarif sewa!'
                      : `Akuisisi paksa (Takeover) properti milik ${owner?.name}!`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="font-tech text-[10px] text-white/55 uppercase">BIAYA {mode}</div>
                <div className="mt-1 font-display italic text-2xl text-[#d8fa00]">${cost}</div>
              </div>
              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="font-tech text-[10px] text-white/55 uppercase">ESTIMASI SEWA</div>
                <div className="mt-1 font-display italic text-2xl text-cyan-300">${rentPreview}</div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => onAction({ decision: 'SKIP' })}
                className="px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-tech font-bold text-xs uppercase cursor-pointer"
              >
                LEWATI
              </button>
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => onAction({ decision: mode })}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-display italic text-sm uppercase transition-all cursor-pointer ${
                  canAfford
                    ? 'bg-[#d8fa00] hover:bg-white text-black shadow-[0_0_20px_rgba(216,250,0,0.4)]'
                    : 'bg-white/10 text-white/35 cursor-not-allowed'
                }`}
              >
                {currentLevel === 2 && mode === 'UPGRADE' ? (
                  <Crown className="w-4 h-4" />
                ) : (
                  <Building2 className="w-4 h-4" />
                )}
                <span>
                  {canAfford ? `${mode} ($${cost})` : 'KAS TIDAK CUKUP'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. FORTUNA CASINO MINI-GAME
  if (modal.type === 'CASINO') {
    const { player } = modal;
    const bet = 150;
    const canBet = player.cash >= bet;

    const handleRollCasino = (guess) => {
      const dice = Math.floor(Math.random() * 6) + 1;
      const win = (guess === 'HIGH' && dice >= 4) || (guess === 'LOW' && dice <= 3);
      setCasinoResult({ dice, win, guess });
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
        <div className="w-full max-w-md bg-[#141722] border-2 border-pink-400 rounded-2xl p-6 shadow-[0_0_40px_rgba(244,114,182,0.3)] text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/20 border border-pink-400/60 text-pink-300 font-tech text-xs uppercase">
            <Dices className="w-4 h-4" />
            <span>FORTUNA CASINO // HIGH-LOW</span>
          </div>

          <h3 className="font-display italic text-2xl text-white uppercase">
            TARUHAN DADU KILAT ($150)
          </h3>
          <p className="text-xs text-white/75">
            Tebak angka dadu (1-3 = LOW, 4-6 = HIGH). Jika tepat, menangkan <strong>+$320</strong>!
          </p>

          {!casinoResult ? (
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={!canBet}
                onClick={() => handleRollCasino('LOW')}
                className="py-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-400 hover:text-black border border-cyan-400 text-cyan-200 font-display italic text-base cursor-pointer disabled:opacity-35"
              >
                LOW (1 - 3)
              </button>
              <button
                type="button"
                disabled={!canBet}
                onClick={() => handleRollCasino('HIGH')}
                className="py-3 rounded-xl bg-pink-500/20 hover:bg-pink-400 hover:text-black border border-pink-400 text-pink-200 font-display italic text-base cursor-pointer disabled:opacity-35"
              >
                HIGH (4 - 6)
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-black/60 border border-white/15 space-y-2">
              <div className="font-display italic text-4xl text-[#d8fa00]">
                DADU: {casinoResult.dice}
              </div>
              <div
                className={`font-tech font-bold text-sm ${
                  casinoResult.win ? 'text-green-400' : 'text-red-400'
                }`}
              >
                {casinoResult.win
                  ? 'JACKPOT! KAMU MENANG +$320 (NET +$170)!'
                  : 'MELESET! KEHILANGAN -$150.'}
              </div>
            </div>
          )}

          <div className="pt-2 flex justify-center">
            {!casinoResult ? (
              <button
                type="button"
                onClick={() => onAction({ decision: 'SKIP' })}
                className="px-5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-tech text-xs uppercase cursor-pointer"
              >
                TIDAK MAIN
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const res = casinoResult;
                  setCasinoResult(null);
                  onAction({ decision: 'RESOLVE_CASINO', win: res.win, bet });
                }}
                className="px-7 py-2.5 rounded-lg bg-[#d8fa00] text-black font-display italic text-sm uppercase cursor-pointer"
              >
                LANJUTKAN
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. ETHER CHANCE CARD
  if (modal.type === 'CHANCE') {
    const { card } = modal;
    const isGood = card.kind === 'positive';
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
        <div
          className={`w-full max-w-md bg-[#141722] border-2 rounded-2xl p-6 text-center space-y-4 shadow-2xl ${
            isGood ? 'border-[#d8fa00]' : 'border-[#ff2a55]'
          }`}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/50 text-purple-200 font-tech text-xs uppercase">
            <Sparkles className="w-4 h-4" />
            <span>ETHER CHANCE CARD</span>
          </div>

          <h3 className="font-display italic text-2xl text-white uppercase">{card.title}</h3>
          <p className="text-sm text-white/80 leading-relaxed">{card.desc}</p>

          <button
            type="button"
            onClick={() => onAction({ decision: 'APPLY_CARD' })}
            className="w-full py-2.5 rounded-lg bg-[#d8fa00] hover:bg-white text-black font-display italic text-sm uppercase cursor-pointer"
          >
            TERAPKAN EFEK
          </button>
        </div>
      </div>
    );
  }

  // 4. HOLLOW DETENTION (JAIL) MODAL
  if (modal.type === 'JAIL') {
    const { player, bailCost } = modal;
    const canBail = player.cash >= bailCost;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
        <div className="w-full max-w-md bg-[#141722] border-2 border-red-500 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/20 border border-red-400/60 text-red-300 font-tech text-xs uppercase">
            <Lock className="w-4 h-4" />
            <span>HOLLOW DETENTION ({player.jailTurns} TURN)</span>
          </div>

          <h3 className="font-display italic text-2xl text-white uppercase">
            TERTAHAN DI SEKTOR JAIL
          </h3>
          <p className="text-xs text-white/75">
            Coba lempar dadu kembar (Double) untuk bebas gratis, atau bayar tebusan{' '}
            <strong>${bailCost}</strong> agar langsung jalan!
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => onAction({ decision: 'ROLL_DOUBLE' })}
              className="py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-display italic text-sm cursor-pointer"
            >
              COBA DOUBLE
            </button>
            <button
              type="button"
              disabled={!canBail}
              onClick={() => onAction({ decision: 'PAY_BAIL' })}
              className="py-2.5 rounded-xl bg-[#d8fa00] hover:bg-white text-black font-display italic text-sm cursor-pointer disabled:opacity-35"
            >
              TEBUS (${bailCost})
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 5. GAME OVER & CLAIM GACHA REWARDS
  if (modal.type === 'GAME_OVER') {
    const { winner, reason, rewards } = modal;
    const winChar = CHARACTER_MAP[winner.charId];
    return (
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
        <div className="w-full max-w-lg bg-[#141722] border-2 border-[#d8fa00] rounded-2xl p-6 text-center space-y-5 shadow-[0_0_60px_rgba(216,250,0,0.3)]">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-[#ffb800]/20 border border-[#ffb800] text-[#ffb800] font-tech font-bold text-xs uppercase">
            <Trophy className="w-4 h-4" />
            <span>{rewards.isHumanWinner ? 'VICTORY // CHAMPION' : 'MATCH SELESAI'}</span>
          </div>

          <div className="flex flex-col items-center gap-3">
            <ExpressionAvatar
              character={winChar}
              emotion={rewards.isHumanWinner ? 'happy' : 'wink'}
              playerColor={winner.color}
              className="w-24 h-24"
            />
            <div>
              <h2 className="font-display italic text-3xl text-white uppercase">
                {winner.name} MENANG!
              </h2>
              <p className="mt-1 font-tech text-xs text-white/70">{reason}</p>
            </div>
          </div>

          {/* Gacha Rewards Earned */}
          <div className="p-4 rounded-xl bg-black/60 border border-[#d8fa00]/40 space-y-2">
            <div className="font-tech text-[11px] tracking-[0.2em] text-[#d8fa00] uppercase">
              HADIAH MASUK KE SALDO GACHA
            </div>
            <div className="flex items-center justify-center gap-6">
              <div className="flex items-center gap-2">
                <Coins className="w-5 h-5 text-[#d8fa00]" />
                <span className="font-display italic text-2xl text-white">+{rewards.chips}</span>
                <span className="font-tech text-xs text-white/60">CHIPS</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#ff2a55]" />
                <span className="font-display italic text-2xl text-white">+{rewards.tapes}</span>
                <span className="font-tech text-xs text-white/60">TAPES</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onAction({ decision: 'PLAY_AGAIN' })}
              className="px-6 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-display italic text-sm uppercase cursor-pointer"
            >
              MAIN LAGI
            </button>
            <button
              type="button"
              onClick={() => onAction({ decision: 'BACK_TO_GACHA' })}
              className="px-7 py-2.5 rounded-xl bg-[#d8fa00] hover:bg-white text-black font-display italic text-sm uppercase cursor-pointer shadow-[0_0_20px_rgba(216,250,0,0.45)]"
            >
              KLAIM &amp; KE GACHA
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
