import React, { useEffect, useState } from 'react';
import { BANNERS } from './data/characters';
import { executeSignalSearch } from './utils/gachaEngine';
import {
  getAudioMuted,
  getBgmVolume,
  initBgm,
  setAudioMuted,
  setBgmVolume,
  tryPlayBgm,
} from './utils/soundEffects';
import BannerLobby from './components/BannerLobby';
import TVWallSequence from './components/TVWallSequence';
import RevealSequence from './components/RevealSequence';
import PullSummary from './components/PullSummary';
import { CollectionModal, DetailsModal, HistoryModal } from './components/Modals';
import MonopolySetup from './components/monopoly/MonopolySetup';
import MonopolyBoard from './components/monopoly/MonopolyBoard';

const STORAGE_KEY = 'ruby-gets-rich-signal-search-v1';

const DEFAULT_SAVE_STATE = {
  tapes: 20,
  rubyChips: 4800,
  inventory: {},
  pity: {
    apex: { sPity: 0, aPity: 0, guaranteedFeaturedS: false, guaranteedFeaturedA: false },
    fantasy: { sPity: 0, aPity: 0, guaranteedFeaturedS: false, guaranteedFeaturedA: false },
    standard: { sPity: 0, aPity: 0, guaranteedFeaturedS: false, guaranteedFeaturedA: false },
  },
  history: [],
};

function loadSaveState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE_STATE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SAVE_STATE,
      ...parsed,
      pity: {
        ...DEFAULT_SAVE_STATE.pity,
        ...(parsed.pity || {}),
      },
    };
  } catch {
    return DEFAULT_SAVE_STATE;
  }
}

export default function App() {
  const [save, setSave] = useState(loadSaveState);
  const [activeBannerId, setActiveBannerId] = useState('apex');
  const [preferredFeaturedS, setPreferredFeaturedS] = useState(null);
  const [inviteRoomCode, setInviteRoomCode] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('room') || '').trim().toUpperCase();
    } catch {
      return '';
    }
  });
  const [gameMode, setGameMode] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('room') ? 'monopoly-setup' : 'gacha';
    } catch {
      return 'gacha';
    }
  }); // 'gacha' | 'monopoly-setup' | 'monopoly-play'
  const [monopolyConfig, setMonopolyConfig] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(document.fullscreenElement));
  const [phase, setPhase] = useState('lobby'); // 'lobby' | 'tv' | 'reveal' | 'summary'
  const [currentResults, setCurrentResults] = useState([]);
  const [forceSRank, setForceSRank] = useState(false);
  const [muted, setMuted] = useState(() => getAudioMuted());
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [bgmVolume, setBgmVolumeState] = useState(() => getBgmVolume());
  const [modal, setModal] = useState(null); // null | 'collection' | 'history' | 'details'
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const requestGameFullscreen = () => {
    if (!document.fullscreenElement && document.documentElement?.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      requestGameFullscreen();
    }
  };

  const handleExitMonopoly = () => {
    monopolyConfig?.session?.destroy?.();
    setMonopolyConfig(null);
    setInviteRoomCode('');
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    if (window.location.search.includes('room=')) {
      try {
        window.history.replaceState({}, '', window.location.pathname);
      } catch {
        // ignore
      }
    }
    setGameMode('gacha');
  };

  useEffect(() => {
    const cleanup = initBgm(setBgmPlaying);
    return cleanup;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota errors
    }
  }, [save]);

  const activeBanner = BANNERS.find((b) => b.id === activeBannerId) || BANNERS[0];
  const currentPity = save.pity[activeBanner.id] || DEFAULT_SAVE_STATE.pity.apex;

  const handleSelectBanner = (bannerId) => {
    setActiveBannerId(bannerId);
    setPreferredFeaturedS(null);
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const canAfford = (count, stateObj = save) => {
    const tapesNeeded = Math.min(stateObj.tapes, count);
    const chipsNeeded = (count - tapesNeeded) * 160;
    return stateObj.rubyChips >= chipsNeeded;
  };

  const handlePull = (count) => {
    if (!canAfford(count)) {
      showToast('Tape & Ruby Chips tidak cukup! Klik tombol (+) untuk isi ulang gratis.');
      return;
    }

    const tapesUsed = Math.min(save.tapes, count);
    const chipsUsed = (count - tapesUsed) * 160;

    const { pullResults, nextState } = executeSignalSearch(activeBanner, count, save, {
      forceSRank,
      preferredFeaturedS,
    });

    setSave({
      ...nextState,
      tapes: save.tapes - tapesUsed,
      rubyChips: save.rubyChips - chipsUsed,
    });

    setCurrentResults(pullResults);
    setPhase('tv');
  };

  const handleAddFreeChips = () => {
    setSave((prev) => ({
      ...prev,
      tapes: prev.tapes + 10,
      rubyChips: prev.rubyChips + 1600,
    }));
    showToast('+10 Master Tape & +1.600 Ruby Chips ditambahkan!');
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setAudioMuted(next);
  };

  const handleChangeBgmVolume = (vol) => {
    setBgmVolumeState(vol);
    setBgmVolume(vol);
    if (vol > 0 && muted) {
      setMuted(false);
    }
  };

  const handleResetData = () => {
    setSave(DEFAULT_SAVE_STATE);
    setModal(null);
    showToast('Data save, pity, dan koleksi berhasil di-reset.');
  };

  const handleClaimMonopolyRewards = ({ chips, tapes }) => {
    setSave((prev) => ({
      ...prev,
      rubyChips: prev.rubyChips + chips,
      tapes: prev.tapes + tapes,
    }));
    showToast(`Hadiah Monopoly diklaim: +${chips} Ruby Chips & +${tapes} Master Tapes!`);
  };

  // Skip dari TV Wall: langsung ke summary (jika 10-pull) atau ke reveal (jika 1-pull)
  const handleTvSkip = () => {
    if (currentResults.length > 1) {
      setPhase('summary');
    } else {
      setPhase('reveal');
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0e12] text-white">
      {gameMode === 'monopoly-setup' ? (
        <MonopolySetup
          inventory={save.inventory}
          initialRoomCode={inviteRoomCode}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onStartMatch={(cfg) => {
            requestGameFullscreen();
            tryPlayBgm();
            setMonopolyConfig(cfg);
            setGameMode('monopoly-play');
          }}
          onBackToGacha={handleExitMonopoly}
        />
      ) : gameMode === 'monopoly-play' && monopolyConfig ? (
        <MonopolyBoard
          config={monopolyConfig}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          muted={muted}
          onToggleMute={handleToggleMute}
          onBackToGacha={handleExitMonopoly}
          onClaimRewards={handleClaimMonopolyRewards}
        />
      ) : (
        <>
          <BannerLobby
            banners={BANNERS}
            activeBanner={activeBanner}
            onSelectBanner={handleSelectBanner}
            preferredFeaturedS={preferredFeaturedS}
            onSelectPreferredFeatured={setPreferredFeaturedS}
            tapes={save.tapes}
            rubyChips={save.rubyChips}
            pityState={currentPity}
            forceSRank={forceSRank}
            onToggleForceSRank={() => setForceSRank((prev) => !prev)}
            muted={muted}
            bgmPlaying={bgmPlaying}
            bgmVolume={bgmVolume}
            onChangeBgmVolume={handleChangeBgmVolume}
            onStartBgm={tryPlayBgm}
            onToggleMute={handleToggleMute}
            onPull={handlePull}
            onAddFreeChips={handleAddFreeChips}
            onOpenCollection={() => setModal('collection')}
            onOpenHistory={() => setModal('history')}
            onOpenDetails={() => setModal('details')}
            onPlayMonopoly={() => {
              requestGameFullscreen();
              setGameMode('monopoly-setup');
            }}
          />

          {/* Phase 1: ZZZ CRT TV Wall */}
          {phase === 'tv' && (
            <TVWallSequence
              results={currentResults}
              onComplete={() => setPhase('reveal')}
              onSkip={handleTvSkip}
            />
          )}

          {/* Phase 2: Diagonal Character Reveal */}
          {phase === 'reveal' && (
            <RevealSequence
              results={currentResults}
              onComplete={() => {
                if (currentResults.length > 1) {
                  setPhase('summary');
                } else {
                  setPhase('lobby');
                }
              }}
              onSkip={() => {
                if (currentResults.length > 1) {
                  setPhase('summary');
                } else {
                  setPhase('lobby');
                }
              }}
            />
          )}

          {/* Phase 3: 10-Pull Slanted Strip Summary */}
          {phase === 'summary' && (
            <PullSummary
              results={currentResults}
              banner={activeBanner}
              canPullAgain10={canAfford(10)}
              onClose={() => setPhase('lobby')}
              onPullAgain10={() => handlePull(10)}
            />
          )}

          {/* Modals */}
          {modal === 'collection' && (
            <CollectionModal inventory={save.inventory} onClose={() => setModal(null)} />
          )}
          {modal === 'history' && (
            <HistoryModal
              history={save.history}
              onResetData={handleResetData}
              onClose={() => setModal(null)}
            />
          )}
          {modal === 'details' && (
            <DetailsModal
              banner={activeBanner}
              pityState={currentPity}
              onClose={() => setModal(null)}
            />
          )}
        </>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 bg-[#d8fa00] text-black font-tech font-bold text-xs tracking-wider uppercase -skew-x-6 shadow-[0_0_24px_rgba(216,250,0,0.6)]">
          <span className="inline-block skew-x-6">{toast}</span>
        </div>
      )}
    </div>
  );
}
