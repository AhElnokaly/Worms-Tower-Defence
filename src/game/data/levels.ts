import { IsoTileKind, LevelDef } from '../types';

const ISO_MAP_LEGEND: Record<string, IsoTileKind> = {
  '.': 'grass',
  'd': 'dirt',
  'b': 'barricade',
  'c': 'cliff',
  'h': 'hazard_pit',
  'S': 'spawn',
  'C': 'citadel',
};

function parseIsoGrid(rows: string[]): IsoTileKind[][] {
  return rows.map((row) =>
    row.split('').map((ch) => ISO_MAP_LEGEND[ch] ?? 'grass')
  );
}

const SUNKEN_TERRACES_GRID = parseIsoGrid([
  'cc............cc',
  'c..ddddbdddd...c',
  'Sddd..c.c..dd..c',
  '..d...c.c...d..c',
  '..dbdd.c..dbdddC',
  '..d...c.c...d...',
  '..dd..c.c..dd...',
  'c..dddddddddd..c',
  'c...c....c.....c',
  'cc..c....c....cc',
]);

const FROSTFANG_RIDGE_GRID = parseIsoGrid([
  'cc...c....c...cc',
  'Sdd..c....c...cc',
  '..d..bddddb...cc',
  '..dddd....d....c',
  '..c..d....dddddC',
  '..c..dd..dd....c',
  '.....cddddc....c',
  'c..............c',
  'c......cc......c',
  'cc............cc',
]);

export const LEVELS_CATALOG: Record<string, LevelDef> = {
  sunken_terraces: {
    id: 'sunken_terraces',
    worldId: 'world_1_verdant_burrows',
    name: 'Sunken Terraces',
    subtitle: 'World 1 · Isometric Battlefield & A* Crater Routing',
    cameraMode: 'isometric',
    width: 16,
    height: 10,
    tileSize: 64,
    startingScrap: 220,
    startingLives: 12,
    windSpeed: 10,
    isoGrid: SUNKEN_TERRACES_GRID,
    isoSpawn: { gx: 0, gy: 2 },
    isoCitadel: { gx: 15, gy: 4 },
    availableTowers: ['acorn_gatling', 'mortar_lobber', 'frost_spire', 'tesla_arc'],
    availableWeapons: ['bazooka_shell', 'cluster_bomb', 'mole_drill', 'air_strike'],
    victoryReward: 150,
    waves: [
      {
        waveNumber: 1,
        name: 'Scout Skirmish',
        rewardScrap: 55,
        groups: [
          { enemyId: 'skitter_mite', count: 5, intervalSec: 1.35, delaySec: 0 },
        ],
      },
      {
        waveNumber: 2,
        name: 'Shell & Wing',
        rewardScrap: 70,
        groups: [
          { enemyId: 'skitter_mite', count: 5, intervalSec: 1.15, delaySec: 0 },
          { enemyId: 'buzzer_wasp', count: 3, intervalSec: 1.8, delaySec: 2.0 },
        ],
      },
      {
        waveNumber: 3,
        name: 'Ironback Vanguard',
        rewardScrap: 85,
        groups: [
          { enemyId: 'ironback_grub', count: 3, intervalSec: 2.5, delaySec: 0 },
          { enemyId: 'skitter_mite', count: 6, intervalSec: 1.0, delaySec: 1.5 },
        ],
      },
      {
        waveNumber: 4,
        name: 'Bastion Siege',
        rewardScrap: 110,
        groups: [
          { enemyId: 'ironback_grub', count: 4, intervalSec: 2.2, delaySec: 0 },
          { enemyId: 'buzzer_wasp', count: 5, intervalSec: 1.3, delaySec: 1.0 },
          { enemyId: 'skitter_mite', count: 7, intervalSec: 0.85, delaySec: 3.0 },
        ],
      },
    ],
  },
  canyon_cross_section: {
    id: 'canyon_cross_section',
    worldId: 'world_1_verdant_burrows',
    name: 'Canyon Cross-Section',
    subtitle: 'World 1 · Side-View Artillery & Chunk Carving',
    cameraMode: 'side',
    width: 160,
    height: 90,
    tileSize: 8,
    startingScrap: 230,
    startingLives: 12,
    windSpeed: -16,
    sideSpawnX: 96,
    sideCitadelX: 1152,
    availableTowers: ['acorn_gatling', 'mortar_lobber', 'frost_spire', 'tesla_arc'],
    availableWeapons: ['bazooka_shell', 'cluster_bomb', 'mole_drill', 'air_strike'],
    victoryReward: 160,
    waves: [
      {
        waveNumber: 1,
        name: 'Ridge Runners',
        rewardScrap: 55,
        groups: [
          { enemyId: 'skitter_mite', count: 5, intervalSec: 1.4, delaySec: 0 },
        ],
      },
      {
        waveNumber: 2,
        name: 'Canyon Air-Raid',
        rewardScrap: 70,
        groups: [
          { enemyId: 'skitter_mite', count: 4, intervalSec: 1.25, delaySec: 0 },
          { enemyId: 'buzzer_wasp', count: 3, intervalSec: 1.9, delaySec: 1.8 },
        ],
      },
      {
        waveNumber: 3,
        name: 'Trench Breachers',
        rewardScrap: 90,
        groups: [
          { enemyId: 'ironback_grub', count: 3, intervalSec: 2.6, delaySec: 0 },
          { enemyId: 'skitter_mite', count: 5, intervalSec: 1.1, delaySec: 1.2 },
        ],
      },
      {
        waveNumber: 4,
        name: 'Gorge Onslaught',
        rewardScrap: 120,
        groups: [
          { enemyId: 'ironback_grub', count: 4, intervalSec: 2.2, delaySec: 0 },
          { enemyId: 'buzzer_wasp', count: 5, intervalSec: 1.35, delaySec: 1.0 },
          { enemyId: 'skitter_mite', count: 6, intervalSec: 0.9, delaySec: 2.5 },
        ],
      },
    ],
  },
  frostfang_ridge: {
    id: 'frostfang_ridge',
    worldId: 'world_2_frostfang_pass',
    name: 'Frostfang Pass',
    subtitle: 'World 2 · Dual Bridges & Brood Queen Boss',
    cameraMode: 'isometric',
    width: 16,
    height: 10,
    tileSize: 64,
    startingScrap: 260,
    startingLives: 14,
    windSpeed: 18,
    isoGrid: FROSTFANG_RIDGE_GRID,
    isoSpawn: { gx: 0, gy: 1 },
    isoCitadel: { gx: 15, gy: 4 },
    availableTowers: ['acorn_gatling', 'mortar_lobber', 'frost_spire', 'tesla_arc'],
    availableWeapons: ['bazooka_shell', 'cluster_bomb', 'mole_drill', 'air_strike'],
    victoryReward: 240,
    waves: [
      {
        waveNumber: 1,
        name: 'Frost Scouts',
        rewardScrap: 65,
        groups: [
          { enemyId: 'skitter_mite', count: 6, intervalSec: 1.25, delaySec: 0 },
        ],
      },
      {
        waveNumber: 2,
        name: 'Winged Swarm',
        rewardScrap: 80,
        groups: [
          { enemyId: 'buzzer_wasp', count: 4, intervalSec: 1.5, delaySec: 0 },
          { enemyId: 'skitter_mite', count: 5, intervalSec: 1.1, delaySec: 1.5 },
        ],
      },
      {
        waveNumber: 3,
        name: 'Armored Column',
        rewardScrap: 100,
        groups: [
          { enemyId: 'ironback_grub', count: 4, intervalSec: 2.2, delaySec: 0 },
          { enemyId: 'buzzer_wasp', count: 4, intervalSec: 1.4, delaySec: 2.0 },
        ],
      },
      {
        waveNumber: 4,
        name: 'Brood Queen Assault',
        rewardScrap: 160,
        groups: [
          { enemyId: 'brood_queen', count: 1, intervalSec: 1.0, delaySec: 0.5 },
          { enemyId: 'ironback_grub', count: 3, intervalSec: 2.4, delaySec: 2.5 },
          { enemyId: 'skitter_mite', count: 6, intervalSec: 1.0, delaySec: 3.5 },
        ],
      },
    ],
  },
};

export const LEVEL_LIST: LevelDef[] = Object.values(LEVELS_CATALOG);
