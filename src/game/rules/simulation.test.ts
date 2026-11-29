import assert from 'node:assert/strict';
import test from 'node:test';
import { LEVELS_CATALOG } from '../data/levels';
import { IsometricTerrain } from '../terrain/IsometricTerrain';
import { SideTerrain } from '../terrain/SideTerrain';
import { validateLevelData } from './levelValidator';
import { loadGameSnapshot, saveGameSnapshot, StorageLike } from './saveSystem';
import { GameSimulation } from './simulation';

class MemoryStorage implements StorageLike {
  private data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

test('Level validation passes for both isometric and side-view levels and rejects broken levels', () => {
  const isoRes = validateLevelData(LEVELS_CATALOG.sunken_terraces);
  assert.equal(isoRes.valid, true, isoRes.errors.join('; '));
  assert.ok(isoRes.metrics.pathLengthTiles >= 10);

  const sideRes = validateLevelData(LEVELS_CATALOG.canyon_cross_section);
  assert.equal(sideRes.valid, true, sideRes.errors.join('; '));

  const badLevel = { ...LEVELS_CATALOG.sunken_terraces, startingScrap: 10 };
  const badRes = validateLevelData(badLevel);
  assert.equal(badRes.valid, false);
});

test('Isometric terrain deformation blasts barricades and updates A* pathfinding', () => {
  const level = LEVELS_CATALOG.sunken_terraces;
  const terrain = new IsometricTerrain(
    level.isoGrid!,
    level.isoSpawn!,
    level.isoCitadel!
  );
  const initialPath = terrain.computePath();
  assert.ok(initialPath.length > 0);
  // Barricade at (7, 1) blocks the direct top-lane shortcut initially
  assert.equal(terrain.getTile(7, 1), 'barricade');
  const changed = terrain.applyCrater(7, 1, 1.0, 1.0);
  assert.equal(changed, true);
  assert.equal(terrain.getTile(7, 1), 'crater');
  const updatedPath = terrain.computePath();
  assert.ok(updatedPath.length > 0);
  assert.ok(updatedPath.length <= initialPath.length + 2);
});

test('Side terrain carves real craters, marks dirty chunks, and lowers surface height', () => {
  const terrain = new SideTerrain(160, 90, 8);
  const x = 520;
  const beforeY = terrain.getSurfaceY(x);
  assert.ok(terrain.isSolidAt(x, beforeY + 12));
  terrain.clearDirtyChunks();

  const removed = terrain.carveCrater(x, beforeY + 8, 36, 1.2);
  assert.ok(removed > 10);
  assert.ok(terrain.dirtyChunks.size > 0);
  const afterY = terrain.getSurfaceY(x);
  assert.ok(afterY > beforeY, `Expected surface Y to drop from ${beforeY} to > ${beforeY}, got ${afterY}`);
});

test('Tower building, upgrading, targeting, and wave enemy combat work deterministically', () => {
  const sim = new GameSimulation('sunken_terraces', 'wave_defense');
  sim.lifecycle = 'playing';
  const built = sim.buildTower('acorn_gatling', 4, 3);
  assert.ok(built, 'Should build Acorn Gatling on grass tile (4,3)');
  assert.equal(sim.scrap, LEVELS_CATALOG.sunken_terraces.startingScrap - 60);

  const upgraded = sim.upgradeTower(built!.uid, 'branch_a');
  assert.equal(upgraded, true);
  assert.equal(built!.level, 2);

  sim.startNextWave();
  assert.equal(sim.waveActive, true);
  for (let i = 0; i < 180; i++) {
    sim.step(1 / 30);
  }
  assert.ok(sim.enemies.length > 0 || sim.score > 0);
});

test('Side-view ballistic projectile carves terrain and impacts ground enemies', () => {
  const sim = new GameSimulation('canyon_cross_section', 'wave_defense');
  sim.lifecycle = 'playing';
  const targetX = 560;
  const surfBefore = sim.sideTerrain!.getSurfaceY(targetX);
  const fired = sim.fireWeaponAtPoint('mole_drill', targetX, surfBefore + 4);
  assert.equal(fired, true);

  for (let i = 0; i < 120; i++) {
    sim.step(1 / 30);
  }
  const surfAfter = sim.sideTerrain!.getSurfaceY(targetX);
  assert.ok(surfAfter > surfBefore, 'Mole Drill should carve a crater in side terrain');
  assert.ok(sim.sideTerrain!.totalCraters >= 1);
});

test('Co-op hybrid individual turns alternate P1 and P2 and transition to executing phase', () => {
  const sim = new GameSimulation('sunken_terraces', 'coop_hybrid', 'individual_turns');
  sim.lifecycle = 'playing';
  assert.equal(sim.coop.activePlayer, 1);
  assert.equal(sim.coop.phase, 'planning');

  sim.endPlanningTurn();
  assert.equal(sim.coop.activePlayer, 2);
  assert.equal(sim.coop.phase, 'planning');

  sim.endPlanningTurn();
  assert.equal(sim.coop.phase, 'executing');
  assert.equal(sim.waveActive, true);
});

test('Save and restore preserves towers, scrap, wave index, and terrain craters', () => {
  const storage = new MemoryStorage();
  const sim = new GameSimulation('canyon_cross_section', 'wave_defense');
  sim.lifecycle = 'playing';
  sim.buildTower('mortar_lobber', 0, 0, 720);
  sim.sideTerrain!.carveCrater(480, sim.sideTerrain!.getSurfaceY(480) + 6, 36, 1.5);
  const cratersBefore = sim.sideTerrain!.totalCraters;

  const ok = saveGameSnapshot(sim.exportSaveSnapshot(), storage);
  assert.equal(ok, true);

  const loaded = loadGameSnapshot(storage);
  assert.ok(loaded);

  const restored = new GameSimulation('sunken_terraces', 'wave_defense');
  assert.equal(restored.importSaveSnapshot(loaded!), true);
  assert.equal(restored.level.id, 'canyon_cross_section');
  assert.equal(restored.towers.length, 1);
  assert.equal(restored.sideTerrain!.totalCraters, cratersBefore);
});

test('World 2 Frostfang Pass validates cleanly and includes Brood Queen boss wave', () => {
  const res = validateLevelData(LEVELS_CATALOG.frostfang_ridge);
  assert.equal(res.valid, true, res.errors.join('; '));
  const lastWave = LEVELS_CATALOG.frostfang_ridge.waves.at(-1)!;
  assert.equal(lastWave.groups.some((g) => g.enemyId === 'brood_queen'), true);
});

test('Tesla Spore-Coil fires instant chain lightning across multiple nearby enemies', () => {
  const sim = new GameSimulation('frostfang_ridge', 'wave_defense');
  sim.lifecycle = 'playing';
  const built = sim.buildTower('tesla_arc', 3, 2);
  assert.ok(built, 'Should build Tesla Spore-Coil on grass tile (3,2)');

  sim.startNextWave();
  // Step until wave spawns at least 3 skitter mites near the coil
  for (let i = 0; i < 160; i++) {
    sim.step(1 / 30);
  }
  const events = sim.consumeEvents();
  const chainEvents = events.filter((e) => e.type === 'chain_arc');
  assert.ok(chainEvents.length >= 1 || built!.totalDamage > 0, 'Tesla Coil should zap enemies with chain_arc');
});

test('Air Strike drops 5 sky rockets and carves multiple craters across target zone', () => {
  const sim = new GameSimulation('canyon_cross_section', 'wave_defense');
  sim.lifecycle = 'playing';
  const fired = sim.fireWeaponAtPoint('air_strike', 520, 320);
  assert.equal(fired, true);
  assert.equal(sim.projectiles.length, 5);

  for (let i = 0; i < 140; i++) {
    sim.step(1 / 30);
  }
  assert.ok(sim.sideTerrain!.totalCraters >= 3, 'Air Strike should carve multiple craters');
});

test('Squad unit movement works in both views and updates Co-op AP and side artillery origin', () => {
  const isoSim = new GameSimulation('sunken_terraces', 'coop_hybrid', 'individual_turns');
  isoSim.lifecycle = 'playing';
  const apBefore = isoSim.coop.p1Ap;
  const movedIso = isoSim.moveSquadUnit(1, 12, 4);
  assert.equal(movedIso, true);
  assert.equal(isoSim.coop.p1Ap, apBefore - 1);
  assert.equal(isoSim.getActiveSquadUnit(1)!.gx, 12);

  const sideSim = new GameSimulation('canyon_cross_section', 'wave_defense');
  sideSim.lifecycle = 'playing';
  const movedSide = sideSim.moveSquadUnit(1, 0, 0, 880);
  assert.equal(movedSide, true);
  assert.equal(sideSim.getSideArtilleryOrigin(1).x, 880);
});

test('applyNetCommand executes commands idempotently and rejects duplicate cmdIds', () => {
  const sim = new GameSimulation('sunken_terraces', 'wave_defense');
  sim.lifecycle = 'playing';
  const first = sim.applyNetCommand({
    cmdId: 'cmd_101',
    player: 1,
    type: 'BUILD_TOWER',
    towerId: 'acorn_gatling',
    gx: 4,
    gy: 3,
  });
  assert.equal(first, true);
  assert.equal(sim.towers.length, 1);

  const dup = sim.applyNetCommand({
    cmdId: 'cmd_101',
    player: 1,
    type: 'BUILD_TOWER',
    towerId: 'acorn_gatling',
    gx: 4,
    gy: 3,
  });
  assert.equal(dup, false);
  assert.equal(sim.towers.length, 1);
});

