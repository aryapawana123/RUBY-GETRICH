import { CHARACTER_MAP } from '../data/characters';

/**
 * Menghitung probabilitas S-Rank sesuai aturan Zenless Zone Zero Signal Search:
 * - Pull 1..74: Base 0.6% (0.006)
 * - Pull 75..89: Soft pity (+6% per pull setelah 74)
 * - Pull 90: Hard pity 100% (1.0)
 */
export function getSRankProbability(currentSPity) {
  const nextPull = currentSPity + 1;
  if (nextPull >= 90) return 1.0;
  if (nextPull >= 75) {
    return Math.min(1.0, 0.006 + (nextPull - 74) * 0.06);
  }
  return 0.006;
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Menjalankan 1x atau 10x Signal Search dan mengembalikan hasil pull + state terbaru.
 *
 * @param {object} banner - Objek banner dari src/data/characters.js
 * @param {number} count - 1 atau 10
 * @param {object} state - State pity & inventory saat ini
 * @param {object} options - { forceSRank?: boolean }
 */
export function executeSignalSearch(banner, count, state, options = {}) {
  const bannerId = banner.id;
  const currentBannerPity = state.pity?.[bannerId] || {
    sPity: 0,
    aPity: 0,
    guaranteedFeaturedS: false,
    guaranteedFeaturedA: false,
  };

  let sPity = currentBannerPity.sPity;
  let aPity = currentBannerPity.aPity;
  let guaranteedFeaturedS = Boolean(currentBannerPity.guaranteedFeaturedS);
  let guaranteedFeaturedA = Boolean(currentBannerPity.guaranteedFeaturedA);

  const inventory = { ...(state.inventory || {}) };
  const pullResults = [];
  const newHistoryEntries = [];

  // Jika mode Demo Force S-Rank aktif, pilih satu slot acak untuk memaksa S-Rank
  const forcedSlot = options.forceSRank ? Math.floor(Math.random() * count) : -1;
  const featuredList = Array.isArray(banner.featuredS)
    ? banner.featuredS
    : banner.featuredS
      ? [banner.featuredS]
      : [];

  const pickFeaturedS = () => {
    if (options.preferredFeaturedS && featuredList.includes(options.preferredFeaturedS)) {
      return options.preferredFeaturedS;
    }
    return pickRandom(featuredList);
  };

  for (let i = 0; i < count; i++) {
    const sProb = getSRankProbability(sPity);
    const roll = Math.random();
    let rank = 'B';

    if (i === forcedSlot || roll < sProb) {
      rank = 'S';
    } else if (aPity + 1 >= 10 || roll < sProb + 0.094) {
      rank = 'A';
    }

    let itemId;
    let pityUsed = 0;
    let isFakeOut = false;

    if (rank === 'S') {
      pityUsed = sPity + 1;
      sPity = 0;
      aPity = 0; // S-Rank mereset counter A-Rank di UI / mencegah penumpukan

      // Peluang efek dramatis "Fake-Out" (TV nyala ungu lalu nge-glitch jadi Emas Pelangi!)
      isFakeOut = options.forceSRank ? Math.random() < 0.65 : Math.random() < 0.35;

      if (featuredList.length > 0) {
        if (options.forceSRank || guaranteedFeaturedS || Math.random() < 0.5) {
          itemId = pickFeaturedS();
          guaranteedFeaturedS = false;
        } else {
          itemId = pickRandom(banner.standardS);
          guaranteedFeaturedS = true;
        }
      } else {
        itemId = pickRandom(banner.standardS);
      }
    } else if (rank === 'A') {
      sPity += 1;
      aPity = 0;

      if (banner.rateUpA && banner.rateUpA.length > 0) {
        if (guaranteedFeaturedA || Math.random() < 0.5) {
          itemId = pickRandom(banner.rateUpA);
          guaranteedFeaturedA = false;
        } else {
          const offBannerA = banner.standardA.filter((id) => !banner.rateUpA.includes(id));
          itemId = offBannerA.length > 0 ? pickRandom(offBannerA) : pickRandom(banner.standardA);
          guaranteedFeaturedA = true;
        }
      } else {
        itemId = pickRandom(banner.standardA);
      }
    } else {
      sPity += 1;
      aPity += 1;
      itemId = pickRandom(banner.poolB);
    }

    const item = CHARACTER_MAP[itemId];
    const prevCount = inventory[itemId] || 0;
    const isNew = prevCount === 0;
    inventory[itemId] = prevCount + 1;
    const mindscapeLevel = Math.min(6, Math.max(0, inventory[itemId] - 1));

    const resultEntry = {
      uid: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
      slotIndex: i,
      item,
      rank,
      isNew,
      countOwned: inventory[itemId],
      mindscapeLevel,
      pityAtPull: rank === 'S' ? pityUsed : sPity,
      isFakeOut,
    };

    pullResults.push(resultEntry);

    newHistoryEntries.unshift({
      id: resultEntry.uid,
      itemId: item.id,
      name: item.name,
      rank: item.rank,
      type: item.type,
      bannerName: banner.name,
      pityAtPull: rank === 'S' ? pityUsed : null,
      timestamp: new Date().toISOString(),
    });
  }

  const nextState = {
    ...state,
    inventory,
    pity: {
      ...(state.pity || {}),
      [bannerId]: {
        sPity,
        aPity,
        guaranteedFeaturedS,
        guaranteedFeaturedA,
      },
    },
    history: [...newHistoryEntries, ...(state.history || [])].slice(0, 200),
  };

  return {
    pullResults,
    nextState,
  };
}
