import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crown, Lock, Plane, Sparkles, Vault } from 'lucide-react';
import { CHARACTER_MAP } from '../../data/characters';
import {
  BOARD_TILES,
  DISTRICT_COLORS,
  ISO_STAGE,
  calculatePropertyRent,
  calculatePropertyUpgradeCost,
  calculateTakeoverCost,
  getIsometricDirection,
  getPlayerColorMonopolies,
  getTileIsoCoords,
} from '../../utils/monopolyEngine';
import { BoardCharacterSprite } from './BoardCharacterSprite';
import Dice3D from './Dice3D';

const CROWD_OFFSETS = [
  { dx: -12, dy: -4 },
  { dx: 12, dy: -4 },
  { dx: -12, dy: 8 },
  { dx: 12, dy: 8 },
];

/**
 * Miniatur Bangunan Isometrik 3D Tegak di atas petak properti (Lv.1 Toko -> Lv.2 Gedung -> Lv.3 Landmark).
 */
function IsometricBuilding({ level, ownerColor, isMonopoly }) {
  if (!level || level <= 0) return null;

  if (level === 1) {
    return (
      <div className="relative flex flex-col items-center pointer-events-none">
        <svg width="24" height="24" viewBox="0 0 24 24" className="drop-shadow-[0_3px_4px_rgba(0,0,0,0.85)]">
          <polygon points="12,3 22,8 12,13 2,8" fill={ownerColor} fillOpacity="0.95" />
          <polygon points="2,8 12,13 12,21 2,16" fill="#1e2230" stroke={ownerColor} strokeWidth="0.8" />
          <polygon points="12,13 22,8 22,16 12,21" fill="#11141d" stroke={ownerColor} strokeWidth="0.8" />
        </svg>
      </div>
    );
  }

  if (level === 2) {
    return (
      <div className="relative flex flex-col items-center pointer-events-none">
        <svg width="26" height="34" viewBox="0 0 26 34" className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.9)]">
          <polygon points="13,3 23,8 13,13 3,8" fill={ownerColor} />
          <polygon points="3,8 13,13 13,30 3,25" fill="#23283a" stroke={ownerColor} strokeWidth="0.9" />
          <polygon points="13,13 23,8 23,25 13,30" fill="#121622" stroke={ownerColor} strokeWidth="0.9" />
          <line x1="6" y1="14" x2="10" y2="16" stroke="#d8fa00" strokeWidth="1.5" />
          <line x1="6" y1="20" x2="10" y2="22" stroke="#d8fa00" strokeWidth="1.5" />
          <line x1="16" y1="16" x2="20" y2="14" stroke="#00d4ff" strokeWidth="1.5" />
          <line x1="16" y1="22" x2="20" y2="20" stroke="#00d4ff" strokeWidth="1.5" />
        </svg>
      </div>
    );
  }

  // Lv.3 LANDMARK: Pencakar langit + sorot cahaya vertikal + mahkota emas
  return (
    <div className="relative flex flex-col items-center pointer-events-none">
      {/* Vertical Sky Beacon Beam */}
      <div
        className="absolute bottom-4 w-5 h-16 blur-[2px] animate-beacon-pulse pointer-events-none"
        style={{
          background: `linear-gradient(to top, ${ownerColor}aa, rgba(255,184,0,0.45), transparent)`,
        }}
      />
      <Crown className="relative z-10 w-3.5 h-3.5 text-[#ffb800] drop-shadow-[0_0_6px_#ffb800] animate-bounce mb-[-3px]" />
      <svg width="30" height="44" viewBox="0 0 30 44" className="relative z-10 drop-shadow-[0_5px_8px_rgba(0,0,0,0.95)]">
        <polygon points="15,2 26,8 15,14 4,8" fill="#ffb800" />
        <polygon points="4,8 15,14 15,40 4,34" fill="#29243c" stroke={isMonopoly ? '#d8fa00' : '#ffb800'} strokeWidth="1" />
        <polygon points="15,14 26,8 26,34 15,40" fill="#171426" stroke={isMonopoly ? '#d8fa00' : '#ffb800'} strokeWidth="1" />
        <line x1="7" y1="15" x2="12" y2="18" stroke="#ffb800" strokeWidth="1.8" />
        <line x1="7" y1="22" x2="12" y2="25" stroke="#ffb800" strokeWidth="1.8" />
        <line x1="7" y1="29" x2="12" y2="32" stroke="#ffb800" strokeWidth="1.8" />
        <line x1="18" y1="18" x2="23" y2="15" stroke="#d8fa00" strokeWidth="1.8" />
        <line x1="18" y1="25" x2="23" y2="22" stroke="#d8fa00" strokeWidth="1.8" />
        <line x1="18" y1="32" x2="23" y2="29" stroke="#d8fa00" strokeWidth="1.8" />
      </svg>
    </div>
  );
}

/**
 * Diorama 3D mini untuk 4 petak sudut spesial.
 */
function CornerDioramaProp({ type }) {
  if (type === 'START') {
    return (
      <div className="flex flex-col items-center pointer-events-none -mt-3">
        <div className="px-1.5 py-0.5 rounded bg-[#d8fa00] text-black font-display italic text-[8px] shadow-[0_0_10px_#d8fa00]">
          START
        </div>
        <div className="w-8 h-1 rounded-full bg-[#d8fa00]/70 mt-0.5 blur-[1px]" />
      </div>
    );
  }
  if (type === 'DETENTION') {
    return (
      <div className="flex flex-col items-center pointer-events-none -mt-3">
        <div className="p-1 rounded-lg bg-red-500/25 border border-red-400 shadow-[0_0_12px_rgba(239,68,68,0.6)]">
          <Lock className="w-3.5 h-3.5 text-red-300" />
        </div>
      </div>
    );
  }
  if (type === 'JACKPOT_VAULT') {
    return (
      <div className="flex flex-col items-center pointer-events-none -mt-4">
        <div className="p-1.5 rounded-xl bg-[#ffb800]/25 border border-[#ffb800] shadow-[0_0_16px_rgba(255,184,0,0.7)] animate-pulse">
          <Vault className="w-4 h-4 text-[#ffb800]" />
        </div>
      </div>
    );
  }
  if (type === 'SUBWAY_WARP') {
    return (
      <div className="flex flex-col items-center pointer-events-none -mt-3">
        <div className="p-1 rounded-full bg-cyan-500/25 border border-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.75)] animate-spin" style={{ animationDuration: '5s' }}>
          <Plane className="w-3.5 h-3.5 text-cyan-200" />
        </div>
      </div>
    );
  }
  return null;
}

/**
 * Papan Diorama Isometrik 2.5D / 3D Hidup untuk Mode Gameplay Monopoly.
 */
export default function IsometricBoardScene({
  game,
  phase,
  dice,
  cameraMode = 'follow', // 'follow' | 'wide'
  movingPlayerId,
  movingAnimState,
  justSteppedTileId,
  justSteppedColor,
  floatingPopups = [],
  onSelectWarp,
}) {
  const containerRef = useRef(null);
  const [fitScale, setFitScale] = useState(1);
  const [inspectedTileId, setInspectedTileId] = useState(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateScale = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        const sx = (w - 16) / ISO_STAGE.width;
        const sy = (h - 16) / ISO_STAGE.height;
        setFitScale(Math.max(0.45, Math.min(1.26, Math.min(sx, sy))));
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const currentPlayer = game.players[game.currentPlayerIndex];
  const isWarpMode = phase === 'WARP_SELECT';

  // Hitung monopoly per pemain
  const monopolyGroupsByPlayer = useMemo(() => {
    const map = {};
    game.players.forEach((p) => {
      map[p.id] = getPlayerColorMonopolies(game.properties, p.id);
    });
    return map;
  }, [game.players, game.properties]);

  // Depth-sorted tiles (painter's algorithm)
  const sortedTiles = useMemo(() => {
    return BOARD_TILES.map((tile) => ({
      tile,
      coords: getTileIsoCoords(tile.id),
    })).sort((a, b) => a.coords.depth - b.coords.depth);
  }, []);

  // Kamera Dinamis ISO FOLLOW
  const cameraTransform = useMemo(() => {
    if (cameraMode !== 'follow') {
      return 'translate3d(0px, 0px, 0) scale(1)';
    }
    const focusPlayer = movingPlayerId
      ? game.players.find((p) => p.id === movingPlayerId)
      : phase === 'ROLLING'
        ? currentPlayer
        : null;

    if (!focusPlayer) {
      return 'translate3d(0px, 0px, 0) scale(1)';
    }

    const coords = getTileIsoCoords(focusPlayer.tile);
    const dx = Math.max(-150, Math.min(150, (ISO_STAGE.centerX - coords.x) * 0.52));
    const dy = Math.max(-90, Math.min(90, (ISO_STAGE.height / 2 - coords.y) * 0.52));
    return `translate3d(${dx}px, ${dy}px, 0) scale(1.22)`;
  }, [cameraMode, movingPlayerId, phase, currentPlayer, game.players]);

  const inspectedTile =
    inspectedTileId !== null ? BOARD_TILES[inspectedTileId] : null;
  const inspectedProp = inspectedTile ? game.properties[inspectedTile.id] : null;
  const inspectedOwner = inspectedProp
    ? game.players.find((p) => p.id === inspectedProp.ownerId)
    : null;

  const { halfW, halfH, slabDepth, width: stageW, height: stageH } = ISO_STAGE;

  // Koordinat plaza tengah (membentang di dalam 5x5 courtyard: gx/gy 0.65..5.35)
  const plazaTop = getTileIsoCoords(12);
  const plazaBottom = getTileIsoCoords(0);
  const plazaLeft = getTileIsoCoords(6);
  const plazaRight = getTileIsoCoords(18);
  const plazaCy = (plazaTop.y + plazaBottom.y) / 2;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#090b12] via-[#101422] to-[#06080e] select-none"
    >
      {/* Subtle Starlight & Cyber Grid Backdrop */}
      <div className="absolute inset-0 halftone-bg opacity-25 pointer-events-none" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(0,212,255,0.12) 0%, rgba(216,250,0,0.05) 35%, transparent 72%)',
        }}
      />

      {/* Scaled Logical Stage Container */}
      <div
        style={{
          width: `${stageW}px`,
          height: `${stageH}px`,
          transform: `scale(${fitScale})`,
          transformOrigin: 'top left',
        }}
        className="relative"
      >
        {/* Dynamic Camera Layer (ISO FOLLOW / ISO WIDE) */}
        <div
          style={{
            transform: cameraTransform,
            transformOrigin: 'center center',
            transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
            willChange: 'transform',
          }}
          className="relative w-full h-full"
        >
          {/* Drop Shadow Beneath Floating Isometric Island */}
          <svg
            width={stageW}
            height={stageH}
            viewBox={`0 0 ${stageW} ${stageH}`}
            className="absolute inset-0 pointer-events-none"
          >
            <polygon
              points={`${plazaTop.x},${plazaTop.y + 34} ${plazaRight.x + 28},${plazaRight.y + 32} ${plazaBottom.x},${plazaBottom.y + 42} ${plazaLeft.x - 28},${plazaLeft.y + 32}`}
              fill="rgba(0,0,0,0.65)"
              filter="blur(14px)"
            />

            {/* Inner Courtyard Plaza Diamond */}
            <polygon
              points={`${plazaTop.x},${plazaTop.y + 48} ${plazaRight.x - 95},${plazaRight.y} ${plazaBottom.x},${plazaBottom.y - 48} ${plazaLeft.x + 95},${plazaLeft.y}`}
              fill="#0d111b"
              stroke="rgba(216,250,0,0.22)"
              strokeWidth="1.5"
            />
            <polygon
              points={`${plazaTop.x},${plazaTop.y + 72} ${plazaRight.x - 140},${plazaRight.y} ${plazaBottom.x},${plazaBottom.y - 72} ${plazaLeft.x + 140},${plazaLeft.y}`}
              fill="rgba(0,212,255,0.04)"
              stroke="rgba(0,212,255,0.2)"
              strokeWidth="1"
              strokeDasharray="6 4"
            />
          </svg>

          {/* Center Courtyard Hologram Vault Core & 3D Dice Stage */}
          <div
            style={{
              left: `${ISO_STAGE.centerX}px`,
              top: `${plazaCy}px`,
              transform: 'translate(-50%, -50%)',
              zIndex: 4,
            }}
            className="absolute flex flex-col items-center justify-center pointer-events-none"
          >
            {/* Spinning Hologram Ring on Floor */}
            <div className="relative flex items-center justify-center w-44 h-28">
              <div
                className="absolute inset-0 rounded-full border border-dashed border-[#d8fa00]/35 animate-holo-spin"
                style={{ transform: 'scaleY(0.55)' }}
              />
              <div className="flex flex-col items-center gap-1.5 z-10">
                <Dice3D dice={dice} isRolling={phase === 'ROLLING'} size={36} />
                <div className="px-3 py-0.5 rounded-full bg-black/80 border border-[#ffb800]/60 flex items-center gap-1.5 shadow-[0_0_16px_rgba(255,184,0,0.3)]">
                  <Vault className="w-3 h-3 text-[#ffb800]" />
                  <span className="font-tech text-[9px] text-white/70">VAULT</span>
                  <span className="font-display italic text-xs text-[#ffb800]">
                    ${game.vaultPool.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 24 Depth-Sorted Extruded 3D Isometric Tiles */}
          {sortedTiles.map(({ tile, coords }) => {
            const prop = game.properties[tile.id];
            const owner = prop ? game.players.find((p) => p.id === prop.ownerId) : null;
            const district = tile.group ? DISTRICT_COLORS[tile.group] : null;
            const hasFullMonopoly =
              prop && tile.group
                ? (monopolyGroupsByPlayer[prop.ownerId] || []).includes(tile.group)
                : false;

            const isStepped = justSteppedTileId === tile.id;
            const isWarpTarget = isWarpMode && tile.id !== 18;
            const isHovered = inspectedTileId === tile.id;

            const topFill =
              tile.type === 'START'
                ? '#1e2614'
                : tile.type === 'JACKPOT_VAULT'
                  ? '#261f12'
                  : tile.type === 'DETENTION'
                    ? '#27141a'
                    : tile.type === 'SUBWAY_WARP'
                      ? '#10222b'
                      : owner
                        ? '#191e2e'
                        : '#141824';

            const strokeColor = isWarpTarget
              ? '#d8fa00'
              : isHovered
                ? '#ffffff'
                : owner
                  ? owner.color
                  : district
                    ? `${district.hex}99`
                    : 'rgba(255,255,255,0.22)';

            // SVG Box dimensions per tile
            const boxW = halfW * 2 + 8;
            const boxH = halfH * 2 + slabDepth + 8;
            const cx = boxW / 2;
            const cy = halfH + 4;

            return (
              <div
                key={tile.id}
                onMouseEnter={() => setInspectedTileId(tile.id)}
                onMouseLeave={() => setInspectedTileId((prev) => (prev === tile.id ? null : prev))}
                onClick={() => {
                  if (isWarpTarget && onSelectWarp) {
                    onSelectWarp(tile.id);
                  } else {
                    setInspectedTileId(tile.id);
                  }
                }}
                style={{
                  left: `${coords.x - cx}px`,
                  top: `${coords.y - cy}px`,
                  width: `${boxW}px`,
                  height: `${boxH}px`,
                  zIndex: 10 + coords.depth,
                  transform: isStepped
                    ? 'translateY(5px)'
                    : isWarpTarget || isHovered
                      ? 'translateY(-4px)'
                      : 'translateY(0px)',
                  transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className={`absolute cursor-pointer`}
              >
                {/* Neon Step Ripple Ring */}
                {isStepped && (
                  <svg
                    width={boxW}
                    height={boxH}
                    viewBox={`0 0 ${boxW} ${boxH}`}
                    className="absolute inset-0 pointer-events-none animate-iso-ripple"
                  >
                    <polygon
                      points={`${cx},${cy - halfH} ${cx + halfW},${cy} ${cx},${cy + halfH} ${cx - halfW},${cy}`}
                      fill="none"
                      stroke={justSteppedColor || '#d8fa00'}
                      strokeWidth="3"
                    />
                  </svg>
                )}

                {/* 3D Extruded Slab SVG */}
                <svg
                  width={boxW}
                  height={boxH}
                  viewBox={`0 0 ${boxW} ${boxH}`}
                  className="overflow-visible pointer-events-none"
                >
                  {/* Left Bevel Wall */}
                  <polygon
                    points={`${cx - halfW},${cy} ${cx},${cy + halfH} ${cx},${cy + halfH + slabDepth} ${cx - halfW},${cy + slabDepth}`}
                    fill={district ? district.hex : '#1f2536'}
                    fillOpacity={district ? '0.45' : '0.95'}
                    stroke="rgba(0,0,0,0.65)"
                    strokeWidth="0.9"
                  />
                  {/* Right Bevel Wall */}
                  <polygon
                    points={`${cx},${cy + halfH} ${cx + halfW},${cy} ${cx + halfW},${cy + slabDepth} ${cx},${cy + halfH + slabDepth}`}
                    fill={district ? district.hex : '#131724'}
                    fillOpacity={district ? '0.28' : '0.98'}
                    stroke="rgba(0,0,0,0.75)"
                    strokeWidth="0.9"
                  />
                  {/* Top Diamond Face */}
                  <polygon
                    points={`${cx},${cy - halfH} ${cx + halfW},${cy} ${cx},${cy + halfH} ${cx - halfW},${cy}`}
                    fill={topFill}
                    stroke={strokeColor}
                    strokeWidth={owner || isWarpTarget ? '2.2' : '1.3'}
                  />
                  {/* District Color Accent Ribbon along back-left edge */}
                  {district && (
                    <polygon
                      points={`${cx},${cy - halfH + 2} ${cx - halfW + 4},${cy} ${cx - halfW + 12},${cy + 4} ${cx},${cy - halfH + 10}`}
                      fill={district.hex}
                    />
                  )}
                </svg>

                {/* Upright Tile Name & Price / Special Label */}
                <div
                  style={{ left: `${cx}px`, top: `${cy}px`, transform: 'translate(-50%, -50%)' }}
                  className="absolute flex flex-col items-center text-center pointer-events-none w-20"
                >
                  <span className="font-tech font-bold text-[8.5px] leading-none text-white drop-shadow-[0_1px_2px_#000] uppercase tracking-tight">
                    {tile.short}
                  </span>
                  {tile.type === 'PROPERTY' && !prop && (
                    <span className="mt-0.5 font-tech text-[8px] leading-none text-[#d8fa00]/90 drop-shadow-[0_1px_2px_#000]">
                      ${tile.price}
                    </span>
                  )}
                  {hasFullMonopoly && (
                    <span className="mt-0.5 px-1 rounded bg-[#d8fa00] text-black font-display italic text-[7px] leading-tight">
                      2X
                    </span>
                  )}
                </div>

                {/* Upright 3D Miniature Building or Special Corner Diorama */}
                {prop ? (
                  <div
                    style={{
                      left: `${cx}px`,
                      top: `${cy - halfH + 8}px`,
                      transform: 'translate(-50%, -100%)',
                    }}
                    className="absolute pointer-events-none z-20"
                  >
                    <IsometricBuilding
                      level={prop.level}
                      ownerColor={owner?.color || '#d8fa00'}
                      isMonopoly={hasFullMonopoly}
                    />
                  </div>
                ) : ['START', 'DETENTION', 'JACKPOT_VAULT', 'SUBWAY_WARP'].includes(tile.type) ? (
                  <div
                    style={{
                      left: `${cx}px`,
                      top: `${cy - halfH + 10}px`,
                      transform: 'translate(-50%, -100%)',
                    }}
                    className="absolute pointer-events-none z-20"
                  >
                    <CornerDioramaProp type={tile.type} />
                  </div>
                ) : null}
              </div>
            );
          })}

          {/* Smoothly Interpolated Upright Player Pions */}
          {game.players
            .filter((p) => !p.bankrupt)
            .map((p, idx) => {
              const char = CHARACTER_MAP[p.charId];
              const coords = getTileIsoCoords(p.tile);
              const sameTilePlayers = game.players.filter(
                (other) => !other.bankrupt && other.tile === p.tile
              );
              const slotInTile = sameTilePlayers.findIndex((o) => o.id === p.id);
              const offset =
                sameTilePlayers.length > 1
                  ? CROWD_OFFSETS[slotInTile % CROWD_OFFSETS.length]
                  : { dx: 0, dy: 0 };

              const isMoving = movingPlayerId === p.id;
              const direction = getIsometricDirection(p.tile);

              return (
                <div
                  key={p.id}
                  style={{
                    left: `${coords.x + offset.dx}px`,
                    top: `${coords.y + offset.dy + 4}px`,
                    transform: 'translate(-50%, -100%)',
                    zIndex: 35 + coords.depth + idx,
                    transition: 'left 170ms ease-out, top 170ms ease-out',
                    willChange: 'left, top',
                  }}
                  className="absolute pointer-events-none"
                >
                  <BoardCharacterSprite
                    character={char}
                    animState={isMoving ? movingAnimState : 'idle'}
                    direction={direction}
                    playerColor={p.color}
                    isCurrentTurn={currentPlayer?.id === p.id}
                    isJumping={isMoving}
                    sizeClass="w-12 h-16"
                  />
                </div>
              );
            })}

          {/* Floating Pop-Up Numbers above Pions */}
          {floatingPopups.map((pop) => {
            const p = game.players.find((pl) => pl.id === pop.playerId);
            if (!p) return null;
            const coords = getTileIsoCoords(p.tile);
            return (
              <div
                key={pop.id}
                style={{
                  left: `${coords.x}px`,
                  top: `${coords.y - 68}px`,
                  color: pop.color || '#d8fa00',
                  zIndex: 90,
                }}
                className="absolute font-display italic text-sm sm:text-base whitespace-nowrap drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] pointer-events-none animate-float-popup"
              >
                {pop.text}
              </div>
            );
          })}
        </div>
      </div>

      {/* Camera Badge Overlay (Top-Left) */}
      <div className="absolute top-3 left-3 z-30 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/75 border border-white/15 font-tech text-[10px] text-white/80 pointer-events-none">
        <Sparkles className="w-3 h-3 text-[#d8fa00]" />
        <span>{cameraMode === 'follow' ? 'CAM: ISO FOLLOW' : 'CAM: ISO WIDE'}</span>
      </div>

      {/* Hover / Click District Tactical Tooltip (Bottom-Left) */}
      {inspectedTile && (
        <div className="absolute bottom-3 left-3 z-30 max-w-xs px-3.5 py-2.5 rounded-xl bg-black/88 border border-white/20 backdrop-blur-md shadow-2xl pointer-events-none space-y-1">
          <div className="flex items-center justify-between gap-3">
            <span className="font-display italic text-sm text-white uppercase">
              {inspectedTile.name}
            </span>
            {inspectedTile.group && (
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: DISTRICT_COLORS[inspectedTile.group]?.hex }}
              />
            )}
          </div>
          {inspectedTile.type === 'PROPERTY' ? (
            <div className="font-tech text-[10px] text-white/75 space-y-0.5">
              <div>
                PEMILIK:{' '}
                <strong style={{ color: inspectedOwner?.color || '#d8fa00' }}>
                  {inspectedOwner
                    ? `${inspectedOwner.name} (Lv.${inspectedProp.level}${inspectedProp.level === 3 ? ' Landmark' : ''})`
                    : 'KOSONG ($' + inspectedTile.price + ')'}
                </strong>
              </div>
              {inspectedProp && inspectedOwner && (
                <div className="flex items-center gap-3">
                  <span>
                    SEWA:{' '}
                    <strong className="text-cyan-300">
                      $
                      {calculatePropertyRent(
                        inspectedTile,
                        inspectedProp,
                        inspectedOwner,
                        currentPlayer,
                        game.properties
                      )}
                    </strong>
                  </span>
                  {inspectedProp.level < 3 && (
                    <span>
                      {inspectedOwner.id === currentPlayer?.id ? 'UPGRADE' : 'TAKEOVER'}:{' '}
                      <strong className="text-[#d8fa00]">
                        $
                        {inspectedOwner.id === currentPlayer?.id
                          ? calculatePropertyUpgradeCost(inspectedTile, currentPlayer)
                          : calculateTakeoverCost(
                              inspectedTile,
                              inspectedProp,
                              inspectedOwner,
                              currentPlayer
                            )}
                      </strong>
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="font-tech text-[10px] text-white/70 leading-snug">
              {inspectedTile.desc}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
