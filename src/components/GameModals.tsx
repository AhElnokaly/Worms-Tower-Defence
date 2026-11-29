import React from 'react';
import { Award, Home, Play, RotateCcw, Save, ShieldAlert } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameModalsProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onSave: () => void;
  onBackToTitle: () => void;
  onSwitchCameraAndPlay: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  hud,
  onResume,
  onRestart,
  onSave,
  onBackToTitle,
  onSwitchCameraAndPlay,
}) => {
  if (hud.lifecycle !== 'paused' && hud.lifecycle !== 'gameover') {
    return null;
  }

  const isVictory = hud.outcome === 'victory';
  const isDefeat = hud.outcome === 'defeat';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={
        hud.lifecycle === 'paused'
          ? 'Game Paused'
          : isVictory
            ? 'Victory'
            : 'Bastion Fallen'
      }
    >
      <div className="w-full max-w-md rounded-2xl border-2 border-[#78634d] bg-[#241d17] p-6 text-[#f5efe6] shadow-2xl">
        {hud.lifecycle === 'paused' ? (
          <>
            <h2 className="font-display text-2xl font-extrabold text-[#fef3c7]">
              Battle Paused
            </h2>
            <p className="mt-1 text-sm text-[#c2b5a2]">
              {hud.levelName} · Wave {Math.min(hud.waveIndex + 1, hud.totalWaves)}/{hud.totalWaves}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border-2 border-[#fde68a] bg-[#d97706] px-4 py-2.5 text-sm font-extrabold text-[#1c1917] hover:bg-[#f59e0b]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Resume Battle</span>
              </button>
              <button
                type="button"
                onClick={onSave}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#574938] bg-[#2f261e] px-4 py-2 text-sm font-semibold text-[#fef3c7] hover:bg-[#3b2f24]"
              >
                <Save className="h-4 w-4 text-[#fbbf24]" />
                <span>Save Progress</span>
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#574938] bg-[#2f261e] px-4 py-2 text-sm font-semibold text-[#fef3c7] hover:bg-[#3b2f24]"
              >
                <RotateCcw className="h-4 w-4 text-[#fbbf24]" />
                <span>Restart Level</span>
              </button>
              <button
                type="button"
                onClick={onBackToTitle}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#44382c] bg-[#1c1612] px-4 py-2 text-sm font-semibold text-[#d6cab8] hover:bg-[#29211a]"
              >
                <Home className="h-4 w-4" />
                <span>Title Menu</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              {isVictory ? (
                <Award className="h-9 w-9 text-[#fbbf24]" />
              ) : (
                <ShieldAlert className="h-9 w-9 text-[#f87171]" />
              )}
              <div>
                <h2 className="font-display text-2xl font-extrabold text-[#fef3c7]">
                  {isVictory ? 'Bastion Defended!' : 'Citadel Breached'}
                </h2>
                <p className="text-sm text-[#c2b5a2]">{hud.levelName}</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-xl border border-[#44382c] bg-[#1c1612] p-3 text-center">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#c2b5a2]">
                  Score
                </div>
                <div className="font-mono-tabular text-lg font-extrabold text-[#fbbf24]">
                  {hud.score}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#c2b5a2]">
                  Waves
                </div>
                <div className="font-mono-tabular text-lg font-extrabold text-[#f5efe6]">
                  {hud.waveIndex}/{hud.totalWaves}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#c2b5a2]">
                  Craters
                </div>
                <div className="font-mono-tabular text-lg font-extrabold text-[#fdba74]">
                  {hud.cratersCount}
                </div>
              </div>
            </div>

            <div className="mt-2 text-center text-xs text-[#c2b5a2]">
              Best Score:{' '}
              <span className="font-mono-tabular font-bold text-[#fbbf24]">
                {hud.bestScore}
              </span>
              {isDefeat && ' · Tip: Carve craters or use Frost Spires to slow Ironback Grubs'}
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border-2 border-[#fde68a] bg-[#d97706] px-4 py-2.5 text-sm font-extrabold text-[#1c1917] hover:bg-[#f59e0b]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={onSwitchCameraAndPlay}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#574938] bg-[#2f261e] px-4 py-2 text-sm font-semibold text-[#fef3c7] hover:bg-[#3b2f24]"
              >
                <span>
                  Try {hud.cameraMode === 'isometric' ? 'Side-View Artillery' : 'Isometric Battlefield'}
                </span>
              </button>
              <button
                type="button"
                onClick={onBackToTitle}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#44382c] bg-[#1c1612] px-4 py-2 text-sm font-semibold text-[#d6cab8] hover:bg-[#29211a]"
              >
                <Home className="h-4 w-4" />
                <span>Title Menu</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
