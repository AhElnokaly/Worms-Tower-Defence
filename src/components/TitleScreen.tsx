import React, { useState } from 'react';
import {
  Play,
  RotateCcw,
  Shield,
  Users,
  Crosshair,
  Layers,
  Wifi,
} from 'lucide-react';
import { LEVELS_CATALOG } from '../game/data/levels';
import { CoopTurnRule, GameMode } from '../game/types';

interface TitleScreenProps {
  selectedLevelId: string;
  selectedMode: GameMode;
  selectedCoopRule: CoopTurnRule;
  hasSave: boolean;
  bestScore: number;
  onSelectLevel: (levelId: string) => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectCoopRule: (rule: CoopTurnRule) => void;
  onStart: () => void;
  onContinueSave: () => void;
  onHostOnlineRoom: () => Promise<void>;
  onJoinOnlineRoom: (code: string) => Promise<void>;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedLevelId,
  selectedMode,
  selectedCoopRule,
  hasSave,
  bestScore,
  onSelectLevel,
  onSelectMode,
  onSelectCoopRule,
  onStart,
  onContinueSave,
  onHostOnlineRoom,
  onJoinOnlineRoom,
}) => {
  const [showRoomPanel, setShowRoomPanel] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [roomBusy, setRoomBusy] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);

  const handleHost = async () => {
    setRoomBusy(true);
    setRoomError(null);
    try {
      await onHostOnlineRoom();
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Unable to host room');
    } finally {
      setRoomBusy(false);
    }
  };

  const handleJoin = async () => {
    setRoomBusy(true);
    setRoomError(null);
    try {
      await onJoinOnlineRoom(joinCode);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Unable to join room');
    } finally {
      setRoomBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between overflow-y-auto bg-[#1b1917]"
      data-testid="title-screen"
    >
      {/* Illustrated Key-Art Backdrop with left-side sky negative space */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src="/src/assets/images/title_bg_1795961906967.jpg"
          alt="Burrow Bastion valley fortress"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#18130f]/92 via-[#18130f]/68 to-[#18130f]/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#18130f]/85 via-transparent to-[#18130f]/35" />
      </div>

      {/* Main Content anchored in negative space (left/center) */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-5 sm:px-10">
        <div className="max-w-2xl space-y-4">
          {/* Custom inline SVG Emblem + Commander Portrait */}
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 border-[#d97706] bg-[#3f3729] shadow-lg sm:h-20 sm:w-20">
              <img
                src="/src/assets/images/commander_portrait_1795961908231.jpg"
                alt="Commander Bristle"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <svg
                viewBox="0 0 340 62"
                className="h-12 w-auto max-w-full sm:h-14"
                role="img"
                aria-label="Burrow Bastion: Worms Tower Defense"
              >
                <defs>
                  <linearGradient id="crestGold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FDE68A" />
                    <stop offset="100%" stopColor="#D97706" />
                  </linearGradient>
                </defs>
                <text
                  x="2"
                  y="36"
                  fill="url(#crestGold)"
                  stroke="#1C1917"
                  strokeWidth="5"
                  paintOrder="stroke fill"
                  fontFamily="Bricolage Grotesque, sans-serif"
                  fontWeight="800"
                  fontSize="34"
                  letterSpacing="-0.5"
                >
                  BURROW BASTION
                </text>
                <text
                  x="4"
                  y="56"
                  fill="#F5EFE6"
                  stroke="#1C1917"
                  strokeWidth="3"
                  paintOrder="stroke fill"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="700"
                  fontSize="13.5"
                  letterSpacing="2.2"
                >
                  WORMS TOWER DEFENSE
                </text>
              </svg>
              <div className="mt-1 flex items-center gap-2 text-xs text-[#e7dec8]/85">
                <span>Tactical Artillery</span>
                <span aria-hidden="true">·</span>
                <span>Destructible Terrain</span>
                {bestScore > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-[#fbbf24]">
                      Best {bestScore}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Battlefield / Camera View Selector */}
          <div className="space-y-2 rounded-xl border border-[#574938] bg-[#241d17]/90 p-3.5 shadow-xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#e7dec8]/80">
              <Layers className="h-3.5 w-3.5 text-[#fbbf24]" />
              <span>Battlefield &amp; Camera Mode</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {Object.values(LEVELS_CATALOG).map((lvl) => {
                const active = selectedLevelId === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    data-testid={`level-${lvl.id}`}
                    onClick={() => onSelectLevel(lvl.id)}
                    className={`min-h-[48px] rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#fbbf24] ${
                      active
                        ? 'border-[#f59e0b] bg-[#3b2b1d] text-[#fef3c7]'
                        : 'border-[#44382c] bg-[#1c1612]/80 text-[#d6cab8] hover:border-[#78634d]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 text-xs font-bold sm:text-[13px]">
                      <span>{lvl.name}</span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-1 text-[11px] text-[#c2b5a2]">
                      <span className="truncate">
                        {lvl.id === 'frostfang_ridge'
                          ? 'World 2 Boss'
                          : lvl.cameraMode === 'isometric'
                            ? 'A* Craters'
                            : 'Wind Arcs'}
                      </span>
                      <span className="shrink-0 font-mono-tabular text-[10px] font-bold text-[#fbbf24]">
                        {lvl.cameraMode === 'isometric' ? '2.5D ISO' : 'SIDE'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Game Mode Selector */}
          <div className="space-y-2 rounded-xl border border-[#574938] bg-[#241d17]/90 p-3.5 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#e7dec8]/80">
                <Crosshair className="h-3.5 w-3.5 text-[#fbbf24]" />
                <span>Combat Mode</span>
              </div>
              <button
                type="button"
                data-testid="toggle-room-panel"
                onClick={() => setShowRoomPanel((v) => !v)}
                className={`flex min-h-[32px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  showRoomPanel
                    ? 'border-[#38bdf8] bg-[#0c4a6e]/70 text-[#e0f2fe]'
                    : 'border-[#44382c] bg-[#1c1612] text-[#7dd3fc] hover:border-[#38bdf8]'
                }`}
              >
                <Wifi className="h-3.5 w-3.5" />
                <span>LAN / Room Co-op</span>
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onSelectMode('wave_defense')}
                className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg border px-2 py-2 text-center text-xs font-semibold transition-colors ${
                  selectedMode === 'wave_defense'
                    ? 'border-[#f59e0b] bg-[#3b2b1d] text-[#fef3c7]'
                    : 'border-[#44382c] bg-[#1c1612]/80 text-[#d6cab8] hover:border-[#78634d]'
                }`}
              >
                <Shield className="mb-1 h-4 w-4 text-[#fbbf24]" />
                <span className="whitespace-nowrap">Wave Defense</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectMode('turn_tactical')}
                className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg border px-2 py-2 text-center text-xs font-semibold transition-colors ${
                  selectedMode === 'turn_tactical'
                    ? 'border-[#f59e0b] bg-[#3b2b1d] text-[#fef3c7]'
                    : 'border-[#44382c] bg-[#1c1612]/80 text-[#d6cab8] hover:border-[#78634d]'
                }`}
              >
                <Crosshair className="mb-1 h-4 w-4 text-[#38bdf8]" />
                <span className="whitespace-nowrap">Turn Tactical</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectMode('coop_hybrid')}
                className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg border px-2 py-2 text-center text-xs font-semibold transition-colors ${
                  selectedMode === 'coop_hybrid'
                    ? 'border-[#f59e0b] bg-[#3b2b1d] text-[#fef3c7]'
                    : 'border-[#44382c] bg-[#1c1612]/80 text-[#d6cab8] hover:border-[#78634d]'
                }`}
              >
                <Users className="mb-1 h-4 w-4 text-[#4ade80]" />
                <span className="whitespace-nowrap">Co-op Hybrid</span>
              </button>
            </div>

            {selectedMode === 'coop_hybrid' && (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onSelectCoopRule('team_turn')}
                  className={`min-h-[40px] flex-1 rounded-md border px-3 py-1.5 text-xs font-semibold ${
                    selectedCoopRule === 'team_turn'
                      ? 'border-[#4ade80] bg-[#14532d]/60 text-[#dcfce7]'
                      : 'border-[#44382c] bg-[#1c1612] text-[#c2b5a2]'
                  }`}
                >
                  Team Turn (Shared 4 AP)
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCoopRule('individual_turns')}
                  className={`min-h-[40px] flex-1 rounded-md border px-3 py-1.5 text-xs font-semibold ${
                    selectedCoopRule === 'individual_turns'
                      ? 'border-[#4ade80] bg-[#14532d]/60 text-[#dcfce7]'
                      : 'border-[#44382c] bg-[#1c1612] text-[#c2b5a2]'
                  }`}
                >
                  Individual Turns (P1 / P2)
                </button>
              </div>
            )}

            {showRoomPanel && (
              <div
                className="mt-2 space-y-2 rounded-lg border border-[#0284c7]/60 bg-[#131c24]/90 p-2.5"
                data-testid="room-panel"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="host-room-btn"
                    disabled={roomBusy}
                    onClick={handleHost}
                    className="min-h-[40px] rounded-md border border-[#38bdf8] bg-[#0369a1] px-3 py-1.5 text-xs font-bold text-[#f0f9ff] hover:bg-[#0284c7] disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    Create 2P Room
                  </button>
                  <input
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="Room Code"
                    aria-label="Room Code"
                    data-testid="join-room-input"
                    className="min-h-[40px] w-28 flex-1 rounded-md border border-[#44382c] bg-[#1c1612] px-2.5 font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#fef3c7] placeholder:text-[#78716c] focus:border-[#38bdf8] focus:outline-none"
                  />
                  <button
                    type="button"
                    data-testid="join-room-btn"
                    disabled={roomBusy || joinCode.trim().length < 4}
                    onClick={handleJoin}
                    className="min-h-[40px] rounded-md border border-[#4ade80] bg-[#15803d] px-3 py-1.5 text-xs font-bold text-[#f0fdf4] hover:bg-[#16a34a] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    Join Room
                  </button>
                </div>
                {roomError && (
                  <p className="text-xs font-semibold text-[#f87171]">{roomError}</p>
                )}
              </div>
            )}
          </div>

          {/* Primary Start CTA + Optional Resume Save */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="flex min-h-[50px] items-center justify-center gap-2.5 rounded-xl border-2 border-[#fde68a] bg-[#d97706] px-7 py-3 font-display text-base font-extrabold text-[#1c1917] shadow-lg transition-transform hover:bg-[#f59e0b] active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>Start Battle</span>
            </button>

            {hasSave && (
              <button
                type="button"
                onClick={onContinueSave}
                className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-[#78634d] bg-[#29211a]/95 px-5 py-3 text-sm font-semibold text-[#fef3c7] transition-colors hover:bg-[#3a2f25] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4 text-[#fbbf24]" />
                <span>Resume Saved</span>
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Single flat bottom control hint */}
      <footer className="relative z-10 px-5 pb-4 text-center text-xs text-[#e7dec8]/75 sm:text-left sm:px-10">
        <span>
          Tap Map to Build, Move [Q], or Fire Artillery · 1-8 Select Tools · Space Start Wave / End Turn · P Pause · M Mute
        </span>
      </footer>
    </div>
  );
};
