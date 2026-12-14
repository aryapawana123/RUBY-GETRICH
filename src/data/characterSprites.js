/**
 * Konfigurasi Sprite Sheet Pixel-Art (Tampak 4 Arah Isometrik, 8 Ekspresi, & Animasi Idle/Jalan/Lari)
 * + Edge-Connected Flood-Fill Chroma-Key Canvas Slicer agar latar belakang sheet menjadi transparan bersih.
 */

export const CHARACTER_SPRITE_SHEETS = {
  milanomochi: {
    src: '/sprites/milanomochi-sheet.jpg',
    bgRgb: [44, 36, 57],
    tolerance: 42,
    directions: {
      front: { x: 428, y: 74, w: 108, h: 142 },
      right: { x: 576, y: 74, w: 102, h: 142 },
      back: { x: 730, y: 74, w: 102, h: 142 },
      left: { x: 876, y: 74, w: 104, h: 142 },
    },
    expressions: {
      normal: { x: 438, y: 314, w: 104, h: 98 },
      happy: { x: 582, y: 314, w: 104, h: 98 },
      surprised: { x: 728, y: 314, w: 104, h: 98 },
      thinking: { x: 870, y: 314, w: 104, h: 98 },
      shy: { x: 438, y: 444, w: 104, h: 96 },
      sad: { x: 582, y: 444, w: 104, h: 96 },
      angry: { x: 728, y: 444, w: 104, h: 96 },
      wink: { x: 870, y: 444, w: 104, h: 96 },
    },
    animations: {
      idle: [457, 526, 596, 664, 732, 800, 866, 933].map((x) => ({ x, y: 646, w: 60, h: 90 })),
      walk: [457, 526, 596, 664, 732, 800, 866, 933].map((x) => ({ x, y: 762, w: 60, h: 90 })),
      run: [457, 526, 596, 664, 732, 800, 866, 933].map((x) => ({ x, y: 874, w: 60, h: 94 })),
    },
  },

  'black-shark': {
    src: '/sprites/black-shark-sheet.jpg',
    bgRgb: [42, 33, 54],
    tolerance: 42,
    directions: {
      front: { x: 432, y: 54, w: 104, h: 164 },
      right: { x: 580, y: 54, w: 104, h: 164 },
      back: { x: 730, y: 54, w: 100, h: 164 },
      left: { x: 874, y: 54, w: 102, h: 164 },
    },
    expressions: {
      normal: { x: 448, y: 308, w: 106, h: 108 },
      happy: { x: 586, y: 308, w: 106, h: 108 },
      surprised: { x: 726, y: 308, w: 106, h: 108 },
      thinking: { x: 864, y: 308, w: 106, h: 108 },
      shy: { x: 448, y: 450, w: 106, h: 106 },
      sad: { x: 586, y: 450, w: 106, h: 106 },
      angry: { x: 726, y: 450, w: 106, h: 106 },
      wink: { x: 864, y: 450, w: 106, h: 106 },
    },
    animations: {
      idle: [460, 528, 596, 664, 732, 800, 868, 936].map((x) => ({ x, y: 644, w: 58, h: 94 })),
      walk: [460, 528, 596, 664, 732, 800, 868, 936].map((x) => ({ x, y: 758, w: 58, h: 96 })),
      run: [460, 528, 596, 664, 732, 800, 868, 936].map((x) => ({ x, y: 870, w: 58, h: 102 })),
    },
  },

  'soul-king': {
    src: '/sprites/soul-king-sheet.jpg',
    bgRgb: [20, 31, 53],
    tolerance: 44,
    directions: {
      front: { x: 365, y: 40, w: 90, h: 182 },
      right: { x: 503, y: 40, w: 90, h: 182 },
      back: { x: 663, y: 40, w: 92, h: 182 },
      left: { x: 817, y: 40, w: 94, h: 182 },
    },
    expressions: {
      normal: { x: 365, y: 313, w: 124, h: 116 },
      happy: { x: 507, y: 313, w: 128, h: 116 },
      surprised: { x: 653, y: 313, w: 128, h: 116 },
      thinking: { x: 799, y: 313, w: 132, h: 116 },
      shy: { x: 365, y: 461, w: 124, h: 114 },
      angry: { x: 507, y: 461, w: 128, h: 114 },
      sad: { x: 653, y: 461, w: 128, h: 114 },
      wink: { x: 799, y: 461, w: 132, h: 114 },
    },
    animations: {
      idle: [426, 500, 574, 648, 722, 796, 870].map((x) => ({ x, y: 657, w: 46, h: 92 })),
      walk: [426, 500, 574, 648, 722, 796, 870].map((x) => ({ x, y: 765, w: 46, h: 98 })),
      run: [426, 500, 574, 648, 722, 796, 870].map((x) => ({ x, y: 873, w: 46, h: 94 })),
    },
  },

  rize: {
    src: '/sprites/rize-sheet.jpg',
    bgRgb: [8, 21, 38],
    tolerance: 44,
    directions: {
      front: { x: 371, y: 40, w: 70, h: 172 },
      right: { x: 507, y: 40, w: 84, h: 172 },
      back: { x: 671, y: 40, w: 74, h: 172 },
      left: { x: 829, y: 40, w: 82, h: 172 },
    },
    expressions: {
      normal: { x: 365, y: 305, w: 118, h: 112 },
      happy: { x: 503, y: 305, w: 128, h: 112 },
      surprised: { x: 651, y: 305, w: 126, h: 112 },
      thinking: { x: 797, y: 305, w: 128, h: 112 },
      shy: { x: 365, y: 453, w: 118, h: 112 },
      angry: { x: 503, y: 453, w: 128, h: 112 },
      sad: { x: 651, y: 453, w: 126, h: 112 },
      wink: { x: 797, y: 453, w: 128, h: 112 },
    },
    animations: {
      idle: [422, 496, 570, 644, 720, 796, 870].map((x) => ({ x, y: 653, w: 50, h: 90 })),
      walk: [422, 496, 570, 644, 720, 796, 870].map((x) => ({ x, y: 757, w: 50, h: 94 })),
      run: [422, 496, 570, 644, 720, 796, 870].map((x) => ({ x, y: 865, w: 50, h: 100 })),
    },
  },

  maomao: {
    src: '/sprites/maomao-sheet.jpg',
    bgRgb: [6, 25, 40],
    tolerance: 44,
    directions: {
      front: { x: 365, y: 40, w: 88, h: 170 },
      right: { x: 513, y: 40, w: 80, h: 170 },
      back: { x: 667, y: 40, w: 90, h: 170 },
      left: { x: 825, y: 40, w: 82, h: 170 },
    },
    expressions: {
      normal: { x: 365, y: 305, w: 110, h: 118 },
      happy: { x: 507, y: 305, w: 114, h: 118 },
      surprised: { x: 649, y: 305, w: 120, h: 118 },
      thinking: { x: 797, y: 305, w: 118, h: 118 },
      shy: { x: 365, y: 449, w: 110, h: 131 },
      angry: { x: 507, y: 449, w: 114, h: 131 },
      sad: { x: 649, y: 449, w: 120, h: 131 },
      wink: { x: 797, y: 449, w: 118, h: 131 },
    },
    animations: {
      idle: [420, 496, 572, 648, 724, 800, 876].map((x) => ({ x, y: 651, w: 42, h: 86 })),
      walk: [420, 496, 572, 648, 724, 800, 876].map((x) => ({ x, y: 751, w: 42, h: 94 })),
      run: [420, 496, 572, 648, 724, 800, 876].map((x) => ({ x, y: 861, w: 42, h: 84 })),
    },
  },
};

const spriteCache = new Map();
const spriteLoadPromises = new Map();

/**
 * Memotong region (x,y,w,h) dari sheet dan melakukan Edge-Connected Flood-Fill
 * dari seluruh piksel tepi agar background sheet menjadi transparan tanpa merusak garis gelap dalam karakter.
 */
function sliceRegionToDataUrl(img, rect, bgRgb, tolerance, applyChromaKey = true) {
  const canvas = document.createElement('canvas');
  canvas.width = rect.w;
  canvas.height = rect.h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);

  if (applyChromaKey) {
    const imgData = ctx.getImageData(0, 0, rect.w, rect.h);
    const data = imgData.data;
    const { w, h } = rect;
    const total = w * h;
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const [br, bg, bb] = bgRgb;
    const tlIdx = 0;
    const trIdx = (w - 1) * 4;
    const tl = [data[tlIdx], data[tlIdx + 1], data[tlIdx + 2]];
    const tr = [data[trIdx], data[trIdx + 1], data[trIdx + 2]];

    const nearColor = (p, refR, refG, refB) =>
      Math.abs(data[p] - refR) + Math.abs(data[p + 1] - refG) + Math.abs(data[p + 2] - refB) <=
      tolerance;

    const isBg = (idx) => {
      const p = idx * 4;
      return (
        nearColor(p, br, bg, bb) ||
        nearColor(p, tl[0], tl[1], tl[2]) ||
        nearColor(p, tr[0], tr[1], tr[2])
      );
    };

    const enqueue = (idx) => {
      if (idx < 0 || idx >= total || visited[idx]) return;
      if (isBg(idx)) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      enqueue(x);
      enqueue((h - 1) * w + x);
    }
    for (let y = 1; y < h - 1; y++) {
      enqueue(y * w);
      enqueue(y * w + (w - 1));
    }

    while (head < tail) {
      const idx = queue[head++];
      data[idx * 4 + 3] = 0;
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) enqueue(idx - 1);
      if (x < w - 1) enqueue(idx + 1);
      if (y > 0) enqueue(idx - w);
      if (y < h - 1) enqueue(idx + w);
    }

    ctx.putImageData(imgData, 0, 0);
  }

  return canvas.toDataURL('image/png');
}

export function loadCharacterSpriteAssets(charId) {
  if (!charId || !CHARACTER_SPRITE_SHEETS[charId]) {
    return Promise.resolve(null);
  }
  if (spriteCache.has(charId)) {
    return Promise.resolve(spriteCache.get(charId));
  }
  if (spriteLoadPromises.has(charId)) {
    return spriteLoadPromises.get(charId);
  }

  const spec = CHARACTER_SPRITE_SHEETS[charId];
  const promise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const directions = {};
        Object.entries(spec.directions).forEach(([dir, rect]) => {
          directions[dir] = sliceRegionToDataUrl(img, rect, spec.bgRgb, spec.tolerance, true);
        });

        const expressions = {};
        Object.entries(spec.expressions).forEach(([emo, rect]) => {
          expressions[emo] = sliceRegionToDataUrl(img, rect, spec.bgRgb, spec.tolerance, false);
        });

        const animations = {};
        Object.entries(spec.animations).forEach(([animName, frames]) => {
          animations[animName] = frames.map((rect) =>
            sliceRegionToDataUrl(img, rect, spec.bgRgb, spec.tolerance, true)
          );
        });

        const result = { directions, expressions, animations };
        spriteCache.set(charId, result);
        resolve(result);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = spec.src;
  });

  spriteLoadPromises.set(charId, promise);
  return promise;
}
