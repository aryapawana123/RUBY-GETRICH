import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Dices,
  Gauge,
  Grid2x2,
  Maximize2,
  Minimize2,
  Plane,
  ScrollText,
  Smile,
  Vault,
  Volume2,
  VolumeX,
  Wifi,
  Zap,
} from 'lucide-react';
import { CHARACTER_MAP } from '../../data/characters';
import {
  BOARD_TILES,
  CHANCE_CARDS,
  calculateMatchGachaRewards,
  calculatePropertyBuyPrice,
  calculatePropertyRent,
  calculatePropertyUpgradeCost,
  calculateTakeoverCost,
  checkWinCondition,
  createInitialGameState,
  decideAiPropertyAction,
  executeActiveSkill,
  getPlayerColorMonopolies,
  resolvePayment,
} from '../../utils/monopolyEngine';
import {
  playCashRegister,
  playDiceRoll,
  playJailSiren,
  playMonopolyVictory,
  playRentHit,
  playStepHop,
  playUiClick,
} from '../../utils/soundEffects';
import ActionModal from './ActionModal';
import Dice3D from './Dice3D';
import EmotePicker from './EmotePicker';
import IsometricBoardScene from './IsometricBoardScene';
import MonopolyTile from './MonopolyTile';
import PlayerHudCard from './PlayerHudCard';
import SkillCutIn from './SkillCutIn';

/**
 * Arena Gameplay Utama Monopoly ("Ruby Gets Rich" Edition)
 * Mendukung Fullscreen Single-Screen Pro HUD (100vw x 100vh) & Mode Mabar Real-Time Host-Authoritative.
 */
export default function MonopolyBoard({
  config,
  isFullscreen = false,
  onToggleFullscreen,
  muted = false,
  onToggleMute,
  onBackToGacha,
  onClaimRewards,
}) {
  const isMabar = Boolean(config?.isMabar);
  const isHost = !isMabar || Boolean(config?.isHost);
  const session = config?.session || null;
  const myPeerId = config?.myPeerId || 'local';

  const [game, setGame] = useState(() =>
    config?.initialState ? config.initialState : createInitialGameState(config)
  );
  const [phase, setPhase] = useState('TURN_START'); // 'TURN_START' | 'ROLLING' | 'MOVING' | 'MODAL' | 'WARP_SELECT' | 'GAME_OVER'
  const [dice, setDice] = useState([1, 1]);
  const [movingPlayerId, setMovingPlayerId] = useState(null);
  const [movingAnimState, setMovingAnimState] = useState('idle');
  const [activeModal, setActiveModal] = useState(null);
  const [cutIn, setCutIn] = useState(null);
  const [speed, setSpeed] = useState(config?.speed || 'normal');
  const [cameraMode, setCameraMode] = useState('follow'); // 'follow' | 'wide' | '2d'
  const [justSteppedTileId, setJustSteppedTileId] = useState(null);
  const [justSteppedColor, setJustSteppedColor] = useState('#d8fa00');
  const [floatingPopups, setFloatingPopups] = useState([]);
  const [turnTimeLeft, setTurnTimeLeft] = useState(25);
  const [showEmoteDrawer, setShowEmoteDrawer] = useState(false);
  const [showLogDrawer, setShowLogDrawer] = useState(false);

  const mountedRef = useRef(true);
  const rewardsClaimedRef = useRef(false);
  const gameRef = useRef(game);
  const phaseRef = useRef(phase);
  const modalRef = useRef(activeModal);
  gameRef.current = game;
  phaseRef.current = phase;
  modalRef.current = activeModal;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const currentPlayer = game.players[game.currentPlayerIndex];
  const myPlayer = isMabar
    ? game.players.find((p) => p.peerId === myPeerId)
    : game.players.find((p) => !p.isAI);
  const myPlayerId = myPlayer?.id || null;
  const isMyTurn = Boolean(currentPlayer && !currentPlayer.isAI && currentPlayer.id === myPlayerId);

  const stepDelay = speed === 'fast' ? 115 : 195;
  const aiThinkDelay = speed === 'fast' ? 420 : 780;

  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

  const spawnPopup = (playerId, text, color = '#d8fa00', fromRemote = false) => {
    if (!mountedRef.current) return;
    if (isHost && isMabar && !fromRemote) {
      session?.broadcast({ type: 'SPAWN_POPUP', playerId, text, color });
    }
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setFloatingPopups((prev) => [...prev, { id, playerId, text, color }]);
    setTimeout(() => {
      if (!mountedRef.current) return;
      setFloatingPopups((prev) => prev.filter((p) => p.id !== id));
    }, 1350);
  };

  const triggerCutIn = (cutInObj, fromRemote = false) => {
    if (!mountedRef.current || !cutInObj) return;
    if (isHost && isMabar && !fromRemote) {
      session?.broadcast({ type: 'SKILL_CUTIN', cutIn: cutInObj });
    }
    setCutIn(cutInObj);
  };

  const appendLog = (prev, text, tone = 'info') => ({
    ...prev,
    logs: [{ id: `${Date.now()}-${Math.random()}`, text, tone }, ...prev.logs].slice(0, 60),
  });

  const updatePlayerMood = (prev, playerId, emotion, bubble) => ({
    ...prev,
    players: prev.players.map((p) => (p.id === playerId ? { ...p, emotion, bubble } : p)),
  });

  // Host menyiarkan STATE_SYNC secara otomatis ke semua client di Mabar Private Room
  useEffect(() => {
    if (!isMabar || !isHost || !session) return;
    session.broadcast({
      type: 'STATE_SYNC',
      game,
      phase,
      dice,
      movingPlayerId,
      movingAnimState,
      justSteppedTileId,
      justSteppedColor,
      activeModal,
      turnTimeLeft,
      speed,
    });
  }, [
    isMabar,
    isHost,
    session,
    game,
    phase,
    dice,
    movingPlayerId,
    movingAnimState,
    justSteppedTileId,
    justSteppedColor,
    activeModal,
    turnTimeLeft,
    speed,
  ]);

  const applyPlayerEmoteLocal = (playerId, emotion, label) => {
    spawnPopup(playerId, `${label}!`, '#22d3ee', true);
    setGame((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === playerId ? { ...p, emotion, bubble: `${label}!` } : p
      ),
    }));
  };

  const advanceTurn = (latestState) => {
    if (!mountedRef.current) return;

    const winInfo = checkWinCondition(latestState);
    if (winInfo) {
      const rewards = calculateMatchGachaRewards(latestState, winInfo.winner);
      playMonopolyVictory(winInfo.winner?.id === myPlayerId);
      setGame({
        ...latestState,
        winner: winInfo.winner,
        winReason: winInfo.reason,
      });
      setPhase('GAME_OVER');
      setActiveModal({
        type: 'GAME_OVER',
        winner: winInfo.winner,
        reason: winInfo.reason,
        rewards,
      });
      return;
    }

    const total = latestState.players.length;
    let nextIdx = (latestState.currentPlayerIndex + 1) % total;
    let wrapped = nextIdx <= latestState.currentPlayerIndex;
    let guard = 0;

    while (latestState.players[nextIdx].bankrupt && guard < total) {
      nextIdx = (nextIdx + 1) % total;
      if (nextIdx === 0) wrapped = true;
      guard += 1;
    }

    const nextTurnNum = wrapped ? latestState.turn + 1 : latestState.turn;

    const updatedPlayers = latestState.players.map((p, i) => {
      if (i !== nextIdx) return p;
      return {
        ...p,
        doubleRentTurns: Math.max(0, p.doubleRentTurns - 1),
        skillCooldown: Math.max(0, p.skillCooldown - 1),
      };
    });

    const nextState = {
      ...latestState,
      turn: nextTurnNum,
      currentPlayerIndex: nextIdx,
      players: updatedPlayers,
    };

    const postTurnWin = checkWinCondition(nextState);
    if (postTurnWin) {
      const rewards = calculateMatchGachaRewards(nextState, postTurnWin.winner);
      playMonopolyVictory(postTurnWin.winner?.id === myPlayerId);
      setGame({
        ...nextState,
        winner: postTurnWin.winner,
        winReason: postTurnWin.reason,
      });
      setPhase('GAME_OVER');
      setActiveModal({
        type: 'GAME_OVER',
        winner: postTurnWin.winner,
        reason: postTurnWin.reason,
        rewards,
      });
      return;
    }

    setGame(nextState);
    setPhase('TURN_START');
  };

  const movePlayerSteps = async (playerId, steps, isRun) => {
    setPhase('MOVING');
    setMovingPlayerId(playerId);
    setMovingAnimState(isRun ? 'run' : 'walk');

    const moverColor =
      gameRef.current.players.find((pl) => pl.id === playerId)?.color || '#d8fa00';

    for (let s = 0; s < steps; s++) {
      if (!mountedRef.current) return null;
      await sleep(stepDelay);
      if (!mountedRef.current) return null;

      playStepHop(s, isRun);

      let landedStepTile = null;
      let passedStartBonus = 0;

      setGame((prev) => {
        const players = prev.players.map((p) => {
          if (p.id !== playerId) return p;
          const nextTile = (p.tile + 1) % BOARD_TILES.length;
          landedStepTile = nextTile;
          let bonus = 0;
          let bubble = p.bubble;
          let emotion = p.emotion;
          if (nextTile === 0 && s < steps - 1) {
            bonus = 250 + (p.charId === 'soul-king' ? 180 : 0);
            passedStartBonus = bonus;
            emotion = 'happy';
            bubble = `Lewat START +$${bonus}!`;
          }
          return {
            ...p,
            tile: nextTile,
            cash: p.cash + bonus,
            emotion,
            bubble,
          };
        });
        return { ...prev, players };
      });

      if (landedStepTile !== null) {
        setJustSteppedTileId(landedStepTile);
        setJustSteppedColor(moverColor);
      }
      if (passedStartBonus > 0) {
        spawnPopup(playerId, `+$${passedStartBonus} START!`, '#d8fa00');
      }
    }

    setMovingPlayerId(null);
    setMovingAnimState('idle');
    setTimeout(() => {
      if (mountedRef.current) setJustSteppedTileId(null);
    }, 320);
    await sleep(160);
    return gameRef.current;
  };

  const applyPropertyDecision = (state, playerId, tile, decision, cost) => {
    if (decision === 'SKIP') return state;
    playCashRegister();

    const players = state.players.map((p) => ({ ...p }));
    const properties = { ...state.properties };
    const me = players.find((p) => p.id === playerId);
    if (!me || me.cash < cost) return state;

    me.cash -= cost;
    const prevProp = properties[tile.id];
    let newLevel = 1;
    let actionWord = 'membeli';

    if (decision === 'UPGRADE' && prevProp) {
      newLevel = Math.min(3, prevProp.level + 1);
      actionWord = newLevel === 3 ? 'membangun LANDMARK di' : 'meng-upgrade';
    } else if (decision === 'TAKEOVER' && prevProp) {
      newLevel = prevProp.level;
      actionWord = 'mengakuisisi paksa (Takeover)';
      const oldOwner = players.find((p) => p.id === prevProp.ownerId);
      if (oldOwner) {
        oldOwner.cash += Math.round(cost * 0.65);
        oldOwner.emotion = 'angry';
        oldOwner.bubble = `${tile.short} direbut!`;
      }
    }

    properties[tile.id] = { ownerId: me.id, level: newLevel };
    me.emotion = newLevel === 3 ? 'wink' : 'happy';
    me.bubble =
      newLevel === 3 ? `LANDMARK ${tile.short}!` : `${decision} ${tile.short}!`;

    if (newLevel === 3) {
      spawnPopup(me.id, '★ LANDMARK!', '#ffb800');
      const char = CHARACTER_MAP[me.charId];
      triggerCutIn({
        character: char,
        title: `LANDMARK // ${tile.name}`,
        subtitle: `Sewa distrik ${tile.short} melonjak drastis & kebal Takeover!`,
        accentColor: char.accentColor,
      });
    } else {
      spawnPopup(me.id, `${decision} -$${cost}`, '#00d4ff');
    }

    return appendLog(
      { ...state, players, properties },
      `${me.name} ${actionWord} ${tile.name} ($${cost}).`,
      newLevel === 3 ? 'skill' : 'good'
    );
  };

  const applyChanceCardState = (state, playerId, card) => {
    const players = state.players.map((p) => ({ ...p }));
    const properties = { ...state.properties };
    let vaultPool = state.vaultPool;
    const me = players.find((p) => p.id === playerId);
    if (!me) return state;

    if (card.kind === 'negative' && me.charId === 'maomao' && !me.immunityUsed) {
      me.immunityUsed = true;
      me.emotion = 'wink';
      me.bubble = 'Herbal Immunity!';
      return appendLog(
        { ...state, players },
        `${me.name} menahan efek kartu [${card.title}] dengan Herbal Immunity!`,
        'skill'
      );
    }

    switch (card.effect) {
      case 'CASH':
        playCashRegister();
        me.cash += card.amount;
        me.emotion = 'happy';
        me.bubble = `+$${card.amount}!`;
        break;
      case 'SHIELD':
        playCashRegister();
        me.shields += 1;
        me.emotion = 'wink';
        me.bubble = 'Dapat Rent Shield!';
        break;
      case 'FREE_UPGRADE': {
        const myProps = Object.entries(properties).filter(
          ([, p]) => p.ownerId === me.id && p.level < 3
        );
        if (myProps.length > 0) {
          const [tId, prop] = myProps[0];
          properties[tId] = { ...prop, level: prop.level + 1 };
          me.emotion = 'happy';
          me.bubble = `${BOARD_TILES[Number(tId)].short} naik level!`;
        } else {
          me.cash += 200;
          me.emotion = 'happy';
          me.bubble = 'Renovasi +$200!';
        }
        playCashRegister();
        break;
      }
      case 'GOTO':
        me.tile = card.targetTile;
        me.emotion = 'wink';
        me.bubble = `Teleport ke ${BOARD_TILES[card.targetTile].short}!`;
        break;
      case 'TAX_TO_VAULT': {
        playRentHit();
        const paid = Math.min(me.cash, card.amount);
        me.cash -= paid;
        vaultPool += paid;
        me.emotion = 'sad';
        me.bubble = `-$${paid} ke Vault`;
        break;
      }
      case 'GOTO_JAIL':
        playJailSiren();
        me.tile = 6;
        me.jailTurns = 2;
        me.emotion = 'angry';
        me.bubble = 'Masuk Detention!';
        break;
      default:
        break;
    }

    return appendLog(
      { ...state, players, properties, vaultPool },
      `${me.name} menarik Chance [${card.title}].`,
      card.kind === 'positive' ? 'good' : 'danger'
    );
  };

  const resolveTileLanding = async (stateAfterMove, playerId) => {
    if (!mountedRef.current) return;
    let state = stateAfterMove;
    const player = state.players.find((p) => p.id === playerId);
    if (!player || player.bankrupt) {
      advanceTurn(state);
      return;
    }

    const tile = BOARD_TILES[player.tile];

    if (
      player.charId === 'milanomochi' &&
      (tile.type === 'CHANCE' || tile.type === 'CASINO' || tile.type === 'SUBWAY_WARP')
    ) {
      state = {
        ...state,
        players: state.players.map((p) =>
          p.id === player.id
            ? { ...p, cash: p.cash + 120, emotion: 'happy', bubble: 'Mana Blessing +$120!' }
            : p
        ),
      };
      state = appendLog(state, `${player.name} memicu pasif Mana Blessing (+$120)!`, 'skill');
    }

    if (tile.type === 'START') {
      const salary = 400 + (player.charId === 'soul-king' ? 180 : 0);
      playCashRegister();
      spawnPopup(player.id, `+$${salary} PAYDAY!`, '#d8fa00');
      state = {
        ...state,
        players: state.players.map((p) =>
          p.id === player.id
            ? { ...p, cash: p.cash + salary, emotion: 'happy', bubble: `Payday +$${salary}!` }
            : p
        ),
      };
      state = appendLog(state, `${player.name} mendarat di START & mendapat +$${salary}!`, 'good');
      advanceTurn(state);
      return;
    }

    if (tile.type === 'VAULT') {
      const pot = state.vaultPool;
      playCashRegister();
      spawnPopup(player.id, `★ +$${pot} VAULT!`, '#ffb800');
      state = {
        ...state,
        vaultPool: 200,
        players: state.players.map((p) =>
          p.id === player.id
            ? { ...p, cash: p.cash + pot, emotion: 'happy', bubble: `JACKPOT +$${pot}!` }
            : p
        ),
      };
      state = appendLog(state, `★ ${player.name} menyapu bersih JACKPOT VAULT sebesar +$${pot}!`, 'good');
      advanceTurn(state);
      return;
    }

    if (tile.type === 'DETENTION') {
      playJailSiren();
      state = {
        ...state,
        players: state.players.map((p) =>
          p.id === player.id
            ? { ...p, jailTurns: 2, emotion: 'angry', bubble: 'Tertahan di Detention!' }
            : p
        ),
      };
      state = appendLog(state, `${player.name} masuk HOLLOW DETENTION (tahan 2 giliran).`, 'danger');
      advanceTurn(state);
      return;
    }

    if (tile.type === 'TAX') {
      if (player.charId === 'maomao' && !player.immunityUsed) {
        state = {
          ...state,
          players: state.players.map((p) =>
            p.id === player.id
              ? { ...p, immunityUsed: true, emotion: 'wink', bubble: 'Kebal Pajak 1x!' }
              : p
          ),
        };
        state = appendLog(state, `${player.name} kebal dari Pajak Syndicate (Herbal Immunity)!`, 'skill');
        advanceTurn(state);
        return;
      }
      const tax = Math.max(150, Math.round(player.cash * 0.12));
      playRentHit();
      const res = resolvePayment(state, player.id, 'VAULT', tax);
      spawnPopup(player.id, `-$${res.paidAmount} TAX`, '#fb923c');
      state = updatePlayerMood(res.state, player.id, 'sad', `Bayar Pajak -$${res.paidAmount}`);
      state = appendLog(
        state,
        `${player.name} membayar Pajak Syndicate $${res.paidAmount} ke Jackpot Vault.`,
        'warn'
      );
      advanceTurn(state);
      return;
    }

    if (tile.type === 'SUBWAY_WARP') {
      if (player.isAI) {
        const freeProps = BOARD_TILES.filter((t) => t.type === 'PROPERTY' && !state.properties[t.id]);
        const target = freeProps.length > 0 ? freeProps[Math.floor(Math.random() * freeProps.length)].id : 12;
        state = {
          ...state,
          players: state.players.map((p) =>
            p.id === player.id
              ? { ...p, tile: target, emotion: 'wink', bubble: `Warp ke ${BOARD_TILES[target].short}!` }
              : p
          ),
        };
        state = appendLog(state, `${player.name} terbang via Subway Warp ke ${BOARD_TILES[target].name}!`, 'info');
        setGame(state);
        await sleep(aiThinkDelay);
        await resolveTileLanding(state, player.id);
        return;
      }

      setGame(state);
      setPhase('WARP_SELECT');
      return;
    }

    if (tile.type === 'CHANCE') {
      const card = CHANCE_CARDS[Math.floor(Math.random() * CHANCE_CARDS.length)];
      if (player.isAI) {
        state = applyChanceCardState(state, player.id, card);
        setGame(state);
        await sleep(aiThinkDelay);
        if (card.effect === 'GOTO') {
          await resolveTileLanding(state, player.id);
        } else {
          advanceTurn(state);
        }
        return;
      }

      setGame(state);
      setPhase('MODAL');
      setActiveModal({ type: 'CHANCE', card, player });
      return;
    }

    if (tile.type === 'CASINO') {
      if (player.isAI) {
        if (player.cash >= 250) {
          const win = Math.random() < 0.5;
          const delta = win ? 170 : -150;
          state = {
            ...state,
            players: state.players.map((p) =>
              p.id === player.id
                ? {
                    ...p,
                    cash: p.cash + delta,
                    emotion: win ? 'happy' : 'sad',
                    bubble: win ? 'Menang Casino +$170!' : 'Kalah Casino -$150',
                  }
                : p
            ),
          };
          state = appendLog(
            state,
            `${player.name} bertaruh di Fortuna Casino & ${win ? 'MENANG +$170!' : 'kalah -$150.'}`,
            win ? 'good' : 'warn'
          );
        }
        advanceTurn(state);
        return;
      }

      setGame(state);
      setPhase('MODAL');
      setActiveModal({ type: 'CASINO', player });
      return;
    }

    if (tile.type === 'PROPERTY') {
      const prop = state.properties[tile.id];

      if (prop && prop.ownerId !== player.id) {
        const owner = state.players.find((p) => p.id === prop.ownerId);
        if (owner && !owner.bankrupt) {
          if (player.shields > 0) {
            spawnPopup(player.id, 'SHIELD!', '#22d3ee');
            state = {
              ...state,
              players: state.players.map((p) =>
                p.id === player.id
                  ? { ...p, shields: p.shields - 1, emotion: 'wink', bubble: 'Shield Aktif! Gratis!' }
                  : p
              ),
            };
            state = appendLog(
              state,
              `${player.name} menggunakan RENT SHIELD & bebas sewa di ${tile.name}!`,
              'skill'
            );
          } else {
            const rent = calculatePropertyRent(tile, prop, owner, player, state.properties);
            playRentHit();
            const payRes = resolvePayment(state, player.id, owner.id, rent);
            spawnPopup(player.id, `-$${payRes.paidAmount} RENT`, '#ff2a55');
            spawnPopup(owner.id, `+$${payRes.paidAmount}`, '#22c55e');
            state = payRes.state;
            if (!payRes.wentBankrupt) {
              state = updatePlayerMood(state, player.id, 'surprised', `Bayar sewa -$${payRes.paidAmount}!`);
            }
            state = appendLog(
              state,
              `${player.name} membayar sewa $${payRes.paidAmount} kepada ${owner.name} (${tile.name}).`,
              'warn'
            );
            setGame(state);

            const refreshed = state.players.find((p) => p.id === player.id);
            if (!refreshed || refreshed.bankrupt) {
              advanceTurn(state);
              return;
            }
          }
        }
      }

      const latestPlayer = state.players.find((p) => p.id === player.id);
      const latestProp = state.properties[tile.id];

      let mode = null;
      let cost = 0;
      const currentLevel = latestProp?.level || 0;
      const ownerId = latestProp?.ownerId || null;

      if (!latestProp) {
        mode = 'BUY';
        cost = calculatePropertyBuyPrice(tile, latestPlayer);
      } else if (latestProp.ownerId === latestPlayer.id && latestProp.level < 3) {
        mode = 'UPGRADE';
        cost = calculatePropertyUpgradeCost(tile, latestPlayer);
      } else if (latestProp.ownerId !== latestPlayer.id && latestProp.level < 3) {
        const ownerObj = state.players.find((p) => p.id === latestProp.ownerId);
        mode = 'TAKEOVER';
        cost = calculateTakeoverCost(tile, latestProp, ownerObj, latestPlayer);
      }

      if (!mode) {
        advanceTurn(state);
        return;
      }

      if (latestPlayer.isAI) {
        const aiDecision = decideAiPropertyAction(state, latestPlayer, tile);
        if (aiDecision !== 'SKIP' && latestPlayer.cash >= cost) {
          state = applyPropertyDecision(state, latestPlayer.id, tile, aiDecision, cost);
        }
        setGame(state);
        await sleep(aiThinkDelay);
        advanceTurn(state);
        return;
      }

      const nextLevel = mode === 'BUY' ? 1 : mode === 'UPGRADE' ? currentLevel + 1 : currentLevel;
      const rentPreview = calculatePropertyRent(
        tile,
        { ownerId: latestPlayer.id, level: nextLevel },
        latestPlayer,
        null,
        { ...state.properties, [tile.id]: { ownerId: latestPlayer.id, level: nextLevel } }
      );

      setGame(state);
      setPhase('MODAL');
      setActiveModal({
        type: 'PROPERTY',
        tile,
        mode,
        cost,
        currentLevel,
        ownerId,
        rentPreview,
        player: latestPlayer,
      });
    }
  };

  const executeRollDiceHost = async () => {
    if (phaseRef.current !== 'TURN_START') return;
    const p = gameRef.current.players[gameRef.current.currentPlayerIndex];
    if (!p || p.bankrupt) return;

    if (p.jailTurns > 0) {
      if (p.isAI) {
        const bail = 150;
        const d1 = Math.floor(Math.random() * 6) + 1;
        const d2 = Math.floor(Math.random() * 6) + 1;
        if (d1 === d2 || p.cash >= bail + 250) {
          let next = {
            ...gameRef.current,
            players: gameRef.current.players.map((pl) =>
              pl.id === p.id
                ? {
                    ...pl,
                    jailTurns: 0,
                    cash: d1 === d2 ? pl.cash : pl.cash - bail,
                    emotion: 'wink',
                    bubble: d1 === d2 ? 'Double! Bebas!' : `Tebus $${bail}`,
                  }
                : pl
            ),
          };
          next = appendLog(
            next,
            `${p.name} bebas dari Detention (${d1 === d2 ? 'Double!' : `Bayar $${bail}`}).`,
            'info'
          );
          setGame(next);
          setDice([d1, d2]);
          const moved = await movePlayerSteps(p.id, d1 + d2, d1 + d2 >= 8 || d1 === d2);
          if (moved) await resolveTileLanding(moved, p.id);
        } else {
          let next = {
            ...gameRef.current,
            players: gameRef.current.players.map((pl) =>
              pl.id === p.id
                ? { ...pl, jailTurns: pl.jailTurns - 1, emotion: 'sad', bubble: 'Masih ditahan...' }
                : pl
            ),
          };
          next = appendLog(next, `${p.name} gagal melempar Double di Detention.`, 'warn');
          advanceTurn(next);
        }
        return;
      }

      setPhase('MODAL');
      setActiveModal({
        type: 'JAIL',
        player: p,
        bailCost: 150,
      });
      return;
    }

    setPhase('ROLLING');
    playDiceRoll();

    for (let i = 0; i < 6; i++) {
      setDice([Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1]);
      await sleep(65);
      if (!mountedRef.current) return;
    }

    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const total = d1 + d2;
    const isDouble = d1 === d2;
    const isRun = total >= 8 || isDouble;
    setDice([d1, d2]);

    const nextState = appendLog(
      gameRef.current,
      `${p.name} melempar dadu [${d1} + ${d2} = ${total}]${isDouble ? ' (DOUBLE!)' : ''}!`,
      isDouble ? 'skill' : 'info'
    );
    setGame(nextState);

    const afterMove = await movePlayerSteps(p.id, total, isRun);
    if (afterMove) {
      await resolveTileLanding(afterMove, p.id);
    }
  };

  const executeModalDecisionHost = async (payload, modalSnapshot = modalRef.current) => {
    const modal = modalSnapshot;
    if (!modal) return;

    if (modal.type === 'PROPERTY') {
      setActiveModal(null);
      const updated = applyPropertyDecision(
        gameRef.current,
        modal.player.id,
        modal.tile,
        payload.decision,
        modal.cost
      );
      advanceTurn(updated);
      return;
    }

    if (modal.type === 'CASINO') {
      setActiveModal(null);
      if (payload.decision === 'SKIP') {
        advanceTurn(gameRef.current);
        return;
      }
      const delta = payload.win ? 170 : -payload.bet;
      if (payload.win) playCashRegister();
      else playRentHit();
      let updated = {
        ...gameRef.current,
        players: gameRef.current.players.map((p) =>
          p.id === modal.player.id
            ? {
                ...p,
                cash: p.cash + delta,
                emotion: payload.win ? 'happy' : 'sad',
                bubble: payload.win ? 'Casino Menang +$170!' : 'Casino Melayang -$150',
              }
            : p
        ),
      };
      updated = appendLog(
        updated,
        `${modal.player.name} bermain di Fortuna Casino: ${payload.win ? 'MENANG +$170!' : 'kalah -$150.'}`,
        payload.win ? 'good' : 'warn'
      );
      advanceTurn(updated);
      return;
    }

    if (modal.type === 'CHANCE') {
      setActiveModal(null);
      const updated = applyChanceCardState(gameRef.current, modal.player.id, modal.card);
      setGame(updated);
      if (modal.card.effect === 'GOTO') {
        await sleep(320);
        await resolveTileLanding(updated, modal.player.id);
      } else {
        advanceTurn(updated);
      }
      return;
    }

    if (modal.type === 'JAIL') {
      setActiveModal(null);
      const p = modal.player;
      if (payload.decision === 'PAY_BAIL') {
        playCashRegister();
        let next = {
          ...gameRef.current,
          players: gameRef.current.players.map((pl) =>
            pl.id === p.id
              ? {
                  ...pl,
                  cash: pl.cash - modal.bailCost,
                  jailTurns: 0,
                  emotion: 'wink',
                  bubble: `Tebus $${modal.bailCost}!`,
                }
              : pl
          ),
        };
        next = appendLog(next, `${p.name} membayar tebusan $${modal.bailCost} dan bebas!`, 'info');
        setGame(next);
        setPhase('TURN_START');
        return;
      }

      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      setDice([d1, d2]);
      if (d1 === d2) {
        let next = {
          ...gameRef.current,
          players: gameRef.current.players.map((pl) =>
            pl.id === p.id
              ? { ...pl, jailTurns: 0, emotion: 'happy', bubble: 'DOUBLE! Bebas!' }
              : pl
          ),
        };
        next = appendLog(next, `${p.name} melempar DOUBLE [${d1},${d2}] dan bebas!`, 'good');
        setGame(next);
        const afterMove = await movePlayerSteps(p.id, d1 + d2, true);
        if (afterMove) await resolveTileLanding(afterMove, p.id);
      } else {
        let next = {
          ...gameRef.current,
          players: gameRef.current.players.map((pl) =>
            pl.id === p.id
              ? { ...pl, jailTurns: pl.jailTurns - 1, emotion: 'sad', bubble: `Dadu [${d1},${d2}] gagal` }
              : pl
          ),
        };
        next = appendLog(next, `${p.name} melempar [${d1},${d2}] — belum Double.`, 'warn');
        advanceTurn(next);
      }
    }
  };

  const executeWarpHost = async (targetTileId) => {
    if (phaseRef.current !== 'WARP_SELECT') return;
    const p = gameRef.current.players[gameRef.current.currentPlayerIndex];
    if (!p || p.isAI) return;

    playUiClick(860);
    let next = {
      ...gameRef.current,
      players: gameRef.current.players.map((pl) =>
        pl.id === p.id
          ? { ...pl, tile: targetTileId, emotion: 'wink', bubble: `Warp ke ${BOARD_TILES[targetTileId].short}!` }
          : pl
      ),
    };
    next = appendLog(next, `${p.name} terbang via Subway Warp ke ${BOARD_TILES[targetTileId].name}!`, 'skill');
    setGame(next);
    await sleep(240);
    await resolveTileLanding(next, p.id);
  };

  const executeSkillHost = (playerId) => {
    if (phaseRef.current !== 'TURN_START') return;
    const res = executeActiveSkill(gameRef.current, playerId);
    if (!res.triggered) return;
    spawnPopup(playerId, `⚡ ${res.skill.activeName}`, '#d8fa00');
    setGame(res.state);
    triggerCutIn({
      character: res.char,
      title: res.skill.activeName,
      subtitle: res.skill.activeDesc,
      accentColor: res.char.accentColor,
    });
  };

  // Host Listener: Menerima intent dari Client & mendeteksi teman yang putus koneksi
  const hostHandlersRef = useRef({});
  hostHandlersRef.current = {
    executeRollDiceHost,
    executeModalDecisionHost,
    executeWarpHost,
    executeSkillHost,
    applyPlayerEmoteLocal,
    advanceTurn,
  };

  useEffect(() => {
    if (!isMabar || !session) return undefined;

    if (isHost) {
      return session.addListener({
        onMessage: (pkt, senderId) => {
          const pid = pkt.peerId || senderId;
          const activeP = gameRef.current.players[gameRef.current.currentPlayerIndex];

          if (pkt.type === 'PLAYER_EMOTE' && pkt.playerId) {
            hostHandlersRef.current.applyPlayerEmoteLocal(pkt.playerId, pkt.emotion, pkt.label);
            return;
          }

          if (pkt.type === 'CLIENT_INTENT') {
            if (!activeP || activeP.peerId !== pid) return;
            if (pkt.action === 'ROLL_DICE') {
              hostHandlersRef.current.executeRollDiceHost();
            } else if (pkt.action === 'TRIGGER_SKILL') {
              hostHandlersRef.current.executeSkillHost(activeP.id);
            } else if (pkt.action === 'SELECT_WARP') {
              hostHandlersRef.current.executeWarpHost(pkt.payload);
            } else if (pkt.action === 'MODAL_ACTION') {
              hostHandlersRef.current.executeModalDecisionHost(pkt.payload, modalRef.current);
            }
          }
        },
        onPeerDisconnect: (pid) => {
          const leftPlayer = gameRef.current.players.find((p) => p.peerId === pid && !p.isAI);
          if (!leftPlayer) return;
          let updated = {
            ...gameRef.current,
            players: gameRef.current.players.map((p) =>
              p.id === leftPlayer.id
                ? { ...p, isAI: true, emotion: 'surprised', bubble: 'Putus -> Bot AI Takeover' }
                : p
            ),
          };
          updated = appendLog(
            updated,
            `${leftPlayer.name} terputus dari Room! Slot diambil alih sementara oleh AI.`,
            'warn'
          );
          setGame(updated);

          const activeP = updated.players[updated.currentPlayerIndex];
          if (activeP?.id === leftPlayer.id && (phaseRef.current === 'MODAL' || phaseRef.current === 'WARP_SELECT')) {
            setActiveModal(null);
            hostHandlersRef.current.advanceTurn(updated);
          }
        },
      });
    }

    // CLIENT LISTENER
    return session.addListener({
      onMessage: (pkt) => {
        if (pkt.type === 'STATE_SYNC') {
          if (pkt.game) setGame(pkt.game);
          if (pkt.phase) {
            setPhase(pkt.phase);
            if (pkt.phase === 'GAME_OVER') {
              playMonopolyVictory(pkt.game?.winner?.id === myPlayerId);
            }
          }
          if (pkt.dice) setDice(pkt.dice);
          if ('movingPlayerId' in pkt) setMovingPlayerId(pkt.movingPlayerId);
          if (pkt.movingAnimState) setMovingAnimState(pkt.movingAnimState);
          if ('justSteppedTileId' in pkt) setJustSteppedTileId(pkt.justSteppedTileId);
          if (pkt.justSteppedColor) setJustSteppedColor(pkt.justSteppedColor);
          if ('activeModal' in pkt) setActiveModal(pkt.activeModal);
          if (typeof pkt.turnTimeLeft === 'number') setTurnTimeLeft(pkt.turnTimeLeft);
          if (pkt.speed) setSpeed(pkt.speed);
        } else if (pkt.type === 'SPAWN_POPUP') {
          spawnPopup(pkt.playerId, pkt.text, pkt.color, true);
        } else if (pkt.type === 'SKILL_CUTIN') {
          setCutIn(pkt.cutIn);
        }
      },
      onError: () => {
        // Ignore non-fatal socket hiccups
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMabar, isHost, session, myPlayerId]);

  // Host AFK 25s Turn Timer untuk Mode Mabar
  useEffect(() => {
    if (!isMabar || !isHost) return undefined;
    if (!currentPlayer || currentPlayer.isAI) return undefined;
    if (phase !== 'TURN_START' && phase !== 'MODAL' && phase !== 'WARP_SELECT') return undefined;

    setTurnTimeLeft(25);
    const interval = setInterval(() => {
      setTurnTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (phaseRef.current === 'TURN_START') {
            hostHandlersRef.current.executeRollDiceHost();
          } else if (phaseRef.current === 'WARP_SELECT') {
            hostHandlersRef.current.executeWarpHost(12);
          } else if (phaseRef.current === 'MODAL' && modalRef.current) {
            const m = modalRef.current;
            const autoDecision =
              m.type === 'JAIL' ? 'ROLL_JAIL' : m.type === 'CHANCE' ? 'APPLY_CARD' : 'SKIP';
            hostHandlersRef.current.executeModalDecisionHost({ decision: autoDecision }, m);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isMabar, isHost, phase, game.currentPlayerIndex, game.turn, currentPlayer?.id, currentPlayer?.isAI]);

  // Trigger giliran AI otomatis di Host saat TURN_START
  useEffect(() => {
    if (!isHost) return undefined;
    if (phase !== 'TURN_START') return undefined;
    if (!currentPlayer || !currentPlayer.isAI || currentPlayer.bankrupt) return undefined;

    const timer = setTimeout(async () => {
      if (!mountedRef.current) return;
      if (currentPlayer.skillCooldown === 0 && Math.random() < 0.45) {
        const res = executeActiveSkill(gameRef.current, currentPlayer.id);
        if (res.triggered) {
          setGame(res.state);
          triggerCutIn({
            character: res.char,
            title: res.skill.activeName,
            subtitle: res.skill.activeDesc,
            accentColor: res.char.accentColor,
          });
          await sleep(1400);
          if (!mountedRef.current) return;
        }
      }
      executeRollDiceHost();
    }, aiThinkDelay);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHost, phase, game.currentPlayerIndex, game.turn]);

  // Unified User Actions (dispatch locally if Host, or send CLIENT_INTENT if Client)
  const handleRollDice = () => {
    if (!isMyTurn || phase !== 'TURN_START') return;
    if (isHost) {
      executeRollDiceHost();
    } else {
      playUiClick(820);
      session?.sendToHost({ type: 'CLIENT_INTENT', peerId: myPeerId, action: 'ROLL_DICE' });
    }
  };

  const handleTriggerHumanSkill = () => {
    if (!isMyTurn || phase !== 'TURN_START') return;
    if (isHost) {
      executeSkillHost(myPlayerId);
    } else {
      playUiClick(880);
      session?.sendToHost({ type: 'CLIENT_INTENT', peerId: myPeerId, action: 'TRIGGER_SKILL' });
    }
  };

  const handleSelectWarpTile = (targetTileId) => {
    if (!isMyTurn || phase !== 'WARP_SELECT') return;
    if (isHost) {
      executeWarpHost(targetTileId);
    } else {
      playUiClick(860);
      session?.sendToHost({
        type: 'CLIENT_INTENT',
        peerId: myPeerId,
        action: 'SELECT_WARP',
        payload: targetTileId,
      });
    }
  };

  const handleModalAction = (payload) => {
    const modal = activeModal;
    if (!modal) return;

    if (modal.type === 'GAME_OVER') {
      if (!rewardsClaimedRef.current) {
        rewardsClaimedRef.current = true;
        const personalizedRewards = isMabar
          ? calculateMatchGachaRewards(gameRef.current, modal.winner, myPlayerId)
          : modal.rewards;
        onClaimRewards(personalizedRewards);
      }
      setActiveModal(null);
      if (payload.decision === 'PLAY_AGAIN' && !isMabar) {
        rewardsClaimedRef.current = false;
        setGame(createInitialGameState(config));
        setPhase('TURN_START');
        setDice([1, 1]);
      } else {
        onBackToGacha();
      }
      return;
    }

    if (modal.player?.id !== myPlayerId) return;

    if (isHost) {
      executeModalDecisionHost(payload, modal);
    } else {
      playUiClick(760);
      session?.sendToHost({
        type: 'CLIENT_INTENT',
        peerId: myPeerId,
        action: 'MODAL_ACTION',
        payload,
      });
    }
  };

  const handleSendEmote = (emotion, label) => {
    if (!myPlayerId) return;
    playUiClick(880);
    setShowEmoteDrawer(false);
    if (isHost) {
      applyPlayerEmoteLocal(myPlayerId, emotion, label);
    } else {
      session?.sendToHost({
        type: 'PLAYER_EMOTE',
        peerId: myPeerId,
        playerId: myPlayerId,
        emotion,
        label,
      });
    }
  };

  // Precompute monopolies for 2D fallback view
  const monopolyGroupsByPlayer = {};
  game.players.forEach((p) => {
    monopolyGroupsByPlayer[p.id] = getPlayerColorMonopolies(game.properties, p.id);
  });

  // Only show interactive ActionModal if GAME_OVER or it's MY modal
  let visibleModal =
    activeModal && (activeModal.type === 'GAME_OVER' || activeModal.player?.id === myPlayerId)
      ? activeModal
      : null;

  if (visibleModal?.type === 'GAME_OVER' && isMabar && myPlayerId) {
    visibleModal = {
      ...visibleModal,
      rewards: calculateMatchGachaRewards(game, visibleModal.winner, myPlayerId),
    };
  }

  // Map 4 corner positions
  const cornerClasses = [
    'top-2.5 left-2.5',
    'top-2.5 right-2.5',
    'bottom-20 left-2.5',
    'bottom-20 right-2.5',
  ];

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#07080d] text-white flex flex-col select-none">
      {/* Slim Top Tactical Bar */}
      <header className="h-12 shrink-0 flex items-center justify-between gap-2 px-3 sm:px-5 bg-black/85 border-b border-white/10 z-30">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              playUiClick(640);
              onBackToGacha();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-white/10 hover:bg-white/20 border border-white/15 -skew-x-6 text-[11px] font-tech font-bold uppercase cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 skew-x-6" />
            <span className="skew-x-6 hidden sm:inline">EXIT // GACHA</span>
            <span className="skew-x-6 sm:hidden">EXIT</span>
          </button>

          {isMabar && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-400/15 border border-cyan-400/45 font-tech text-[10px] font-bold text-cyan-300 shrink-0">
              <Wifi className="w-3 h-3" />
              ROOM {config.roomCode}
            </span>
          )}

          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display italic text-sm sm:text-base text-white uppercase truncate hidden md:inline">
              RUBY GETS RICH
            </span>
            <span className="px-2 py-0.5 rounded bg-[#d8fa00]/15 border border-[#d8fa00]/45 font-tech text-[10px] font-bold text-[#d8fa00] uppercase shrink-0">
              TURN {Math.min(game.turn, game.maxTurns)}/{game.maxTurns}
            </span>
            {isMabar && !currentPlayer?.isAI && (phase === 'TURN_START' || phase === 'MODAL' || phase === 'WARP_SELECT') && (
              <span
                className={`px-2 py-0.5 rounded font-tech text-[10px] font-bold shrink-0 ${
                  turnTimeLeft <= 7
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'bg-white/10 text-white/80'
                }`}
              >
                {turnTimeLeft}s
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Camera Mode Switcher */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-white/5 border border-white/15">
            {[
              { id: 'follow', label: 'FOLLOW', icon: Camera },
              { id: 'wide', label: 'WIDE', icon: Maximize2 },
              { id: '2d', label: '2D', icon: Grid2x2 },
            ].map((cam) => {
              const Icon = cam.icon;
              return (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => {
                    playUiClick(740);
                    setCameraMode(cam.id);
                  }}
                  className={`flex items-center gap-1 px-2 py-1 rounded-full font-tech font-bold text-[10px] uppercase transition-all cursor-pointer ${
                    cameraMode === cam.id
                      ? 'bg-[#d8fa00] text-black'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span className="hidden sm:inline">{cam.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              playUiClick(760);
              setSpeed((s) => (s === 'normal' ? 'fast' : 'normal'));
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 font-tech font-bold text-[10px] uppercase cursor-pointer"
          >
            <Gauge className="w-3 h-3 text-[#d8fa00]" />
            <span className="hidden sm:inline">{speed.toUpperCase()}</span>
          </button>

          {onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 cursor-pointer"
              title={muted ? 'Nyalakan Suara' : 'Bisukan Suara'}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-[#d8fa00]" />}
            </button>
          )}

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={() => {
                playUiClick(780);
                onToggleFullscreen();
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:border-[#d8fa00] border border-white/15 font-tech font-bold text-[10px] cursor-pointer"
              title="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-[#d8fa00]" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{isFullscreen ? 'EXIT FS' : 'FULLSCREEN'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Full-Viewport Center Arena Stage */}
      <main className="flex-1 relative min-h-0 overflow-hidden flex items-center justify-center">
        {cameraMode !== '2d' ? (
          <IsometricBoardScene
            game={game}
            phase={phase}
            dice={dice}
            cameraMode={cameraMode}
            movingPlayerId={movingPlayerId}
            movingAnimState={movingAnimState}
            justSteppedTileId={justSteppedTileId}
            justSteppedColor={justSteppedColor}
            floatingPopups={floatingPopups}
            onSelectWarp={handleSelectWarpTile}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-4 overflow-auto">
            <div className="w-full max-w-[660px] grid grid-cols-7 gap-1.5 p-2.5 rounded-2xl bg-[#0e1017] border-2 border-white/15 shadow-[0_20px_70px_rgba(0,0,0,0.85)]">
              {BOARD_TILES.map((tile) => {
                const prop = game.properties[tile.id];
                const hasFullMonopoly =
                  prop && tile.group
                    ? (monopolyGroupsByPlayer[prop.ownerId] || []).includes(tile.group)
                    : false;
                const playersHere = game.players.filter((p) => !p.bankrupt && p.tile === tile.id);
                return (
                  <MonopolyTile
                    key={tile.id}
                    tile={tile}
                    propState={prop}
                    playersOnTile={playersHere}
                    players={game.players}
                    currentPlayerId={currentPlayer?.id}
                    movingPlayerId={movingPlayerId}
                    movingAnimState={movingAnimState}
                    hasFullMonopoly={hasFullMonopoly}
                    isWarpSelectable={isMyTurn && phase === 'WARP_SELECT' && tile.id !== 18}
                    onSelectWarp={handleSelectWarpTile}
                  />
                );
              })}
              <div
                style={{ gridRow: '2 / span 5', gridColumn: '2 / span 5' }}
                className="rounded-xl bg-[#121520]/95 border border-white/10 p-3 flex flex-col items-center justify-center gap-2 relative"
              >
                <div className="flex items-center gap-1.5 text-[#ffb800] font-tech text-[10px]">
                  <Vault className="w-4 h-4" />
                  <span>VAULT: ${game.vaultPool.toLocaleString('id-ID')}</span>
                </div>
                <Dice3D dice={dice} isRolling={phase === 'ROLLING'} size={34} />
                <div className="font-tech text-[10px] text-white/70">
                  GILIRAN: <strong style={{ color: currentPlayer?.color }}>{currentPlayer?.name}</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4-Corner Floating Player HUD Docks (Desktop/Tablet) */}
        <div className="hidden md:block pointer-events-none absolute inset-0 z-20">
          {game.players.map((p, idx) => (
            <div key={p.id} className={`pointer-events-auto absolute ${cornerClasses[idx] || 'top-2.5 left-2.5'}`}>
              <PlayerHudCard
                player={p}
                properties={game.properties}
                isCurrentTurn={currentPlayer?.id === p.id}
                isMe={p.id === myPlayerId}
                canUseActiveSkill={isMyTurn && phase === 'TURN_START' && currentPlayer?.id === p.id}
                onTriggerSkill={handleTriggerHumanSkill}
                compactDock={true}
              />
            </div>
          ))}
        </div>

        {/* Mobile Compact Player Strip at Top */}
        <div className="md:hidden absolute top-2 left-2 right-2 z-20 flex items-center gap-1.5 overflow-x-auto pointer-events-auto">
          {game.players.map((p) => (
            <div
              key={p.id}
              className={`shrink-0 px-2.5 py-1.5 rounded-lg border bg-black/85 backdrop-blur-md text-[10px] ${
                currentPlayer?.id === p.id ? 'border-[#d8fa00]' : 'border-white/15'
              }`}
            >
              <div className="font-display italic truncate max-w-[84px]" style={{ color: p.color }}>
                {p.nickname || p.name}
              </div>
              <div className="font-tech font-bold text-[#d8fa00]">${p.cash}</div>
            </div>
          ))}
        </div>

        {/* Waiting For Friend Banner (in Mabar when it's another human's modal/turn) */}
        {isMabar && !isMyTurn && currentPlayer && !currentPlayer.isAI && (phase === 'MODAL' || phase === 'WARP_SELECT') && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-black/85 border border-cyan-400/50 shadow-xl font-tech text-xs text-cyan-200 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span>Menunggu keputusan <strong>{currentPlayer.name}</strong>... ({turnTimeLeft}s)</span>
          </div>
        )}

        {/* Collapsible Floating Event Log Drawer */}
        {showLogDrawer && (
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 w-[92vw] max-w-lg z-30 rounded-2xl bg-[#0e1018]/95 border border-white/20 p-3 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-white/10">
              <span className="font-tech font-bold text-[10px] tracking-widest text-[#d8fa00] uppercase">
                LIVE MATCH LOG
              </span>
              <button
                type="button"
                onClick={() => setShowLogDrawer(false)}
                className="font-tech text-[10px] text-white/60 hover:text-white cursor-pointer"
              >
                TUTUP
              </button>
            </div>
            <div className="max-h-44 overflow-y-auto space-y-1 text-[11px]">
              {game.logs.map((entry) => (
                <div
                  key={entry.id}
                  className={
                    entry.tone === 'skill'
                      ? 'text-[#d8fa00]'
                      : entry.tone === 'good'
                        ? 'text-green-300'
                        : entry.tone === 'warn'
                          ? 'text-amber-300'
                          : entry.tone === 'danger'
                            ? 'text-red-400'
                            : 'text-white/75'
                  }
                >
                  &bull; {entry.text}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Floating Emote Picker Drawer */}
        {showEmoteDrawer && myPlayer && (
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30">
            <EmotePicker
              charId={myPlayer.charId}
              accentColor={myPlayer.color}
              compact={true}
              onSendEmote={handleSendEmote}
            />
          </div>
        )}

        {/* Bottom-Center Command Console */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 rounded-2xl bg-[#10131e]/95 border-2 border-white/20 shadow-[0_12px_40px_rgba(0,0,0,0.85)] backdrop-blur-md max-w-[96vw]">
          {phase === 'WARP_SELECT' && isMyTurn ? (
            <div className="px-3 py-1 rounded-xl bg-cyan-500/20 border border-cyan-400 text-cyan-200 font-tech text-xs flex items-center gap-2 animate-pulse">
              <Plane className="w-4 h-4" />
              <span>SUBWAY WARP: Klik petak mana saja di papan!</span>
            </div>
          ) : (
            <>
              <Dice3D dice={dice} isRolling={phase === 'ROLLING'} size={28} />
              <button
                type="button"
                disabled={!isMyTurn || phase !== 'TURN_START'}
                onClick={handleRollDice}
                className={`flex items-center gap-2 px-4 sm:px-6 py-2 -skew-x-6 font-display italic text-xs sm:text-sm tracking-wider transition-all ${
                  isMyTurn && phase === 'TURN_START'
                    ? 'bg-[#d8fa00] hover:bg-white text-black shadow-[0_0_24px_rgba(216,250,0,0.5)] active:scale-95 cursor-pointer'
                    : 'bg-white/10 text-white/45 cursor-not-allowed'
                }`}
              >
                <Dices className="w-4 h-4 skew-x-6" />
                <span className="skew-x-6">
                  {phase === 'ROLLING'
                    ? 'KOCOK...'
                    : phase === 'MOVING'
                      ? 'JALAN...'
                      : isMyTurn
                        ? 'ROLL DICE'
                        : `GILIRAN ${currentPlayer?.name || '...'}`}
                </span>
              </button>
            </>
          )}

          {myPlayer && !myPlayer.bankrupt && (
            <button
              type="button"
              disabled={!isMyTurn || phase !== 'TURN_START' || myPlayer.skillCooldown > 0}
              onClick={handleTriggerHumanSkill}
              className={`flex items-center gap-1 px-2.5 py-2 rounded-xl border font-tech font-bold text-[10px] uppercase transition-all ${
                isMyTurn && phase === 'TURN_START' && myPlayer.skillCooldown === 0
                  ? 'bg-amber-400/20 border-[#d8fa00] text-[#d8fa00] hover:bg-[#d8fa00] hover:text-black cursor-pointer'
                  : 'bg-white/5 border-white/10 text-white/40 cursor-not-allowed'
              }`}
              title="Aktifkan Skill Karakter"
            >
              <Zap className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {myPlayer.skillCooldown > 0 ? `CD ${myPlayer.skillCooldown}` : 'SKILL'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playUiClick(740);
              setShowLogDrawer(false);
              setShowEmoteDrawer((s) => !s);
            }}
            className={`flex items-center gap-1 px-2.5 py-2 rounded-xl border font-tech font-bold text-[10px] uppercase cursor-pointer ${
              showEmoteDrawer
                ? 'bg-cyan-400 text-black border-cyan-300'
                : 'bg-white/10 border-white/15 text-white/80 hover:border-cyan-400'
            }`}
            title="Kirim Emote Ekspresi"
          >
            <Smile className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">EMOTE</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playUiClick(700);
              setShowEmoteDrawer(false);
              setShowLogDrawer((s) => !s);
            }}
            className={`flex items-center gap-1 px-2.5 py-2 rounded-xl border font-tech font-bold text-[10px] uppercase cursor-pointer ${
              showLogDrawer
                ? 'bg-[#d8fa00] text-black border-[#d8fa00]'
                : 'bg-white/10 border-white/15 text-white/80 hover:border-[#d8fa00]'
            }`}
            title="Lihat Log Kejadian"
          >
            <ScrollText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">LOG</span>
          </button>
        </div>
      </main>

      {/* Modals & Skill Cut-In */}
      <ActionModal modal={visibleModal} players={game.players} onAction={handleModalAction} />
      <SkillCutIn cutIn={cutIn} onClose={() => setCutIn(null)} />
    </div>
  );
}
