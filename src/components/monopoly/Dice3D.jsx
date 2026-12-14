import React from 'react';

const FACE_TRANSFORMS = {
  1: { rx: 0, ry: 0 },
  2: { rx: -90, ry: 0 },
  3: { rx: 0, ry: -90 },
  4: { rx: 0, ry: 90 },
  5: { rx: 90, ry: 0 },
  6: { rx: 0, ry: 180 },
};

const PIP_LAYOUTS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function DiceFace({ value, transform, size }) {
  const pips = PIP_LAYOUTS[value] || [4];
  const half = size / 2;

  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        transform: `${transform} translateZ(${half}px)`,
        backfaceVisibility: 'hidden',
      }}
      className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#232738] via-[#171a26] to-[#0f1119] border-2 border-[#d8fa00]/80 shadow-[inset_0_0_10px_rgba(216,250,0,0.2)] grid grid-cols-3 grid-rows-3 p-1.5 gap-0.5"
    >
      {Array.from({ length: 9 }, (_, cellIdx) => {
        const active = pips.includes(cellIdx);
        const isCenterAce = value === 1 && cellIdx === 4;
        return (
          <div key={cellIdx} className="flex items-center justify-center">
            {active && (
              <span
                className={`rounded-full ${
                  isCenterAce
                    ? 'w-2.5 h-2.5 bg-[#ff2a55] shadow-[0_0_8px_#ff2a55]'
                    : 'w-1.5 h-1.5 bg-[#d8fa00] shadow-[0_0_5px_#d8fa00]'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function SingleDieCube({ value, isRolling, variant = 'a', size = 38 }) {
  const rot = FACE_TRANSFORMS[value] || FACE_TRANSFORMS[1];

  return (
    <div className="relative flex flex-col items-center perspective-800">
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          transform: isRolling
            ? undefined
            : `rotateX(${rot.rx - 14}deg) rotateY(${rot.ry + 18}deg)`,
          transition: isRolling ? 'none' : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`relative preserve-3d ${
          isRolling ? (variant === 'a' ? 'animate-dice-tumble-a' : 'animate-dice-tumble-b') : ''
        }`}
      >
        <DiceFace value={1} transform="rotateY(0deg)" size={size} />
        <DiceFace value={6} transform="rotateY(180deg)" size={size} />
        <DiceFace value={3} transform="rotateY(90deg)" size={size} />
        <DiceFace value={4} transform="rotateY(-90deg)" size={size} />
        <DiceFace value={2} transform="rotateX(90deg)" size={size} />
        <DiceFace value={5} transform="rotateX(-90deg)" size={size} />
      </div>
      {/* Ground Shadow */}
      <div
        className={`mt-1.5 h-2 rounded-full bg-black/75 blur-[2px] transition-all duration-150 ${
          isRolling ? 'w-6 opacity-45' : 'w-9 opacity-80'
        }`}
      />
    </div>
  );
}

/**
 * Sepasang Dadu Kubus 3D CSS (`preserve-3d` 6 sisi bermata titik dadu).
 */
export default function Dice3D({ dice = [1, 1], isRolling = false, size = 38 }) {
  return (
    <div className="flex items-center justify-center gap-3.5 py-1 select-none pointer-events-none">
      <SingleDieCube value={dice[0]} isRolling={isRolling} variant="a" size={size} />
      <SingleDieCube value={dice[1]} isRolling={isRolling} variant="b" size={size} />
    </div>
  );
}
