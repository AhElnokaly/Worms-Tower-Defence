import { ENEMIES_CATALOG } from '../data/enemies';
import { TOWERS_CATALOG } from '../data/towers';
import { IsometricTerrain } from '../terrain/IsometricTerrain';
import { LevelDef } from '../types';

export interface LevelValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  metrics: {
    totalWaveHp: number;
    totalIncomeAvailable: number;
    pathLengthTiles: number;
  };
}

/**
 * Validates level geometry, pathability, and economy-vs-wave curve
 * so impossible or malformed levels are rejected before runtime.
 */
export function validateLevelData(level: LevelDef): LevelValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!level.id || !level.name) {
    errors.push('Level must define non-empty id and name.');
  }
  if (level.startingScrap < 60) {
    errors.push('Starting scrap must allow building at least one starter tower.');
  }
  if (level.startingLives < 1) {
    errors.push('Starting lives must be >= 1.');
  }
  if (level.waves.length === 0) {
    errors.push('Level must define at least one wave.');
  }
  if (level.availableTowers.length === 0) {
    errors.push('Level must provide at least one available tower.');
  }

  let pathLengthTiles = 0;
  if (level.cameraMode === 'isometric') {
    if (!level.isoGrid || !level.isoSpawn || !level.isoCitadel) {
      errors.push('Isometric level requires isoGrid, isoSpawn, and isoCitadel.');
    } else {
      const terrain = new IsometricTerrain(
        level.isoGrid,
        level.isoSpawn,
        level.isoCitadel
      );
      const basePath = terrain.computePath();
      if (basePath.length === 0) {
        errors.push('No valid walkable ground path from spawn to citadel.');
      } else {
        pathLengthTiles = basePath.length;
      }
      // Verify at least 4 buildable tiles exist
      let buildable = 0;
      for (let gy = 0; gy < terrain.rows; gy++) {
        for (let gx = 0; gx < terrain.cols; gx++) {
          if (terrain.canBuildTower(gx, gy)) buildable++;
        }
      }
      if (buildable < 4) {
        errors.push('Isometric level has fewer than 4 buildable tower tiles.');
      }
    }
  } else {
    if (level.sideSpawnX === undefined || level.sideCitadelX === undefined) {
      errors.push('Side-view level requires sideSpawnX and sideCitadelX.');
    } else if (level.sideSpawnX >= level.sideCitadelX) {
      errors.push('sideSpawnX must be left of sideCitadelX.');
    }
    pathLengthTiles = Math.round(
      ((level.sideCitadelX ?? 1100) - (level.sideSpawnX ?? 100)) / 64
    );
  }

  let totalWaveHp = 0;
  let totalIncome = level.startingScrap;
  let prevWaveHp = 0;

  for (const wave of level.waves) {
    let waveHp = 0;
    let waveBounty = wave.rewardScrap;
    for (const g of wave.groups) {
      const enemy = ENEMIES_CATALOG[g.enemyId];
      if (!enemy) {
        errors.push(`Unknown enemyId "${g.enemyId}" in wave ${wave.waveNumber}.`);
        continue;
      }
      waveHp += enemy.maxHp * g.count;
      waveBounty += enemy.bounty * g.count;
    }
    totalWaveHp += waveHp;
    totalIncome += waveBounty;

    if (prevWaveHp > 0 && waveHp > prevWaveHp * 3.2) {
      warnings.push(
        `Wave ${wave.waveNumber} HP spike (${waveHp}) exceeds 3.2x previous wave (${prevWaveHp}).`
      );
    }
    prevWaveHp = waveHp;
  }

  const cheapestTower = Math.min(
    ...level.availableTowers.map((id) => TOWERS_CATALOG[id]?.cost ?? 999)
  );
  if (level.startingScrap < cheapestTower) {
    errors.push('Starting scrap is less than the cheapest available tower.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    metrics: {
      totalWaveHp,
      totalIncomeAvailable: totalIncome,
      pathLengthTiles,
    },
  };
}
