export type CameraMode = 'isometric' | 'side';

export type GameMode = 'wave_defense' | 'turn_tactical' | 'coop_hybrid';

export type CoopTurnRule = 'team_turn' | 'individual_turns';

export type GameLifecycleState = 'title' | 'playing' | 'paused' | 'gameover';

export type GameOutcome = 'none' | 'victory' | 'defeat';

export type TowerCategory =
  | 'rapid_fire'
  | 'heavy_cannon'
  | 'electric'
  | 'freezing'
  | 'poison'
  | 'laser'
  | 'trap'
  | 'support'
  | 'resource'
  | 'detector';

export type TowerId =
  | 'acorn_gatling'
  | 'mortar_lobber'
  | 'frost_spire'
  | 'tesla_arc';

export type UpgradeBranchId = 'branch_a' | 'branch_b';

export type WeaponId =
  | 'bazooka_shell'
  | 'cluster_bomb'
  | 'mole_drill'
  | 'air_strike';

export type EnemyId =
  | 'skitter_mite'
  | 'ironback_grub'
  | 'buzzer_wasp'
  | 'brood_queen';

export type TargetingPriority = 'first' | 'strongest' | 'closest';

export interface TowerUpgradeOption {
  id: UpgradeBranchId;
  name: string;
  roleTag: string;
  cost: number;
  damageMultiplier: number;
  rangeBonus: number;
  fireRateMultiplier: number;
  splashRadiusBonus?: number;
  armorPierce?: number;
  slowBonus?: number;
  craterBonus?: number;
  burstCount?: number;
  chainCountBonus?: number;
}

export interface TowerDef {
  id: TowerId;
  name: string;
  category: TowerCategory;
  roleSummary: string;
  cost: number;
  apCost: number;
  range: number;
  fireRate: number;
  damage: number;
  splashRadius: number;
  chainCount?: number;
  armorPierce: number;
  slowFactor: number;
  slowDuration: number;
  craterPower: number;
  canHitFlying: boolean;
  canHitGround: boolean;
  projectileSpeed: number;
  color: string;
  accentColor: string;
  upgrades: [TowerUpgradeOption, TowerUpgradeOption];
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  roleSummary: string;
  cooldownSec: number;
  apCost: number;
  scrapCost: number;
  damage: number;
  splashRadius: number;
  craterRadius: number;
  craterPower: number;
  knockback: number;
  windFactor: number;
  splitCount: number;
  projectileSpeed: number;
  color: string;
}

export interface EnemyDef {
  id: EnemyId;
  name: string;
  role: 'fast' | 'armored' | 'flying' | 'burrowing' | 'explosive' | 'healer' | 'commander' | 'boss';
  maxHp: number;
  speed: number;
  armor: number;
  flying: boolean;
  bounty: number;
  citadelDamage: number;
  radius: number;
  color: string;
  trimColor: string;
}

export interface WaveSpawnGroup {
  enemyId: EnemyId;
  count: number;
  intervalSec: number;
  delaySec: number;
}

export interface WaveDef {
  waveNumber: number;
  name: string;
  rewardScrap: number;
  groups: WaveSpawnGroup[];
}

export type IsoTileKind = 'grass' | 'dirt' | 'barricade' | 'crater' | 'hazard_pit' | 'spawn' | 'citadel' | 'cliff';

export interface LevelDef {
  id: string;
  worldId: string;
  name: string;
  subtitle: string;
  cameraMode: CameraMode;
  width: number;
  height: number;
  tileSize: number;
  startingScrap: number;
  startingLives: number;
  windSpeed: number;
  isoGrid?: IsoTileKind[][];
  isoSpawn?: { gx: number; gy: number };
  isoCitadel?: { gx: number; gy: number };
  sideCitadelX?: number;
  sideSpawnX?: number;
  availableTowers: TowerId[];
  availableWeapons: WeaponId[];
  waves: WaveDef[];
  victoryReward: number;
}

export interface SquadWormUnit {
  id: 'p1_bristle' | 'p2_pip';
  name: string;
  ownerPlayer: 1 | 2;
  gx: number;
  gy: number;
  x: number;
  y: number;
  color: string;
  helmetColor: string;
}

export interface TowerInstance {
  uid: string;
  defId: TowerId;
  ownerPlayer: 1 | 2;
  gx: number;
  gy: number;
  x: number;
  y: number;
  level: number;
  branch?: UpgradeBranchId;
  targeting: TargetingPriority;
  cooldownRemaining: number;
  angle: number;
  totalDamage: number;
  kills: number;
  recoil: number;
}

export interface EnemyInstance {
  uid: string;
  defId: EnemyId;
  hp: number;
  maxHp: number;
  armor: number;
  flying: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gx: number;
  gy: number;
  pathIndex: number;
  path: Array<{ gx: number; gy: number }>;
  slowTimer: number;
  slowFactor: number;
  brittleBonus: number;
  hitFlashTimer: number;
  grounded: boolean;
  dead: boolean;
  deathTimer: number;
  reachedCitadel: boolean;
  walkDistance: number;
}

export interface ProjectileInstance {
  uid: string;
  source: 'tower' | 'weapon';
  weaponId?: WeaponId;
  towerId?: TowerId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  targetX?: number;
  targetY?: number;
  damage: number;
  splashRadius: number;
  armorPierce: number;
  slowFactor: number;
  slowDuration: number;
  craterRadius: number;
  craterPower: number;
  knockback: number;
  windFactor: number;
  splitCount: number;
  hasSplit: boolean;
  age: number;
  color: string;
  ownerTowerUid?: string;
}

export interface GameEvent {
  type:
    | 'explosion'
    | 'tower_fire'
    | 'chain_arc'
    | 'enemy_hit'
    | 'enemy_killed'
    | 'terrain_carved'
    | 'tower_built'
    | 'tower_upgraded'
    | 'squad_moved'
    | 'citadel_hit'
    | 'wave_started'
    | 'wave_cleared'
    | 'turn_changed'
    | 'victory'
    | 'defeat';
  x?: number;
  y?: number;
  toX?: number;
  toY?: number;
  radius?: number;
  intensity?: number;
  label?: string;
  color?: string;
}

export interface CoopState {
  turnRule: CoopTurnRule;
  activePlayer: 1 | 2;
  phase: 'planning' | 'executing';
  turnNumber: number;
  p1Ap: number;
  p2Ap: number;
  maxApPerTurn: number;
  p1Scrap: number;
  p2Scrap: number;
  executionTimer: number;
}

export type NetCommand =
  | {
      cmdId: string;
      player: 1 | 2;
      type: 'BUILD_TOWER';
      towerId: TowerId;
      gx: number;
      gy: number;
      worldX?: number;
    }
  | {
      cmdId: string;
      player: 1 | 2;
      type: 'UPGRADE_TOWER';
      towerUid: string;
      branch: UpgradeBranchId;
    }
  | {
      cmdId: string;
      player: 1 | 2;
      type: 'SELL_TOWER';
      towerUid: string;
    }
  | {
      cmdId: string;
      player: 1 | 2;
      type: 'FIRE_WEAPON';
      weaponId: WeaponId;
      x: number;
      y: number;
    }
  | {
      cmdId: string;
      player: 1 | 2;
      type: 'MOVE_SQUAD';
      gx: number;
      gy: number;
      worldX?: number;
    }
  | {
      cmdId: string;
      player: 1 | 2;
      type: 'START_WAVE';
    }
  | {
      cmdId: string;
      player: 1 | 2;
      type: 'END_TURN';
    };

export interface HudSnapshot {
  lifecycle: GameLifecycleState;
  outcome: GameOutcome;
  levelId: string;
  levelName: string;
  cameraMode: CameraMode;
  gameMode: GameMode;
  coop: CoopState;
  scrap: number;
  lives: number;
  maxLives: number;
  waveIndex: number;
  totalWaves: number;
  waveActive: boolean;
  waveCountdown: number;
  enemiesAlive: number;
  score: number;
  bestScore: number;
  windSpeed: number;
  cratersCount: number;
  moveSquadTool: boolean;
  selectedTowerTool: TowerId | null;
  selectedWeaponTool: WeaponId | null;
  selectedTowerInstance: TowerInstance | null;
  weaponCooldowns: Record<WeaponId, number>;
  speedMultiplier: 1 | 2;
  squadUnits: SquadWormUnit[];
}
