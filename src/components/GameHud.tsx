import React from 'react';
import {
  Camera,
  FastForward,
  Pause,
  RotateCcw,
  Save,
  Volume2,
  VolumeX,
  Play,
  ArrowUpCircle,
  Trash2,
  X,
  Footprints,
  Wifi,
} from 'lucide-react';
import { TOWER_LIST, TOWERS_CATALOG } from '../game/data/towers';
import { WEAPON_LIST } from '../game/data/weapons';
import { RoomStatusSnapshot } from '../game/net/multiplayerClient';
import {
  HudSnapshot,
  TargetingPriority,
  TowerId,
  UpgradeBranchId,
  WeaponId,
} from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  saveToast: string | null;
  roomStatus: RoomStatusSnapshot;
  onSelectMoveSquad: () => void;
  onSelectTowerTool: (id: TowerId) => void;
  onSelectWeaponTool: (id: WeaponId) => void;
  onUpgradeTower: (towerUid: string, branchId: UpgradeBranchId) => void;
  onSellTower: (towerUid: string) => void;
  onCycleTargeting: (towerUid: string, next: TargetingPriority) => void;
  onCloseInspector: () => void;
  onStartWaveOrEndTurn: () => void;
  onToggleCameraDemo: () => void;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onSave: () => void;
}

function TowerGlyph({ id }: { id: TowerId }) {
  if (id === 'acorn_gatling') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <circle cx="12" cy="14" r="7" fill="#D97706" stroke="#1C1917" strokeWidth="2" />
        <rect x="10" y="3" width="4" height="9" rx="1.5" fill="#FEF3C7" stroke="#1C1917" strokeWidth="1.6" />
      </svg>
    );
  }
  if (id === 'mortar_lobber') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <rect x="4" y="13" width="16" height="7" rx="2" fill="#78350F" stroke="#1C1917" strokeWidth="2" />
        <path d="M8 14L15 4L19 7L12 16Z" fill="#FDBA74" stroke="#1C1917" strokeWidth="1.8" />
      </svg>
    );
  }
  if (id === 'tesla_arc') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <rect x="7" y="12" width="10" height="9" rx="2" fill="#7C3AED" stroke="#1C1917" strokeWidth="2" />
        <path d="M13 2L8 10H12L10 16L16 8H12Z" fill="#DDD6FE" stroke="#1C1917" strokeWidth="1.3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <polygon points="12,2 19,12 15,21 9,21 5,12" fill="#38BDF8" stroke="#1C1917" strokeWidth="2" />
      <circle cx="12" cy="11" r="2.5" fill="#E0F2FE" />
    </svg>
  );
}

function WeaponGlyph({ id }: { id: WeaponId }) {
  if (id === 'bazooka_shell') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path d="M5 17L16 6L19 9L8 20L4 20Z" fill="#EA580C" stroke="#1C1917" strokeWidth="1.8" />
        <circle cx="17" cy="7" r="2.5" fill="#FEF08A" />
      </svg>
    );
  }
  if (id === 'cluster_bomb') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <circle cx="9" cy="14" r="4" fill="#DC2626" stroke="#1C1917" strokeWidth="1.8" />
        <circle cx="16" cy="14" r="4" fill="#DC2626" stroke="#1C1917" strokeWidth="1.8" />
        <circle cx="12.5" cy="8" r="4" fill="#F97316" stroke="#1C1917" strokeWidth="1.8" />
      </svg>
    );
  }
  if (id === 'air_strike') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path d="M5 5L8 14L11 5Z" fill="#60A5FA" stroke="#1C1917" strokeWidth="1.5" />
        <path d="M10 3L13 13L16 3Z" fill="#93C5FD" stroke="#1C1917" strokeWidth="1.5" />
        <path d="M15 6L18 15L21 6Z" fill="#3B82F6" stroke="#1C1917" strokeWidth="1.5" />
        <path d="M4 20H20" stroke="#F97316" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <polygon points="12,21 5,8 19,8" fill="#CA8A04" stroke="#1C1917" strokeWidth="1.8" />
      <rect x="8" y="3" width="8" height="5" rx="1" fill="#FEF08A" stroke="#1C1917" strokeWidth="1.6" />
    </svg>
  );
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  saveToast,
  roomStatus,
  onSelectMoveSquad,
  onSelectTowerTool,
  onSelectWeaponTool,
  onUpgradeTower,
  onSellTower,
  onCycleTargeting,
  onCloseInspector,
  onStartWaveOrEndTurn,
  onToggleCameraDemo,
  onToggleSpeed,
  onToggleMute,
  onPause,
  onRestart,
  onSave,
}) => {
  const selectedTower = hud.selectedTowerInstance;
  const selectedTowerDef = selectedTower
    ? TOWERS_CATALOG[selectedTower.defId]
    : null;
  const activeAp =
    hud.coop.turnRule === 'team_turn'
      ? hud.coop.p1Ap
      : hud.coop.activePlayer === 1
        ? hud.coop.p1Ap
        : hud.coop.p2Ap;

  const nextTargetOrder: Record<TargetingPriority, TargetingPriority> = {
    first: 'strongest',
    strongest: 'closest',
    closest: 'first',
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Perimeter Strip: Left Stats + Right Utility Buttons */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Left World-Matched Readout Bar */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border-2 border-[#44382c] bg-[#241d17]/92 px-3.5 py-2 shadow-lg">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#d6cab8]">
              Citadel
            </span>
            <span
              className={`font-mono-tabular text-lg font-extrabold ${
                hud.lives <= 4 ? 'text-[#f87171]' : 'text-[#4ade80]'
              }`}
              data-testid="hud-lives"
            >
              {Math.round(hud.lives)}/{Math.round(hud.maxLives)}
            </span>
          </div>

          <span className="text-[#574938]" aria-hidden="true">
            |
          </span>

          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#d6cab8]">
              Scrap
            </span>
            <span
              className="font-mono-tabular text-lg font-extrabold text-[#fbbf24]"
              data-testid="hud-scrap"
            >
              {Math.round(hud.scrap)}
            </span>
          </div>

          <span className="text-[#574938]" aria-hidden="true">
            |
          </span>

          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#d6cab8]">
              Wave
            </span>
            <span
              className="font-mono-tabular text-lg font-extrabold text-[#f5efe6]"
              data-testid="hud-wave"
            >
              {Math.min(hud.waveIndex + (hud.waveActive ? 1 : 0), hud.totalWaves)}/{hud.totalWaves}
            </span>
          </div>

          <span className="hidden text-[#574938] sm:inline" aria-hidden="true">
            |
          </span>

          <div className="hidden items-baseline gap-1.5 sm:flex">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#d6cab8]">
              Craters
            </span>
            <span
              className="font-mono-tabular text-base font-bold text-[#fdba74]"
              data-testid="hud-craters"
            >
              {hud.cratersCount}
            </span>
          </div>

          {hud.cameraMode === 'side' && (
            <>
              <span className="hidden text-[#574938] sm:inline" aria-hidden="true">
                |
              </span>
              <div className="hidden items-baseline gap-1.5 sm:flex">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#d6cab8]">
                  Wind
                </span>
                <span className="font-mono-tabular text-sm font-bold text-[#7dd3fc]">
                  {hud.windSpeed > 0 ? `${hud.windSpeed} →` : `← ${Math.abs(hud.windSpeed)}`}
                </span>
              </div>
            </>
          )}

          {hud.gameMode !== 'wave_defense' && (
            <>
              <span className="text-[#574938]" aria-hidden="true">
                |
              </span>
              <div className="flex items-baseline gap-1.5" data-testid="hud-coop-turn">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#4ade80]">
                  {hud.coop.phase === 'executing'
                    ? 'Executing'
                    : hud.coop.turnRule === 'team_turn'
                      ? `Turn ${hud.coop.turnNumber}`
                      : `P${hud.coop.activePlayer} Turn`}
                </span>
                <span className="font-mono-tabular text-sm font-extrabold text-[#fef08a]">
                  {activeAp} AP
                </span>
              </div>
            </>
          )}

          {roomStatus.connected && roomStatus.code && (
            <>
              <span className="text-[#574938]" aria-hidden="true">
                |
              </span>
              <div
                className="flex items-center gap-1.5 text-xs font-bold text-[#7dd3fc]"
                data-testid="hud-room-status"
              >
                <Wifi className="h-3.5 w-3.5" />
                <span className="font-mono-tabular">
                  {roomStatus.code} · P{roomStatus.player}
                </span>
                <span className="hidden text-[10px] text-[#bae6fd]/80 sm:inline">
                  {roomStatus.peerJoined
                    ? roomStatus.transport === 'p2p'
                      ? 'P2P'
                      : 'Synced'
                    : 'Waiting P2'}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Right Utility Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {saveToast && (
            <span className="rounded-lg border border-[#4ade80] bg-[#14532d]/95 px-2.5 py-1.5 text-xs font-semibold text-[#dcfce7]">
              {saveToast}
            </span>
          )}
          <button
            type="button"
            onClick={onToggleCameraDemo}
            aria-label="Switch Camera View"
            title="Switch battlefield / camera perspective"
            className="flex min-h-[44px] items-center gap-1.5 rounded-lg border-2 border-[#44382c] bg-[#241d17]/92 px-3 text-xs font-bold text-[#fef3c7] hover:border-[#f59e0b] whitespace-nowrap shrink-0"
          >
            <Camera className="h-4 w-4 text-[#fbbf24]" />
            <span className="hidden sm:inline">
              {hud.cameraMode === 'isometric' ? 'Side View' : 'Iso View'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleSpeed}
            aria-label={`Simulation speed ${hud.speedMultiplier}x`}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border-2 border-[#44382c] bg-[#241d17]/92 px-2 font-mono-tabular text-xs font-extrabold text-[#fbbf24] hover:border-[#f59e0b]"
          >
            <FastForward className="mr-0.5 h-3.5 w-3.5" />
            {hud.speedMultiplier}x
          </button>

          <button
            type="button"
            onClick={onSave}
            aria-label="Save Battle"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border-2 border-[#44382c] bg-[#241d17]/92 text-[#e7dec8] hover:border-[#f59e0b]"
          >
            <Save className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute Audio [M]' : 'Mute Audio [M]'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border-2 border-[#44382c] bg-[#241d17]/92 text-[#e7dec8] hover:border-[#f59e0b]"
          >
            {muted ? <VolumeX className="h-4 w-4 text-[#f87171]" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onRestart}
            aria-label="Restart Battle [R]"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border-2 border-[#44382c] bg-[#241d17]/92 text-[#e7dec8] hover:border-[#f59e0b]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause Game [P]"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border-2 border-[#44382c] bg-[#241d17]/92 text-[#e7dec8] hover:border-[#f59e0b]"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom Dock + Optional Selected Tower Inspector */}
      <div className="flex flex-col items-end gap-2">
        {selectedTower && selectedTowerDef && (
          <div
            className="pointer-events-auto w-full max-w-sm rounded-xl border-2 border-[#78634d] bg-[#241d17]/95 p-3 shadow-2xl"
            data-testid="tower-inspector"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-[#fef3c7]">
                  {selectedTowerDef.name} · Lv.{selectedTower.level}
                </div>
                <div className="text-[11px] text-[#c2b5a2]">
                  {Math.round(selectedTower.totalDamage)} dmg · {selectedTower.kills} kills
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onCycleTargeting(
                      selectedTower.uid,
                      nextTargetOrder[selectedTower.targeting]
                    )
                  }
                  className="min-h-[36px] rounded-md border border-[#574938] bg-[#1c1612] px-2.5 text-[11px] font-semibold capitalize text-[#fde68a]"
                >
                  Target: {selectedTower.targeting}
                </button>
                <button
                  type="button"
                  onClick={() => onSellTower(selectedTower.uid)}
                  aria-label="Sell Tower"
                  className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-[#7f1d1d] bg-[#450a0a] text-[#fca5a5] hover:bg-[#7f1d1d]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onCloseInspector}
                  aria-label="Close Inspector"
                  className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-[#574938] bg-[#1c1612] text-[#d6cab8] hover:text-[#fef3c7]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {!selectedTower.branch ? (
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {selectedTowerDef.upgrades.map((opt) => {
                  const canAfford = hud.scrap >= opt.cost;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUpgradeTower(selectedTower.uid, opt.id)}
                      className={`flex min-h-[44px] flex-col items-start rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                        canAfford
                          ? 'border-[#d97706] bg-[#3b2b1d] text-[#fef3c7] hover:bg-[#4d3826]'
                          : 'cursor-not-allowed border-[#44382c] bg-[#1c1612]/60 text-[#78716c]'
                      }`}
                    >
                      <span className="flex items-center gap-1 text-xs font-bold">
                        <ArrowUpCircle className="h-3.5 w-3.5 text-[#fbbf24]" />
                        {opt.name}
                      </span>
                      <span className="text-[10px] opacity-85">{opt.roleTag}</span>
                      <span className="mt-0.5 font-mono-tabular text-[11px] font-bold text-[#fbbf24]">
                        {opt.cost} Scrap
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-2 text-xs font-semibold text-[#4ade80]">
                Upgraded:{' '}
                {
                  selectedTowerDef.upgrades.find(
                    (u) => u.id === selectedTower.branch
                  )?.name
                }
              </div>
            )}
          </div>
        )}

        {/* Unified Bottom Command Dock — 2 compact rows on < sm mobile, single bar on sm+ */}
        <div className="pointer-events-auto flex w-full flex-col gap-1.5 rounded-xl border-2 border-[#44382c] bg-[#241d17]/94 p-2 shadow-2xl lg:flex-row lg:items-center lg:justify-between lg:gap-2 lg:px-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-1.5">
            {/* Row 1 on mobile: 4 Towers + Move Squad */}
            <div className="grid grid-cols-5 gap-1 sm:flex sm:items-center sm:gap-1.5">
              {TOWER_LIST.map((t, idx) => {
                const active =
                  !hud.moveSquadTool &&
                  hud.selectedTowerTool === t.id &&
                  !hud.selectedWeaponTool;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTowerTool(t.id)}
                    aria-label={`${t.name} (${t.cost} Scrap)`}
                    className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg border-2 px-1 py-1 text-center transition-colors sm:flex-row sm:gap-1.5 sm:px-2 sm:py-1.5 sm:text-left ${
                      active
                        ? 'border-[#fbbf24] bg-[#3b2b1d] text-[#fef3c7]'
                        : 'border-[#44382c] bg-[#1c1612]/90 text-[#d6cab8] hover:border-[#78634d]'
                    }`}
                  >
                    <TowerGlyph id={t.id} />
                    <div className="leading-tight">
                      <div className="hidden text-[11px] font-bold sm:block">
                        [{idx + 1}] {t.name.split(' ')[0]}
                      </div>
                      <div className="font-mono-tabular text-[10px] font-bold text-[#fbbf24] sm:text-[11px]">
                        {t.cost}s
                      </div>
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                data-testid="move-squad-btn"
                onClick={onSelectMoveSquad}
                aria-label="Move Worm Squad [Q]"
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg border-2 px-1 py-1 text-center transition-colors sm:flex-row sm:gap-1.5 sm:px-2 sm:py-1.5 sm:text-left ${
                  hud.moveSquadTool
                    ? 'border-[#38bdf8] bg-[#0c4a6e] text-[#e0f2fe]'
                    : 'border-[#44382c] bg-[#1c1612]/90 text-[#d6cab8] hover:border-[#78634d]'
                }`}
              >
                <Footprints className="h-4 w-4 shrink-0 text-[#38bdf8]" />
                <div className="leading-tight">
                  <div className="hidden text-[11px] font-bold sm:block">[Q] Move</div>
                  <div className="font-mono-tabular text-[10px] font-semibold text-[#7dd3fc] sm:text-[11px]">
                    {hud.gameMode === 'wave_defense' ? 'Squad' : '1 AP'}
                  </div>
                </div>
              </button>
            </div>

            {/* Row 2 on mobile: 4 Artillery Weapons */}
            <div className="grid grid-cols-4 gap-1 sm:flex sm:items-center sm:gap-1.5">
              {WEAPON_LIST.map((w, idx) => {
                const active = !hud.moveSquadTool && hud.selectedWeaponTool === w.id;
                const cd = hud.weaponCooldowns[w.id] ?? 0;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSelectWeaponTool(w.id)}
                    aria-label={w.name}
                    className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg border-2 px-1 py-1 text-center transition-colors sm:flex-row sm:gap-1.5 sm:px-2 sm:py-1.5 sm:text-left ${
                      active
                        ? 'border-[#f97316] bg-[#431407] text-[#ffedd5]'
                        : 'border-[#44382c] bg-[#1c1612]/90 text-[#d6cab8] hover:border-[#78634d]'
                    }`}
                  >
                    <WeaponGlyph id={w.id} />
                    <div className="leading-tight">
                      <div className="hidden text-[11px] font-bold sm:block">
                        [{idx + 5}] {w.name.split(' ')[0]}
                      </div>
                      <div className="font-mono-tabular text-[10px] font-semibold text-[#fdba74] sm:text-[11px]">
                        {cd > 0.1
                          ? `${cd.toFixed(1)}s`
                          : w.scrapCost > 0
                            ? `${w.scrapCost}s`
                            : 'Free'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Wave / Turn Action Button */}
          <button
            type="button"
            onClick={onStartWaveOrEndTurn}
            disabled={
              hud.gameMode === 'wave_defense'
                ? hud.waveActive || hud.waveIndex >= hud.totalWaves
                : hud.coop.phase === 'executing'
            }
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border-2 border-[#bef264] bg-[#4d7c0f] px-4 py-2 text-xs font-extrabold text-[#f7fee7] transition-colors hover:bg-[#65a30d] disabled:cursor-not-allowed disabled:border-[#44382c] disabled:bg-[#29211a] disabled:text-[#78716c] lg:w-auto lg:min-h-[46px] whitespace-nowrap shrink-0"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              {hud.gameMode === 'wave_defense'
                ? hud.waveActive
                  ? `Wave ${hud.waveIndex + 1} Active`
                  : `Send Wave ${hud.waveIndex + 1}`
                : hud.coop.phase === 'executing'
                  ? 'Executing...'
                  : hud.coop.turnRule === 'individual_turns' && hud.coop.activePlayer === 1
                    ? 'Next: P2 Turn'
                    : 'Execute Turn'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
