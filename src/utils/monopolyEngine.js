/**
 * Pure Monopoly Game Engine ("Ruby Gets Rich" Edition)
 * - 24-Tile (7x7 Perimeter) Urban-Fantasy Board
 * - 8 Color Districts (Lv.1 Toko -> Lv.2 Gedung -> Lv.3 Landmark + Takeover + 2x Color Monopoly)
 * - Special Tiles: START, Fortuna Casino, Ether Chance, Hollow Detention, Syndicate Tax, Jackpot Vault, Subway Warp
 * - Character Passives, Active Skills, AI Decision Logic, Bankruptcy & Win Conditions
 */

import { CHARACTER_MAP } from '../data/characters';

export const PLAYER_COLORS = ['#d8fa00', '#00d4ff', '#ff2a55', '#b845ff'];

export const DISTRICT_COLORS = {
  amber: { name: 'Rust District', hex: '#f59e0b' },
  cyan: { name: 'Cipher Neon', hex: '#06b6d4' },
  emerald: { name: 'Jade Alley', hex: '#10b981' },
  violet: { name: 'Phantom Plaza', hex: '#a855f7' },
  pink: { name: 'Sakura Pavilion', hex: '#f472b6' },
  blue: { name: 'Astral Spire', hex: '#3b82f6' },
  orange: { name: 'Ironclad Foundry', hex: '#f97316' },
  crimson: { name: 'Fortuna Strip', hex: '#ff2a55' },
};

export const BOARD_TILES = [
  // Bottom Row: Col 7 -> Col 1 (Row 7)
  { id: 0, type: 'START', name: 'START // PAYDAY', short: 'START', desc: 'Gaji +$250 tiap lewat (+$100 ekstra jika berhenti tepat)' },
  { id: 1, type: 'PROPERTY', group: 'amber', name: 'Sixth Street Alley', short: '6TH ST', price: 140, baseRent: 35, upgradeCost: 90 },
  { id: 2, type: 'PROPERTY', group: 'amber', name: 'Random Play Store', short: 'RANDOM', price: 160, baseRent: 42, upgradeCost: 100 },
  { id: 3, type: 'CHANCE', name: 'ETHER CHANCE', short: 'CHANCE', desc: 'Kartu event acak yang bisa mengubah jalannya match!' },
  { id: 4, type: 'PROPERTY', group: 'cyan', name: 'Cipher Exchange', short: 'CIPHER', price: 200, baseRent: 54, upgradeCost: 120 },
  { id: 5, type: 'PROPERTY', group: 'cyan', name: 'Data Hub Terminal', short: 'DATA HUB', price: 220, baseRent: 60, upgradeCost: 130 },

  // Left Col: Row 7 -> Row 1 (Col 1)
  { id: 6, type: 'DETENTION', name: 'HOLLOW DETENTION', short: 'JAIL', desc: 'Tahan 2 giliran kecuali Double, bayar tebusan, atau kartu bebas.' },
  { id: 7, type: 'PROPERTY', group: 'emerald', name: 'Emerald Bar', short: 'EMERALD', price: 240, baseRent: 68, upgradeCost: 140 },
  { id: 8, type: 'PROPERTY', group: 'emerald', name: 'Courier Garage', short: 'GARAGE', price: 260, baseRent: 74, upgradeCost: 150 },
  { id: 9, type: 'CASINO', name: 'FORTUNA CASINO', short: 'CASINO', desc: 'Mini-Game tebak tinggi-rendah untuk melipatgandakan koin!' },
  { id: 10, type: 'PROPERTY', group: 'violet', name: 'Velvet Cafe', short: 'VELVET', price: 280, baseRent: 82, upgradeCost: 165 },
  { id: 11, type: 'PROPERTY', group: 'violet', name: 'Midnight Vault', short: 'MIDNIGHT', price: 300, baseRent: 90, upgradeCost: 175 },

  // Top Row: Col 1 -> Col 7 (Row 1)
  { id: 12, type: 'JACKPOT_VAULT', name: 'JACKPOT VAULT', short: 'VAULT', desc: 'Klaim seluruh uang Pajak yang terkumpul di tengah papan!' },
  { id: 13, type: 'PROPERTY', group: 'pink', name: 'Jade Pavilion', short: 'PAVILION', price: 320, baseRent: 98, upgradeCost: 190 },
  { id: 14, type: 'PROPERTY', group: 'pink', name: 'Blossom Garden', short: 'BLOSSOM', price: 340, baseRent: 106, upgradeCost: 200 },
  { id: 15, type: 'CHANCE', name: 'ETHER CHANCE', short: 'CHANCE', desc: 'Tarik kartu takdir urban & dapatkan kejutan!' },
  { id: 16, type: 'PROPERTY', group: 'blue', name: 'Elysian Throne', short: 'ELYSIAN', price: 360, baseRent: 115, upgradeCost: 215 },
  { id: 17, type: 'PROPERTY', group: 'blue', name: 'Starlight Spire', short: 'STARLIGHT', price: 380, baseRent: 125, upgradeCost: 225 },

  // Right Col: Row 1 -> Row 7 (Col 7)
  { id: 18, type: 'SUBWAY_WARP', name: 'SUBWAY WARP', short: 'WARP', desc: 'Terbang instan ke petak mana pun di papan!' },
  { id: 19, type: 'PROPERTY', group: 'orange', name: 'Ironclad Forge', short: 'FORGE', price: 400, baseRent: 135, upgradeCost: 240 },
  { id: 20, type: 'PROPERTY', group: 'orange', name: 'Abyss Manor', short: 'ABYSS', price: 420, baseRent: 145, upgradeCost: 250 },
  { id: 21, type: 'TAX', name: 'SYNDICATE TAX', short: 'TAX', desc: 'Bayar pajak 12% uang tunai (min $150) masuk ke Jackpot Vault.' },
  { id: 22, type: 'PROPERTY', group: 'crimson', name: 'Golden Casino', short: 'CASINO HQ', price: 460, baseRent: 165, upgradeCost: 270 },
  { id: 23, type: 'PROPERTY', group: 'crimson', name: 'Ruby Penthouse', short: 'PENTHOUSE', price: 520, baseRent: 195, upgradeCost: 300 },
];

/**
 * Mengembalikan koordinat CSS Grid (row 1..7, col 1..7) untuk 24 petak loop searah jarum jam.
 */
export function getTileGridPosition(tileIndex) {
  if (tileIndex <= 6) {
    return { row: 7, col: 7 - tileIndex };
  }
  if (tileIndex <= 12) {
    return { row: 7 - (tileIndex - 6), col: 1 };
  }
  if (tileIndex <= 18) {
    return { row: 1, col: 1 + (tileIndex - 12) };
  }
  return { row: 1 + (tileIndex - 18), col: 7 };
}

/**
 * Orientasi sprite karakter berdasarkan sisi papan yang sedang dilewati.
 */
export function getTileFacingDirection(tileIndex) {
  if (tileIndex >= 0 && tileIndex < 6) return 'left';
  if (tileIndex >= 6 && tileIndex < 12) return 'back';
  if (tileIndex >= 12 && tileIndex < 18) return 'right';
  return 'front';
}

export const CHANCE_CARDS = [
  {
    id: 'grant',
    title: 'FORTUNA GRANT',
    desc: 'Syndicate mencairkan dana segar! Terima +$300 langsung ke kasmu.',
    kind: 'positive',
    effect: 'CASH',
    amount: 300,
  },
  {
    id: 'shield',
    title: 'VIP RENT SHIELD',
    desc: 'Bebas biaya sewa 1 kali saat menginjak distrik mahal milik lawan!',
    kind: 'positive',
    effect: 'SHIELD',
  },
  {
    id: 'upgrade-coupon',
    title: 'FREE RENOVATION',
    desc: 'Naikkan 1 level bangunan propertimu yang paling murah secara gratis!',
    kind: 'positive',
    effect: 'FREE_UPGRADE',
  },
  {
    id: 'warp-vault',
    title: 'VAULT EXPRESS',
    desc: 'Portal Ether terbuka! Terbang langsung ke petak JACKPOT VAULT.',
    kind: 'positive',
    effect: 'GOTO',
    targetTile: 12,
  },
  {
    id: 'audit',
    title: 'SYNDICATE AUDIT',
    desc: 'Denda administrasi -$180 disetorkan ke dalam Jackpot Vault Pool.',
    kind: 'negative',
    effect: 'TAX_TO_VAULT',
    amount: 180,
  },
  {
    id: 'blackout',
    title: 'GRID BLACKOUT',
    desc: 'Listrik distrik terganggu! Kamu kehilangan -$140 untuk perbaikan darurat.',
    kind: 'negative',
    effect: 'TAX_TO_VAULT',
    amount: 140,
  },
  {
    id: 'payday-advance',
    title: 'PAYDAY ADVANCE',
    desc: 'Maju langsung ke petak START // PAYDAY dan klaim gaji putaran!',
    kind: 'positive',
    effect: 'GOTO',
    targetTile: 0,
  },
  {
    id: 'detention-warrant',
    title: 'HOLLOW RAID',
    desc: 'Terjaring razia sektor! Masuk ke Hollow Detention (atau tahan dengan pasif).',
    kind: 'negative',
    effect: 'GOTO_JAIL',
  },
];

export const COMPLETED_PLAYABLE_AGENT_IDS = [
  'black-shark',
  'rize',
  'maomao',
  'soul-king',
  'milanomochi',
];

export function createInitialGameState({
  humanCharId,
  aiCount = 2,
  maxTurns = 20,
  speed = 'normal',
  seats = null,
  isMabar = false,
  roomCode = null,
}) {
  const allAgentIds = Object.values(CHARACTER_MAP)
    .filter((c) => c.type === 'AGENT')
    .map((c) => c.id);

  let roster;
  if (Array.isArray(seats) && seats.length >= 2) {
    roster = seats.slice(0, 4).map((seat, idx) => ({
      id: `p${idx}`,
      peerId: seat.peerId || null,
      nickname: seat.nickname || CHARACTER_MAP[seat.charId]?.name || `Player ${idx + 1}`,
      charId: CHARACTER_MAP[seat.charId] ? seat.charId : COMPLETED_PLAYABLE_AGENT_IDS[idx % COMPLETED_PLAYABLE_AGENT_IDS.length],
      isAI: Boolean(seat.isAI),
      isHost: Boolean(seat.isHost),
    }));
  } else {
    const validHumanId = CHARACTER_MAP[humanCharId] ? humanCharId : 'black-shark';
    const preferredPool = COMPLETED_PLAYABLE_AGENT_IDS.filter(
      (id) => id !== validHumanId && allAgentIds.includes(id)
    );
    const aiIds = preferredPool.slice(0, Math.max(1, Math.min(3, aiCount)));
    roster = [
      { id: 'p0', peerId: 'local', nickname: CHARACTER_MAP[validHumanId]?.name || 'YOU', charId: validHumanId, isAI: false, isHost: true },
      ...aiIds.map((cid, idx) => ({
        id: `p${idx + 1}`,
        peerId: null,
        nickname: `${CHARACTER_MAP[cid]?.name || 'BOT'} (AI)`,
        charId: cid,
        isAI: true,
        isHost: false,
      })),
    ];
  }

  const players = roster.map((entry, idx) => {
    const char = CHARACTER_MAP[entry.charId];
    return {
      id: entry.id,
      peerId: entry.peerId || null,
      nickname: entry.nickname || char.name,
      charId: entry.charId,
      name: entry.nickname || char.name,
      isAI: entry.isAI,
      isHost: Boolean(entry.isHost),
      color: PLAYER_COLORS[idx],
      tile: 0,
      cash: 1500,
      jailTurns: 0,
      shields: 0,
      immunityUsed: false,
      doubleRentTurns: 0,
      skillCooldown: 0,
      bankrupt: false,
      emotion: 'normal',
      bubble: entry.isAI ? 'Siap menguasai kota!' : 'Ayo kuasai semua distrik!',
    };
  });

  return {
    turn: 1,
    maxTurns,
    speed,
    isMabar,
    roomCode,
    currentPlayerIndex: 0,
    vaultPool: 300,
    // properties[tileId] = { ownerId, level: 1 | 2 | 3 }
    properties: {},
    players,
    logs: [
      {
        id: `init-${Date.now()}`,
        text: `${isMabar ? `[ROOM ${roomCode}] ` : ''}Match dimulai! ${players.map((p) => p.name).join(' vs ')} — Target ${maxTurns} Turn / Triple Monopoly / Last Standing.`,
        tone: 'info',
      },
    ],
    winner: null,
    winReason: null,
  };
}

export function getPlayerColorMonopolies(properties, playerId) {
  const ownedGroups = {};
  BOARD_TILES.forEach((tile) => {
    if (tile.type !== 'PROPERTY') return;
    if (!ownedGroups[tile.group]) ownedGroups[tile.group] = { total: 0, mine: 0 };
    ownedGroups[tile.group].total += 1;
    if (properties[tile.id]?.ownerId === playerId) {
      ownedGroups[tile.group].mine += 1;
    }
  });

  return Object.entries(ownedGroups)
    .filter(([, counts]) => counts.total > 0 && counts.mine === counts.total)
    .map(([group]) => group);
}

export function calculatePropertyBuyPrice(tile) {
  return Math.round(tile.price);
}

export function calculatePropertyUpgradeCost(tile) {
  return Math.round(tile.upgradeCost);
}

export function calculateTakeoverCost(tile, propState, ownerPlayer, buyerPlayer) {
  const invested = tile.price + (propState.level - 1) * tile.upgradeCost;
  let mult = 1.5;
  if (buyerPlayer?.charId === 'rize') mult -= 0.2;
  return Math.round(invested * mult);
}

export function calculatePropertyRent(tile, propState, ownerPlayer, _payerPlayer, properties) {
  if (!propState || !ownerPlayer) return 0;
  const levelMult = propState.level === 3 ? 3.2 : propState.level === 2 ? 1.9 : 1;
  const completedGroups = getPlayerColorMonopolies(properties, ownerPlayer.id);
  const monopolyMult = completedGroups.includes(tile.group) ? 2 : 1;
  const buffMult = ownerPlayer.doubleRentTurns > 0 ? 2 : 1;
  const ownerPassive = ownerPlayer.charId === 'black-shark' ? 1.25 : 1;

  return Math.round(tile.baseRent * levelMult * monopolyMult * buffMult * ownerPassive);
}

export function calculatePlayerNetWorth(player, properties) {
  if (player.bankrupt) return 0;
  let propValue = 0;
  Object.entries(properties).forEach(([tileId, prop]) => {
    if (prop.ownerId === player.id) {
      const tile = BOARD_TILES[Number(tileId)];
      if (tile) {
        propValue += tile.price + (prop.level - 1) * tile.upgradeCost;
      }
    }
  });
  return player.cash + propValue;
}

/**
 * Menyelesaikan pembayaran. Jika uang tunai kurang, otomatis menjual properti
 * milik pembayar (50% nilai) sebelum dinyatakan bangkrut.
 */
export function resolvePayment(state, payerId, receiverIdOrVault, amount) {
  const players = state.players.map((p) => ({ ...p }));
  const properties = { ...state.properties };
  let vaultPool = state.vaultPool;
  const payer = players.find((p) => p.id === payerId);
  if (!payer || payer.bankrupt) return { state, paidAmount: 0, wentBankrupt: false };

  let soldNotes = [];
  if (payer.cash < amount) {
    // Jual properti dari termurah hingga cukup
    const myPropEntries = Object.entries(properties)
      .filter(([, prop]) => prop.ownerId === payer.id)
      .sort(([aId], [bId]) => (BOARD_TILES[Number(aId)]?.price || 0) - (BOARD_TILES[Number(bId)]?.price || 0));

    for (const [tileId, prop] of myPropEntries) {
      if (payer.cash >= amount) break;
      const tile = BOARD_TILES[Number(tileId)];
      const refund = Math.round(((tile?.price || 150) + (prop.level - 1) * (tile?.upgradeCost || 80)) * 0.6);
      payer.cash += refund;
      delete properties[tileId];
      soldNotes.push(`${tile?.short} (+$${refund})`);
    }
  }

  let paidAmount = amount;
  let wentBankrupt = false;
  if (payer.cash < amount) {
    paidAmount = Math.max(0, payer.cash);
    payer.cash = 0;
    payer.bankrupt = true;
    payer.emotion = 'sad';
    payer.bubble = 'Bangkrut...';
    wentBankrupt = true;
  } else {
    payer.cash -= amount;
  }

  if (receiverIdOrVault === 'VAULT') {
    vaultPool += paidAmount;
  } else if (receiverIdOrVault && receiverIdOrVault !== 'BANK') {
    const receiver = players.find((p) => p.id === receiverIdOrVault);
    if (receiver && !receiver.bankrupt) {
      receiver.cash += paidAmount;
      receiver.emotion = 'happy';
      receiver.bubble = `+$${paidAmount} sewa masuk!`;
    }
  }

  const nextLogs = [...state.logs];
  if (soldNotes.length > 0) {
    nextLogs.unshift({
      id: `sell-${Date.now()}-${Math.random()}`,
      text: `${payer.name} menjual aset darurat: ${soldNotes.join(', ')}.`,
      tone: 'warn',
    });
  }
  if (wentBankrupt) {
    nextLogs.unshift({
      id: `bankrupt-${Date.now()}`,
      text: `${payer.name} dinyatakan BANGKRUT dan keluar dari papan!`,
      tone: 'danger',
    });
  }

  return {
    state: {
      ...state,
      players,
      properties,
      vaultPool,
      logs: nextLogs.slice(0, 60),
    },
    paidAmount,
    wentBankrupt,
  };
}

/**
 * Mengeksekusi Active Skill karakter pada giliran saat ini.
 */
export function executeActiveSkill(state, playerId) {
  const playerIdx = state.players.findIndex((p) => p.id === playerId);
  if (playerIdx === -1) return { state, triggered: false };

  const targetPlayer = state.players[playerIdx];
  const char = CHARACTER_MAP[targetPlayer.charId];
  const skill = char?.monopolySkill;
  if (!skill || targetPlayer.skillCooldown > 0) return { state, triggered: false };

  const players = state.players.map((p) => ({ ...p }));
  const properties = { ...state.properties };
  let vaultPool = state.vaultPool;
  const me = players[playerIdx];
  me.skillCooldown = skill.cooldown;
  me.emotion = 'wink';

  let logMsg = `${me.name} mengaktifkan Skill [${skill.activeName}]!`;

  switch (skill.effectType) {
    case 'SIPHON_AND_SURGE': {
      let totalTaken = 0;
      players.forEach((other) => {
        if (other.id !== me.id && !other.bankrupt) {
          const take = Math.min(other.cash, 160);
          other.cash -= take;
          totalTaken += take;
          other.emotion = 'surprised';
          other.bubble = `-$${take} digigit Black Shark!`;
        }
      });
      me.cash += totalTaken;
      me.doubleRentTurns = Math.max(me.doubleRentTurns, 1);
      me.bubble = `+$${totalTaken} & Sewa 2x!`;
      logMsg += ` Menarik total $${totalTaken} dari lawan + Sewa 2x!`;
      break;
    }
    case 'SABOTAGE_DOWNGRADE': {
      const enemyProps = Object.entries(properties)
        .filter(([, p]) => p.ownerId !== me.id && p.level > 1)
        .sort(([, a], [, b]) => b.level - a.level);
      if (enemyProps.length > 0) {
        const [tId, prop] = enemyProps[0];
        properties[tId] = { ...prop, level: prop.level - 1 };
        const tile = BOARD_TILES[Number(tId)];
        me.cash += 120;
        me.bubble = `Boom! ${tile.short} turun level!`;
        logMsg += ` Bangunan ${tile.name} turun ke Lv.${prop.level - 1}!`;
      } else {
        me.cash += 220;
        me.bubble = 'Tidak ada gedung lawan, dapat +$220!';
        logMsg += ' Mendapat bonus kompensasi +$220!';
      }
      break;
    }
    case 'FREE_UPGRADE': {
      const myUpgradable = Object.entries(properties)
        .filter(([, p]) => p.ownerId === me.id && p.level < 3)
        .sort(([, a], [, b]) => a.level - b.level);
      if (myUpgradable.length > 0) {
        const [tId, prop] = myUpgradable[0];
        properties[tId] = { ...prop, level: prop.level + 1 };
        const tile = BOARD_TILES[Number(tId)];
        me.bubble = `${tile.short} naik ke Lv.${prop.level + 1}!`;
        logMsg += ` ${tile.name} di-upgrade gratis ke Lv.${prop.level + 1}!`;
      } else {
        me.cash += 260;
        me.bubble = 'Sihir mana +$260!';
        logMsg += ' Mendapat +$260 bonus mana!';
      }
      break;
    }
    case 'SHIELD_AND_HEAL': {
      me.shields += 1;
      me.cash += 220;
      me.bubble = 'Perisai Aktif & +$220!';
      logMsg += ' Memasang 1x Rent Shield & menerima +$220!';
      break;
    }
    case 'DOUBLE_RENT_BUFF': {
      me.doubleRentTurns = 2;
      me.cash += 150;
      me.bubble = 'Dekrit Raja: Sewa 2x Lipat!';
      logMsg += ' Sewa seluruh distrik milikmu menjadi 2x lipat selama 2 giliran!';
      break;
    }
    case 'DRAIN_RICHEST': {
      const rivals = players.filter((p) => p.id !== me.id && !p.bankrupt).sort((a, b) => b.cash - a.cash);
      if (rivals.length > 0) {
        const take = Math.min(rivals[0].cash, 220);
        rivals[0].cash -= take;
        rivals[0].emotion = 'angry';
        rivals[0].bubble = `Diretas -$${take}!`;
        me.cash += take;
        me.bubble = `Hack berhasil +$${take}!`;
        logMsg += ` Meretas $${take} dari ${rivals[0].name}!`;
      }
      break;
    }
    case 'VAULT_SIPHON': {
      const take = Math.max(150, Math.round(vaultPool * 0.5));
      vaultPool = Math.max(100, vaultPool - take);
      me.cash += take;
      me.shields += 1;
      me.bubble = `Ambil $${take} dari Vault!`;
      logMsg += ` Mengambil $${take} dari Jackpot Vault & memasang Rent Shield!`;
      break;
    }
    case 'DASH_FORWARD': {
      const nextTile = (me.tile + 4) % BOARD_TILES.length;
      if (nextTile < me.tile) me.cash += 250;
      me.tile = nextTile;
      me.cash += 100;
      me.bubble = 'Nitro Dash +4 Petak!';
      logMsg += ` Melesat 4 petak ke ${BOARD_TILES[nextTile].name}!`;
      break;
    }
    case 'CASH_BURST':
    default: {
      me.cash += 280;
      me.bubble = 'Jackpot Kas +$280!';
      logMsg += ' Mendapat suntikan dana cepat +$280!';
      break;
    }
  }

  return {
    triggered: true,
    char,
    skill,
    state: {
      ...state,
      players,
      properties,
      vaultPool,
      logs: [{ id: `skill-${Date.now()}`, text: logMsg, tone: 'skill' }, ...state.logs].slice(0, 60),
    },
  };
}

/**
 * Keputusan pintar AI saat mendarat di petak properti.
 */
export function decideAiPropertyAction(state, aiPlayer, tile) {
  const prop = state.properties[tile.id];
  if (!prop) {
    const cost = calculatePropertyBuyPrice(tile, aiPlayer);
    // Beli jika menyisakan cadangan minimal $180
    return aiPlayer.cash - cost >= 180 ? 'BUY' : 'SKIP';
  }
  if (prop.ownerId === aiPlayer.id && prop.level < 3) {
    const upCost = calculatePropertyUpgradeCost(tile, aiPlayer);
    return aiPlayer.cash - upCost >= 220 ? 'UPGRADE' : 'SKIP';
  }
  if (prop.ownerId !== aiPlayer.id && prop.level < 3) {
    const owner = state.players.find((p) => p.id === prop.ownerId);
    const takeCost = calculateTakeoverCost(tile, prop, owner, aiPlayer);
    if (aiPlayer.cash - takeCost >= 360) {
      return 'TAKEOVER';
    }
  }
  return 'SKIP';
}

/**
 * Mengecek 3 kondisi kemenangan:
 * 1) Last Player Standing (lawan bangkrut semua)
 * 2) Triple Color Monopoly (3 set warna lengkap)
 * 3) Batas Turn Tercapai (Net Worth tertinggi menang)
 */
export function checkWinCondition(state) {
  const alive = state.players.filter((p) => !p.bankrupt);
  if (alive.length === 1) {
    return { winner: alive[0], reason: 'BANKRUPTCY ELIMINATION (Semua lawan bangkrut!)' };
  }

  for (const p of alive) {
    const groups = getPlayerColorMonopolies(state.properties, p.id);
    if (groups.length >= 3) {
      return { winner: p, reason: 'TRIPLE COLOR MONOPOLY (Menguasai 3 Distrik Penuh!)' };
    }
  }

  if (state.turn > state.maxTurns) {
    const sorted = [...alive].sort(
      (a, b) =>
        calculatePlayerNetWorth(b, state.properties) - calculatePlayerNetWorth(a, state.properties)
    );
    return { winner: sorted[0], reason: `BATAS ${state.maxTurns} TURN TERCAPAI (Kekayaan Tertinggi!)` };
  }

  return null;
}

/**
 * Menghitung hadiah Gacha nyata (Ruby Chips & Master Tapes) setelah match selesai.
 */
export function calculateMatchGachaRewards(state, winner, targetPlayerId = null) {
  const human = targetPlayerId
    ? state.players.find((p) => p.id === targetPlayerId) || state.players[0]
    : state.players[0];
  const isHumanWinner = winner?.id === human?.id;
  const netWorth = human ? calculatePlayerNetWorth(human, state.properties) : 0;

  if (isHumanWinner) {
    const chips = Math.min(2400, 960 + Math.round(netWorth * 0.15));
    const tapes = 5;
    return { isHumanWinner: true, chips, tapes, netWorth };
  }

  const chips = Math.min(800, 320 + Math.round(netWorth * 0.08));
  const tapes = 2;
  return { isHumanWinner: false, chips, tapes, netWorth };
}

// === 2.5D ISOMETRIC PROJECTION HELPERS ===

export const ISO_STAGE = {
  width: 860,
  height: 520,
  centerX: 430,
  originY: 74,
  halfW: 57,
  halfH: 30,
  slabDepth: 15,
};

/**
 * Mengubah index petak 0..23 menjadi koordinat titik tengah permukaan atas berlian isometrik (x, y)
 * dan kedalaman depth (gx + gy) untuk painter's algorithm z-sorting.
 */
export function getTileIsoCoords(tileIndex) {
  const { row, col } = getTileGridPosition(tileIndex);
  const gx = col - 1;
  const gy = row - 1;
  const x = ISO_STAGE.centerX + (gx - gy) * ISO_STAGE.halfW;
  const y = ISO_STAGE.originY + (gx + gy) * ISO_STAGE.halfH;
  return { gx, gy, x, y, depth: gx + gy };
}

/**
 * Orientasi 4 arah isometrik sesuai belokan sisi berlian papan:
 * 0..5 (bawah-kiri menuju kiri-tengah): 'left'
 * 6..11 (kiri-tengah menuju atas-tengah): 'back'
 * 12..17 (atas-tengah menuju kanan-tengah): 'right'
 * 18..23 (kanan-tengah menuju bawah-tengah): 'front'
 */
export function getIsometricDirection(tileIndex) {
  if (tileIndex >= 0 && tileIndex < 6) return 'left';
  if (tileIndex >= 6 && tileIndex < 12) return 'back';
  if (tileIndex >= 12 && tileIndex < 18) return 'right';
  return 'front';
}
