import { SerializedIsoTerrain } from '../terrain/IsometricTerrain';
import { SerializedSideTerrain } from '../terrain/SideTerrain';
import {
  CameraMode,
  CoopState,
  GameMode,
  TowerInstance,
} from '../types';

export const SAVE_VERSION = 1;
const PRIMARY_KEY = 'burrow_bastion_save_v1';
const BACKUP_KEY = 'burrow_bastion_save_v1_bak';
const BEST_SCORE_KEY = 'burrow_bastion_best_score';

export interface SaveSnapshot {
  version: number;
  savedAt: string;
  levelId: string;
  cameraMode: CameraMode;
  gameMode: GameMode;
  coop: CoopState;
  scrap: number;
  lives: number;
  waveIndex: number;
  score: number;
  windSpeed: number;
  towers: TowerInstance[];
  isoTerrain?: SerializedIsoTerrain;
  sideTerrain?: SerializedSideTerrain;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function saveGameSnapshot(
  snapshot: SaveSnapshot,
  storage: StorageLike | null = getDefaultStorage()
): boolean {
  if (!storage) return false;
  try {
    const existing = storage.getItem(PRIMARY_KEY);
    if (existing) {
      storage.setItem(BACKUP_KEY, existing);
    }
    const payload: SaveSnapshot = { ...snapshot, version: SAVE_VERSION };
    storage.setItem(PRIMARY_KEY, JSON.stringify(payload));
    const best = loadBestScore(storage);
    if (snapshot.score > best) {
      storage.setItem(BEST_SCORE_KEY, String(Math.round(snapshot.score)));
    }
    return true;
  } catch {
    return false;
  }
}

export function loadGameSnapshot(
  storage: StorageLike | null = getDefaultStorage()
): SaveSnapshot | null {
  if (!storage) return null;
  for (const key of [PRIMARY_KEY, BACKUP_KEY]) {
    const raw = storage.getItem(key);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as SaveSnapshot;
      if (
        parsed &&
        parsed.version === SAVE_VERSION &&
        typeof parsed.levelId === 'string' &&
        Array.isArray(parsed.towers)
      ) {
        return parsed;
      }
    } catch {
      continue;
    }
  }
  return null;
}

export function hasSavedSnapshot(
  storage: StorageLike | null = getDefaultStorage()
): boolean {
  return loadGameSnapshot(storage) !== null;
}

export function loadBestScore(
  storage: StorageLike | null = getDefaultStorage()
): number {
  if (!storage) return 0;
  const raw = storage.getItem(BEST_SCORE_KEY);
  const num = raw ? Number(raw) : 0;
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}

export function saveBestScore(
  score: number,
  storage: StorageLike | null = getDefaultStorage()
): number {
  const prev = loadBestScore(storage);
  const next = Math.max(prev, Math.round(score));
  if (storage) {
    try {
      storage.setItem(BEST_SCORE_KEY, String(next));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}
