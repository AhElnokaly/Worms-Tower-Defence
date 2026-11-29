/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { TitleScreen } from './components/TitleScreen';
import { soundEngine } from './game/audio/soundEngine';
import {
  MultiplayerClient,
  RoomStatusSnapshot,
} from './game/net/multiplayerClient';
import { BattleScene } from './game/phaser/BattleScene';
import { createPhaserGame } from './game/phaser/createPhaserGame';
import {
  hasSavedSnapshot,
  loadBestScore,
  loadGameSnapshot,
  saveBestScore,
  saveGameSnapshot,
} from './game/rules/saveSystem';
import { GameSimulation } from './game/rules/simulation';
import {
  CoopTurnRule,
  GameMode,
  HudSnapshot,
  NetCommand,
  TargetingPriority,
  TowerId,
  UpgradeBranchId,
  WeaponId,
} from './game/types';

type DistributiveOmit<T, K extends keyof T> = T extends unknown ? Omit<T, K> : never;
type LocalCommandInput = DistributiveOmit<NetCommand, 'cmdId' | 'player'>;

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const simRef = useRef<GameSimulation | null>(null);
  const sceneRef = useRef<BattleScene | null>(null);
  const netRef = useRef<MultiplayerClient | null>(null);

  if (!simRef.current) {
    const params =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : null;
    const autostart = params?.get('autostart') === '1';
    const initialLevel = params?.get('level') ?? 'sunken_terraces';
    const sim = new GameSimulation(initialLevel, 'wave_defense', 'team_turn');
    sim.bestScore = loadBestScore();
    sim.lifecycle = autostart ? 'playing' : 'title';
    simRef.current = sim;
  }

  if (!netRef.current) {
    netRef.current = new MultiplayerClient();
  }

  const [selectedLevelId, setSelectedLevelId] = useState(
    simRef.current.level.id
  );
  const [selectedMode, setSelectedMode] = useState<GameMode>(
    simRef.current.gameMode
  );
  const [selectedCoopRule, setSelectedCoopRule] = useState<CoopTurnRule>(
    simRef.current.coop.turnRule
  );
  const [hud, setHud] = useState<HudSnapshot>(() =>
    simRef.current!.getHudSnapshot()
  );
  const [roomStatus, setRoomStatus] = useState<RoomStatusSnapshot>(() =>
    netRef.current!.getStatus()
  );
  const [muted, setMuted] = useState(false);
  const [hasSave, setHasSave] = useState(() => hasSavedSnapshot());
  const [saveToast, setSaveToast] = useState<string | null>(null);

  const syncHud = useCallback((nextSnap?: HudSnapshot) => {
    const sim = simRef.current;
    if (!sim) return;
    const snap = nextSnap ?? sim.getHudSnapshot();
    if (typeof document !== 'undefined') {
      document.body.dataset.state = snap.lifecycle;
      document.body.dataset.camera = snap.cameraMode;
    }
    if (snap.outcome === 'victory' || snap.outcome === 'defeat') {
      sim.bestScore = saveBestScore(snap.score);
    }
    setHud(snap);
  }, []);

  const dispatchCommand = useCallback(
    (input: LocalCommandInput): boolean => {
      const sim = simRef.current;
      const net = netRef.current;
      if (!sim || !net) return false;
      const status = net.getStatus();
      const player: 1 | 2 = status.connected && status.player
        ? status.player
        : sim.coop.activePlayer;

      const fullCmd = {
        ...input,
        cmdId: net.nextCmdId(),
        player,
      } as NetCommand;

      const ok = sim.applyNetCommand(fullCmd);
      if (ok && status.connected) {
        void net.sendCommand(fullCmd);
      }
      if (ok) {
        syncHud();
      }
      return ok;
    },
    [syncHud]
  );

  // Wire MultiplayerClient listeners
  useEffect(() => {
    const net = netRef.current;
    if (!net) return;
    net.onStatusChange = (status) => {
      setRoomStatus(status);
    };
    net.onCommand = (cmd) => {
      const sim = simRef.current;
      if (!sim) return;
      if (sim.applyNetCommand(cmd)) {
        syncHud();
      }
    };
    return () => {
      net.disconnect();
    };
  }, [syncHud]);

  // Mount Phaser 4 once inside isolated container
  useEffect(() => {
    const container = mountRef.current;
    const sim = simRef.current;
    if (!container || !sim) return;

    const { game, scene } = createPhaserGame(container, {
      sim,
      onHudSync: (snap) => syncHud(snap),
      onDispatchNetCommand: (cmd) => dispatchCommand(cmd),
    });
    sceneRef.current = scene;

    if (typeof window !== 'undefined') {
      (window as unknown as { __BURROW_SIM__?: GameSimulation }).__BURROW_SIM__ =
        sim;
    }

    syncHud(sim.getHudSnapshot());

    return () => {
      sceneRef.current = null;
      game.destroy(true);
    };
  }, [dispatchCommand, syncHud]);

  const startNewBattle = useCallback(
    (
      levelId = selectedLevelId,
      mode = selectedMode,
      coopRule = selectedCoopRule,
      keepNetwork = false
    ) => {
      const sim = simRef.current;
      if (!sim) return;
      if (!keepNetwork) {
        netRef.current?.disconnect();
      }
      soundEngine.unlock();
      soundEngine.playUi('click');
      sim.reset(levelId, mode, coopRule);
      sim.lifecycle = 'playing';
      sceneRef.current?.syncCameraSceneMode();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      syncHud(sim.getHudSnapshot());
    },
    [selectedLevelId, selectedMode, selectedCoopRule, syncHud]
  );

  const handleHostOnlineRoom = useCallback(async () => {
    const net = netRef.current;
    if (!net) return;
    const modeToUse: GameMode =
      selectedMode === 'wave_defense' ? 'coop_hybrid' : selectedMode;
    setSelectedMode(modeToUse);
    const info = await net.createRoom({
      levelId: selectedLevelId,
      gameMode: modeToUse,
      coopTurnRule: selectedCoopRule,
    });
    startNewBattle(info.levelId, info.gameMode, info.coopTurnRule, true);
  }, [selectedCoopRule, selectedLevelId, selectedMode, startNewBattle]);

  const handleJoinOnlineRoom = useCallback(
    async (code: string) => {
      const net = netRef.current;
      const sim = simRef.current;
      if (!net || !sim) return;
      const info = await net.joinRoom(code);
      setSelectedLevelId(info.levelId);
      setSelectedMode(info.gameMode);
      setSelectedCoopRule(info.coopTurnRule);
      startNewBattle(info.levelId, info.gameMode, info.coopTurnRule, true);
      for (const cmd of info.history) {
        sim.applyNetCommand(cmd);
      }
      syncHud(sim.getHudSnapshot());
    },
    [startNewBattle, syncHud]
  );

  const handleContinueSave = useCallback(() => {
    const sim = simRef.current;
    const snap = loadGameSnapshot();
    if (!sim || !snap) return;
    netRef.current?.disconnect();
    soundEngine.unlock();
    if (sim.importSaveSnapshot(snap)) {
      setSelectedLevelId(snap.levelId);
      setSelectedMode(snap.gameMode);
      setSelectedCoopRule(snap.coop.turnRule);
      sceneRef.current?.syncCameraSceneMode();
      syncHud(sim.getHudSnapshot());
    }
  }, [syncHud]);

  const handleSave = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    const ok = saveGameSnapshot(sim.exportSaveSnapshot());
    if (ok) {
      setHasSave(true);
      setSaveToast('Saved');
      setTimeout(() => setSaveToast(null), 1800);
    }
  }, []);

  // Global keyboard shortcuts (Enter/Space on Title, 1-8 tools, Q Move Squad, P/Esc Pause, M Mute, R Restart)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const sim = simRef.current;
      if (!sim) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (sim.lifecycle === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startNewBattle();
        }
        return;
      }

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (sim.lifecycle === 'playing') {
          sim.lifecycle = 'paused';
          syncHud();
        } else if (sim.lifecycle === 'paused') {
          sim.lifecycle = 'playing';
          syncHud();
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        setMuted(soundEngine.toggleMute());
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        startNewBattle(sim.level.id, sim.gameMode, sim.coop.turnRule);
        return;
      }

      if (sim.lifecycle !== 'playing') return;

      const towerShortcuts: Record<string, TowerId> = {
        '1': 'acorn_gatling',
        '2': 'mortar_lobber',
        '3': 'frost_spire',
        '4': 'tesla_arc',
      };
      const weaponShortcuts: Record<string, WeaponId> = {
        '5': 'bazooka_shell',
        '6': 'cluster_bomb',
        '7': 'mole_drill',
        '8': 'air_strike',
      };

      if (towerShortcuts[e.key]) {
        sim.moveSquadTool = false;
        sim.selectedTowerTool = towerShortcuts[e.key];
        sim.selectedWeaponTool = null;
        syncHud();
      } else if (weaponShortcuts[e.key]) {
        sim.moveSquadTool = false;
        sim.selectedWeaponTool = weaponShortcuts[e.key];
        sim.selectedTowerTool = null;
        syncHud();
      } else if (e.key === 'q' || e.key === 'Q') {
        sim.moveSquadTool = !sim.moveSquadTool;
        if (sim.moveSquadTool) {
          sim.selectedWeaponTool = null;
        }
        syncHud();
      } else if (e.key === ' ') {
        e.preventDefault();
        dispatchCommand({
          type: sim.gameMode === 'wave_defense' ? 'START_WAVE' : 'END_TURN',
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatchCommand, startNewBattle, syncHud]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#1b1917]">
      {/* Isolated Phaser 4 Canvas Mount */}
      <div
        ref={mountRef}
        data-testid="game-canvas-container"
        className="h-full w-full"
      />

      {hud.lifecycle === 'title' && (
        <TitleScreen
          selectedLevelId={selectedLevelId}
          selectedMode={selectedMode}
          selectedCoopRule={selectedCoopRule}
          hasSave={hasSave}
          bestScore={hud.bestScore}
          onSelectLevel={(id) => setSelectedLevelId(id)}
          onSelectMode={(m) => setSelectedMode(m)}
          onSelectCoopRule={(r) => setSelectedCoopRule(r)}
          onStart={() => startNewBattle()}
          onContinueSave={handleContinueSave}
          onHostOnlineRoom={handleHostOnlineRoom}
          onJoinOnlineRoom={handleJoinOnlineRoom}
        />
      )}

      {hud.lifecycle !== 'title' && (
        <GameHud
          hud={hud}
          muted={muted}
          saveToast={saveToast}
          roomStatus={roomStatus}
          onSelectMoveSquad={() => {
            const sim = simRef.current!;
            sim.moveSquadTool = !sim.moveSquadTool;
            if (sim.moveSquadTool) {
              sim.selectedWeaponTool = null;
            }
            soundEngine.playUi('click');
            syncHud();
          }}
          onSelectTowerTool={(id: TowerId) => {
            const sim = simRef.current!;
            sim.moveSquadTool = false;
            sim.selectedTowerTool = id;
            sim.selectedWeaponTool = null;
            soundEngine.playUi('click');
            syncHud();
          }}
          onSelectWeaponTool={(id: WeaponId) => {
            const sim = simRef.current!;
            sim.moveSquadTool = false;
            sim.selectedWeaponTool = id;
            sim.selectedTowerTool = null;
            soundEngine.playUi('click');
            syncHud();
          }}
          onUpgradeTower={(uid: string, branch: UpgradeBranchId) => {
            if (dispatchCommand({ type: 'UPGRADE_TOWER', towerUid: uid, branch })) {
              soundEngine.playUi('upgrade');
            }
          }}
          onSellTower={(uid: string) => {
            if (dispatchCommand({ type: 'SELL_TOWER', towerUid: uid })) {
              soundEngine.playUi('click');
            }
          }}
          onCycleTargeting={(uid: string, next: TargetingPriority) => {
            const sim = simRef.current!;
            const t = sim.towers.find((twr) => twr.uid === uid);
            if (t) {
              t.targeting = next;
              soundEngine.playUi('click');
              syncHud();
            }
          }}
          onCloseInspector={() => {
            const sim = simRef.current!;
            sim.selectedTowerUid = null;
            syncHud();
          }}
          onStartWaveOrEndTurn={() => {
            const sim = simRef.current!;
            soundEngine.unlock();
            dispatchCommand({
              type: sim.gameMode === 'wave_defense' ? 'START_WAVE' : 'END_TURN',
            });
          }}
          onToggleCameraDemo={() => {
            const sim = simRef.current!;
            const nextId =
              sim.level.id === 'sunken_terraces'
                ? 'canyon_cross_section'
                : sim.level.id === 'canyon_cross_section'
                  ? 'frostfang_ridge'
                  : 'sunken_terraces';
            setSelectedLevelId(nextId);
            startNewBattle(nextId, sim.gameMode, sim.coop.turnRule);
          }}
          onToggleSpeed={() => {
            const sim = simRef.current!;
            sim.speedMultiplier = sim.speedMultiplier === 1 ? 2 : 1;
            syncHud();
          }}
          onToggleMute={() => setMuted(soundEngine.toggleMute())}
          onPause={() => {
            const sim = simRef.current!;
            sim.lifecycle = sim.lifecycle === 'paused' ? 'playing' : 'paused';
            syncHud();
          }}
          onRestart={() => {
            const sim = simRef.current!;
            startNewBattle(sim.level.id, sim.gameMode, sim.coop.turnRule);
          }}
          onSave={handleSave}
        />
      )}

      <GameModals
        hud={hud}
        onResume={() => {
          const sim = simRef.current!;
          sim.lifecycle = 'playing';
          syncHud();
        }}
        onRestart={() => {
          const sim = simRef.current!;
          startNewBattle(sim.level.id, sim.gameMode, sim.coop.turnRule);
        }}
        onSave={handleSave}
        onBackToTitle={() => {
          const sim = simRef.current!;
          netRef.current?.disconnect();
          sim.lifecycle = 'title';
          syncHud();
        }}
        onSwitchCameraAndPlay={() => {
          const sim = simRef.current!;
          const nextId =
            sim.cameraMode === 'isometric'
              ? 'canyon_cross_section'
              : 'sunken_terraces';
          setSelectedLevelId(nextId);
          startNewBattle(nextId, sim.gameMode, sim.coop.turnRule);
        }}
      />
    </div>
  );
}
