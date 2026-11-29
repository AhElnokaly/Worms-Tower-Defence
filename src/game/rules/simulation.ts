import { ENEMIES_CATALOG } from '../data/enemies';
import { LEVELS_CATALOG } from '../data/levels';
import { TOWERS_CATALOG } from '../data/towers';
import { WEAPONS_CATALOG } from '../data/weapons';
import { IsometricTerrain } from '../terrain/IsometricTerrain';
import { SideTerrain } from '../terrain/SideTerrain';
import {
  CameraMode,
  CoopState,
  CoopTurnRule,
  EnemyId,
  EnemyInstance,
  GameEvent,
  GameLifecycleState,
  GameMode,
  GameOutcome,
  HudSnapshot,
  LevelDef,
  NetCommand,
  ProjectileInstance,
  SquadWormUnit,
  TowerId,
  TowerInstance,
  UpgradeBranchId,
  WeaponId,
} from '../types';
import { SaveSnapshot } from './saveSystem';

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
export const ISO_ORIGIN_X = 538;
export const ISO_ORIGIN_Y = 148;
export const GRAVITY_PX = 420;

interface PendingSpawn {
  enemyId: EnemyId;
  spawnAt: number;
}

export class GameSimulation {
  level: LevelDef;
  lifecycle: GameLifecycleState = 'title';
  outcome: GameOutcome = 'none';
  gameMode: GameMode = 'wave_defense';
  cameraMode: CameraMode = 'isometric';

  isoTerrain: IsometricTerrain | null = null;
  sideTerrain: SideTerrain | null = null;

  towers: TowerInstance[] = [];
  enemies: EnemyInstance[] = [];
  projectiles: ProjectileInstance[] = [];
  squadUnits: SquadWormUnit[] = [];
  events: GameEvent[] = [];

  scrap = 200;
  lives = 12;
  maxLives = 12;
  waveIndex = 0; // 0-based completed/current index
  waveActive = false;
  waveElapsed = 0;
  waveCountdown = 3.5;
  pendingSpawns: PendingSpawn[] = [];
  score = 0;
  bestScore = 0;
  windSpeed = 10;
  speedMultiplier: 1 | 2 = 1;

  moveSquadTool = false;
  selectedTowerTool: TowerId | null = 'acorn_gatling';
  selectedWeaponTool: WeaponId | null = null;
  selectedTowerUid: string | null = null;

  weaponCooldowns: Record<WeaponId, number> = {
    bazooka_shell: 0,
    cluster_bomb: 0,
    mole_drill: 0,
    air_strike: 0,
  };

  squadMoveCooldowns: Record<1 | 2, number> = {
    1: 0,
    2: 0,
  };

  coop: CoopState = {
    turnRule: 'team_turn',
    activePlayer: 1,
    phase: 'planning',
    turnNumber: 1,
    p1Ap: 4,
    p2Ap: 4,
    maxApPerTurn: 4,
    p1Scrap: 140,
    p2Scrap: 140,
    executionTimer: 0,
  };

  private uidSeq = 1;
  private hazardTickAccum = 0;
  private processedCmdIds = new Set<string>();

  constructor(
    levelId = 'sunken_terraces',
    gameMode: GameMode = 'wave_defense',
    coopTurnRule: CoopTurnRule = 'team_turn'
  ) {
    this.level = LEVELS_CATALOG[levelId] ?? LEVELS_CATALOG.sunken_terraces;
    this.reset(levelId, gameMode, coopTurnRule);
  }

  private nextUid(prefix: string): string {
    return `${prefix}_${this.uidSeq++}`;
  }

  reset(
    levelId = this.level.id,
    gameMode: GameMode = this.gameMode,
    coopTurnRule: CoopTurnRule = this.coop.turnRule
  ): void {
    this.level = LEVELS_CATALOG[levelId] ?? LEVELS_CATALOG.sunken_terraces;
    this.cameraMode = this.level.cameraMode;
    this.gameMode = gameMode;
    this.outcome = 'none';
    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.events = [];
    this.pendingSpawns = [];
    this.processedCmdIds.clear();
    this.scrap = this.level.startingScrap;
    this.lives = this.level.startingLives;
    this.maxLives = this.level.startingLives;
    this.waveIndex = 0;
    this.waveActive = false;
    this.waveElapsed = 0;
    this.waveCountdown = this.gameMode === 'wave_defense' ? 4.0 : 0;
    this.score = 0;
    this.windSpeed = this.level.windSpeed;
    this.moveSquadTool = false;
    this.selectedTowerTool = this.level.availableTowers[0] ?? null;
    this.selectedWeaponTool = null;
    this.selectedTowerUid = null;
    this.weaponCooldowns = {
      bazooka_shell: 0,
      cluster_bomb: 0,
      mole_drill: 0,
      air_strike: 0,
    };
    this.squadMoveCooldowns = { 1: 0, 2: 0 };

    const isTeam = coopTurnRule === 'team_turn';
    this.coop = {
      turnRule: coopTurnRule,
      activePlayer: 1,
      phase: 'planning',
      turnNumber: 1,
      p1Ap: isTeam ? 4 : 2,
      p2Ap: isTeam ? 4 : 2,
      maxApPerTurn: isTeam ? 4 : 2,
      p1Scrap: Math.round(this.level.startingScrap * 0.65),
      p2Scrap: Math.round(this.level.startingScrap * 0.65),
      executionTimer: 0,
    };

    if (this.level.cameraMode === 'isometric' && this.level.isoGrid) {
      this.isoTerrain = new IsometricTerrain(
        this.level.isoGrid,
        this.level.isoSpawn ?? { gx: 0, gy: 2 },
        this.level.isoCitadel ?? { gx: 15, gy: 4 }
      );
      this.sideTerrain = null;
      const c = this.isoTerrain.citadel;
      const p1Coord = { gx: Math.max(2, c.gx - 2), gy: c.gy };
      const p2Coord = {
        gx: Math.max(2, c.gx - 2),
        gy: Math.min(this.isoTerrain.rows - 2, c.gy + 1),
      };
      const p1Pos = IsometricTerrain.isoToScreen(
        p1Coord.gx,
        p1Coord.gy,
        ISO_ORIGIN_X,
        ISO_ORIGIN_Y
      );
      const p2Pos = IsometricTerrain.isoToScreen(
        p2Coord.gx,
        p2Coord.gy,
        ISO_ORIGIN_X,
        ISO_ORIGIN_Y
      );
      this.squadUnits = [
        {
          id: 'p1_bristle',
          name: 'Cmdr. Bristle',
          ownerPlayer: 1,
          gx: p1Coord.gx,
          gy: p1Coord.gy,
          x: p1Pos.x,
          y: p1Pos.y,
          color: '#E07A5F',
          helmetColor: '#B45309',
        },
        {
          id: 'p2_pip',
          name: 'Sapper Pip',
          ownerPlayer: 2,
          gx: p2Coord.gx,
          gy: p2Coord.gy,
          x: p2Pos.x,
          y: p2Pos.y,
          color: '#F4A261',
          helmetColor: '#15803D',
        },
      ];
    } else {
      this.sideTerrain = new SideTerrain(
        this.level.width,
        this.level.height,
        this.level.tileSize
      );
      this.isoTerrain = null;
      const p1X = 1076;
      const p2X = 1012;
      const p1Surf = this.sideTerrain.getSurfaceY(p1X, 240);
      const p2Surf = this.sideTerrain.getSurfaceY(p2X, 240);
      this.squadUnits = [
        {
          id: 'p1_bristle',
          name: 'Cmdr. Bristle',
          ownerPlayer: 1,
          gx: 0,
          gy: 0,
          x: p1X,
          y: p1Surf,
          color: '#E07A5F',
          helmetColor: '#B45309',
        },
        {
          id: 'p2_pip',
          name: 'Sapper Pip',
          ownerPlayer: 2,
          gx: 0,
          gy: 0,
          x: p2X,
          y: p2Surf,
          color: '#F4A261',
          helmetColor: '#15803D',
        },
      ];
    }
  }

  private getActiveBudget(): { scrap: number; ap: number } {
    if (this.gameMode === 'wave_defense') {
      return { scrap: this.scrap, ap: 99 };
    }
    if (this.coop.turnRule === 'team_turn') {
      return { scrap: this.scrap, ap: this.coop.p1Ap };
    }
    return this.coop.activePlayer === 1
      ? { scrap: this.coop.p1Scrap, ap: this.coop.p1Ap }
      : { scrap: this.coop.p2Scrap, ap: this.coop.p2Ap };
  }

  private spendBudget(scrapCost: number, apCost: number): boolean {
    const budget = this.getActiveBudget();
    if (budget.scrap < scrapCost || budget.ap < apCost) return false;
    if (this.gameMode === 'wave_defense') {
      this.scrap -= scrapCost;
      return true;
    }
    if (this.coop.turnRule === 'team_turn') {
      this.scrap -= scrapCost;
      this.coop.p1Ap -= apCost;
      this.coop.p2Ap = this.coop.p1Ap;
      return true;
    }
    if (this.coop.activePlayer === 1) {
      this.coop.p1Scrap -= scrapCost;
      this.coop.p1Ap -= apCost;
    } else {
      this.coop.p2Scrap -= scrapCost;
      this.coop.p2Ap -= apCost;
    }
    return true;
  }

  private addScrap(amount: number): void {
    this.scrap += amount;
    if (this.gameMode !== 'wave_defense' && this.coop.turnRule === 'individual_turns') {
      const half = Math.ceil(amount * 0.5);
      this.coop.p1Scrap += half;
      this.coop.p2Scrap += half;
    }
  }

  getActiveSquadUnit(player: 1 | 2 = this.coop.activePlayer): SquadWormUnit | undefined {
    return (
      this.squadUnits.find((u) => u.ownerPlayer === player) ??
      this.squadUnits[0]
    );
  }

  /**
   * Side-view launcher origin (active worm squad artillery position).
   */
  getSideArtilleryOrigin(player: 1 | 2 = this.coop.activePlayer): { x: number; y: number } {
    const unit = this.getActiveSquadUnit(player);
    const x = unit?.x ?? 1076;
    const surf = this.sideTerrain ? this.sideTerrain.getSurfaceY(x, 240) : 384;
    if (unit) {
      unit.y = surf;
    }
    return { x, y: surf - 22 };
  }

  moveSquadUnit(player: 1 | 2, gx: number, gy: number, worldX?: number): boolean {
    if (this.lifecycle !== 'playing' || this.outcome !== 'none') return false;
    const unit = this.getActiveSquadUnit(player);
    if (!unit) return false;

    if (this.gameMode === 'wave_defense') {
      if (this.squadMoveCooldowns[player] > 0) return false;
    } else {
      if (this.coop.phase !== 'planning') return false;
      if (!this.spendBudget(0, 1)) return false;
    }

    if (this.cameraMode === 'isometric' && this.isoTerrain) {
      if (!this.isoTerrain.inBounds(gx, gy)) return false;
      const tile = this.isoTerrain.getTile(gx, gy);
      if (tile === 'cliff' || tile === 'barricade' || tile === 'spawn' || tile === 'citadel') {
        return false;
      }
      const pos = IsometricTerrain.isoToScreen(gx, gy, ISO_ORIGIN_X, ISO_ORIGIN_Y);
      unit.gx = gx;
      unit.gy = gy;
      unit.x = pos.x;
      unit.y = pos.y;
    } else if (this.sideTerrain && worldX !== undefined) {
      const clampedX = Math.max(180, Math.min(1120, worldX));
      unit.x = clampedX;
      unit.y = this.sideTerrain.getSurfaceY(clampedX, 200);
    } else {
      return false;
    }

    if (this.gameMode === 'wave_defense') {
      this.squadMoveCooldowns[player] = 1.5;
    }

    this.events.push({
      type: 'squad_moved',
      x: unit.x,
      y: unit.y,
      color: unit.color,
      label: unit.name,
    });
    return true;
  }

  canBuildTowerAt(gx: number, gy: number, worldX?: number): { ok: boolean; reason?: string; x: number; y: number } {
    if (this.gameMode !== 'wave_defense' && this.coop.phase !== 'planning') {
      return { ok: false, reason: 'Wait for planning phase', x: 0, y: 0 };
    }
    if (this.cameraMode === 'isometric' && this.isoTerrain) {
      if (!this.isoTerrain.canBuildTower(gx, gy)) {
        return { ok: false, reason: 'Cannot build on road or hazard', x: 0, y: 0 };
      }
      const occupied = this.towers.some((t) => t.gx === gx && t.gy === gy);
      if (occupied) {
        return { ok: false, reason: 'Tile occupied', x: 0, y: 0 };
      }
      const pos = IsometricTerrain.isoToScreen(gx, gy, ISO_ORIGIN_X, ISO_ORIGIN_Y);
      return { ok: true, x: pos.x, y: pos.y };
    } else if (this.sideTerrain && worldX !== undefined) {
      const clampedX = Math.max(210, Math.min(1020, worldX));
      const tooClose = this.towers.some((t) => Math.abs(t.x - clampedX) < 58);
      if (tooClose) {
        return { ok: false, reason: 'Too close to another tower', x: clampedX, y: 0 };
      }
      const surfY = this.sideTerrain.getSurfaceY(clampedX, 240);
      return { ok: true, x: clampedX, y: surfY - 4 };
    }
    return { ok: false, reason: 'Invalid terrain', x: 0, y: 0 };
  }

  buildTower(
    defId: TowerId,
    gx: number,
    gy: number,
    worldX?: number,
    ownerPlayer: 1 | 2 = this.coop.activePlayer
  ): TowerInstance | null {
    const def = TOWERS_CATALOG[defId];
    if (!def) return null;
    const check = this.canBuildTowerAt(gx, gy, worldX);
    if (!check.ok) return null;

    if (!this.spendBudget(def.cost, this.gameMode === 'wave_defense' ? 0 : def.apCost)) {
      return null;
    }

    const tower: TowerInstance = {
      uid: this.nextUid('twr'),
      defId,
      ownerPlayer,
      gx,
      gy,
      x: check.x,
      y: check.y,
      level: 1,
      targeting: 'first',
      cooldownRemaining: 0.15,
      angle: Math.PI,
      totalDamage: 0,
      kills: 0,
      recoil: 0,
    };
    this.towers.push(tower);
    this.selectedTowerUid = tower.uid;
    this.events.push({ type: 'tower_built', x: tower.x, y: tower.y, color: def.color });
    return tower;
  }

  upgradeTower(towerUid: string, branchId: UpgradeBranchId): boolean {
    if (this.gameMode !== 'wave_defense' && this.coop.phase !== 'planning') {
      return false;
    }
    const tower = this.towers.find((t) => t.uid === towerUid);
    if (!tower || tower.branch) return false;
    const def = TOWERS_CATALOG[tower.defId];
    const opt = def.upgrades.find((u) => u.id === branchId);
    if (!opt) return false;

    if (!this.spendBudget(opt.cost, this.gameMode === 'wave_defense' ? 0 : 1)) {
      return false;
    }
    tower.branch = branchId;
    tower.level = 2;
    this.events.push({
      type: 'tower_upgraded',
      x: tower.x,
      y: tower.y,
      label: opt.name,
      color: def.accentColor,
    });
    return true;
  }

  sellTower(towerUid: string): number {
    const idx = this.towers.findIndex((t) => t.uid === towerUid);
    if (idx < 0) return 0;
    const tower = this.towers[idx];
    const def = TOWERS_CATALOG[tower.defId];
    const branchCost = tower.branch
      ? def.upgrades.find((u) => u.id === tower.branch)?.cost ?? 0
      : 0;
    const refund = Math.round((def.cost + branchCost) * 0.7);
    this.addScrap(refund);
    this.towers.splice(idx, 1);
    if (this.selectedTowerUid === towerUid) {
      this.selectedTowerUid = null;
    }
    return refund;
  }

  private getTowerStats(tower: TowerInstance) {
    const def = TOWERS_CATALOG[tower.defId];
    const branch = tower.branch
      ? def.upgrades.find((u) => u.id === tower.branch)
      : undefined;
    return {
      damage: def.damage * (branch?.damageMultiplier ?? 1),
      range: def.range + (branch?.rangeBonus ?? 0),
      fireRate: def.fireRate * (branch?.fireRateMultiplier ?? 1),
      splashRadius: def.splashRadius + (branch?.splashRadiusBonus ?? 0),
      chainCount: (def.chainCount ?? 0) + (branch?.chainCountBonus ?? 0),
      armorPierce: Math.min(1, branch?.armorPierce ?? def.armorPierce),
      slowFactor: Math.min(0.75, def.slowFactor + (branch?.slowBonus ?? 0)),
      slowDuration: def.slowDuration,
      craterPower: def.craterPower + (branch?.craterBonus ?? 0),
      burstCount: branch?.burstCount ?? 1,
      brittleBonus: tower.defId === 'frost_spire' && tower.branch === 'branch_b' ? 0.3 : 0,
      canHitFlying: def.canHitFlying,
      canHitGround: def.canHitGround,
      projectileSpeed: def.projectileSpeed,
      color: def.color,
    };
  }

  fireWeaponAtPoint(weaponId: WeaponId, targetX: number, targetY: number): boolean {
    const def = WEAPONS_CATALOG[weaponId];
    if (!def) return false;
    if (this.gameMode === 'wave_defense') {
      if (this.weaponCooldowns[weaponId] > 0) return false;
      if (!this.spendBudget(def.scrapCost, 0)) return false;
      this.weaponCooldowns[weaponId] = def.cooldownSec;
    } else {
      if (this.coop.phase !== 'planning') return false;
      if (!this.spendBudget(def.scrapCost, def.apCost)) return false;
    }

    // Air Strike carpet-bombs 5 sky rockets around the target point in both views
    if (weaponId === 'air_strike') {
      const count = def.splitCount || 5;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * 52;
        const dropX = Math.max(40, Math.min(WORLD_WIDTH - 40, targetX + offset));
        const dropY = targetY + (i % 2 === 0 ? -12 : 12);
        const dropDelay = i * 0.09;
        if (this.cameraMode === 'side') {
          this.projectiles.push({
            uid: this.nextUid('air'),
            source: 'weapon',
            weaponId,
            x: dropX - 35,
            y: -45 - dropDelay * 320,
            z: 0,
            vx: 45,
            vy: 420,
            vz: 0,
            targetX: dropX,
            targetY: dropY,
            damage: def.damage,
            splashRadius: def.splashRadius,
            armorPierce: 0.72,
            slowFactor: 0,
            slowDuration: 0,
            craterRadius: def.craterRadius,
            craterPower: def.craterPower,
            knockback: def.knockback,
            windFactor: def.windFactor,
            splitCount: 1,
            hasSplit: true,
            age: 0,
            color: def.color,
          });
        } else {
          const flightTime = 0.55 + dropDelay;
          const z0 = 240 + i * 38;
          const vz0 = (-z0 + 210 * flightTime * flightTime) / flightTime;
          this.projectiles.push({
            uid: this.nextUid('air'),
            source: 'weapon',
            weaponId,
            x: dropX - 30,
            y: dropY,
            z: z0,
            vx: 30 / flightTime,
            vy: 0,
            vz: vz0,
            targetX: dropX,
            targetY: dropY,
            damage: def.damage,
            splashRadius: def.splashRadius,
            armorPierce: 0.72,
            slowFactor: 0,
            slowDuration: 0,
            craterRadius: def.craterRadius,
            craterPower: def.craterPower,
            knockback: def.knockback,
            windFactor: 0,
            splitCount: 1,
            hasSplit: true,
            age: 0,
            color: def.color,
          });
        }
      }
      this.events.push({ type: 'tower_fire', x: targetX, y: targetY, color: def.color });
      return true;
    }

    if (this.cameraMode === 'isometric') {
      const unit = this.getActiveSquadUnit();
      const startX = unit?.x ?? 980;
      const startY = (unit?.y ?? 340) - 24;
      const dx = targetX - startX;
      const dy = targetY - startY;
      const dist = Math.max(40, Math.hypot(dx, dy));
      const flightTime = Math.max(0.42, Math.min(1.15, dist / def.projectileSpeed));

      this.projectiles.push({
        uid: this.nextUid('prj'),
        source: 'weapon',
        weaponId,
        x: startX,
        y: startY,
        z: 18,
        vx: dx / flightTime,
        vy: dy / flightTime,
        vz: 210 * flightTime,
        targetX,
        targetY,
        damage: def.damage,
        splashRadius: def.splashRadius,
        armorPierce: 0.65,
        slowFactor: 0,
        slowDuration: 0,
        craterRadius: def.craterRadius,
        craterPower: def.craterPower,
        knockback: def.knockback,
        windFactor: def.windFactor,
        splitCount: def.splitCount,
        hasSplit: false,
        age: 0,
        color: def.color,
      });
    } else {
      const origin = this.getSideArtilleryOrigin();
      const dx = targetX - origin.x;
      const dy = targetY - origin.y;
      const dist = Math.max(80, Math.hypot(dx, dy));
      const speed = Math.max(260, Math.min(760, dist * 0.85));
      const flightTime = Math.max(0.45, Math.min(1.8, dist / speed));
      const vx = (dx - 0.5 * this.windSpeed * def.windFactor * flightTime * flightTime) / flightTime;
      const vy = (dy - 0.5 * GRAVITY_PX * flightTime * flightTime) / flightTime;

      this.projectiles.push({
        uid: this.nextUid('prj'),
        source: 'weapon',
        weaponId,
        x: origin.x,
        y: origin.y,
        z: 0,
        vx,
        vy,
        vz: 0,
        targetX,
        targetY,
        damage: def.damage,
        splashRadius: def.splashRadius,
        armorPierce: 0.65,
        slowFactor: 0,
        slowDuration: 0,
        craterRadius: def.craterRadius,
        craterPower: def.craterPower,
        knockback: def.knockback,
        windFactor: def.windFactor,
        splitCount: def.splitCount,
        hasSplit: false,
        age: 0,
        color: def.color,
      });
    }

    this.events.push({ type: 'tower_fire', x: targetX, y: targetY, color: def.color });
    return true;
  }

  /**
   * Fires a side-view ballistic shot with explicit angle (radians) and power (0..1).
   */
  fireSideBallistic(weaponId: WeaponId, angleRad: number, power01: number): boolean {
    const def = WEAPONS_CATALOG[weaponId];
    if (!def) return false;
    if (this.gameMode === 'wave_defense') {
      if (this.weaponCooldowns[weaponId] > 0) return false;
      if (!this.spendBudget(def.scrapCost, 0)) return false;
      this.weaponCooldowns[weaponId] = def.cooldownSec;
    } else {
      if (this.coop.phase !== 'planning') return false;
      if (!this.spendBudget(def.scrapCost, def.apCost)) return false;
    }

    const origin = this.getSideArtilleryOrigin();
    const clampedPower = Math.max(0.25, Math.min(1.0, power01));
    const speed = def.projectileSpeed * (0.65 + clampedPower * 0.95);
    this.projectiles.push({
      uid: this.nextUid('prj'),
      source: 'weapon',
      weaponId,
      x: origin.x,
      y: origin.y,
      z: 0,
      vx: Math.cos(angleRad) * speed,
      vy: Math.sin(angleRad) * speed,
      vz: 0,
      damage: def.damage,
      splashRadius: def.splashRadius,
      armorPierce: 0.65,
      slowFactor: 0,
      slowDuration: 0,
      craterRadius: def.craterRadius,
      craterPower: def.craterPower,
      knockback: def.knockback,
      windFactor: def.windFactor,
      splitCount: def.splitCount,
      hasSplit: false,
      age: 0,
      color: def.color,
    });
    this.events.push({ type: 'tower_fire', x: origin.x, y: origin.y, color: def.color });
    return true;
  }

  startNextWave(): boolean {
    if (this.outcome !== 'none') return false;
    if (this.waveActive || this.waveIndex >= this.level.waves.length) return false;
    const waveDef = this.level.waves[this.waveIndex];
    this.waveActive = true;
    this.waveElapsed = 0;
    this.pendingSpawns = [];

    for (const group of waveDef.groups) {
      for (let i = 0; i < group.count; i++) {
        this.pendingSpawns.push({
          enemyId: group.enemyId,
          spawnAt: group.delaySec + i * group.intervalSec,
        });
      }
    }
    this.pendingSpawns.sort((a, b) => a.spawnAt - b.spawnAt);

    // Subtle wind shift each wave
    this.windSpeed = Math.round(
      Math.max(-36, Math.min(36, this.level.windSpeed + (this.waveIndex % 2 === 0 ? 6 : -8)))
    );

    this.events.push({
      type: 'wave_started',
      label: `Wave ${waveDef.waveNumber}: ${waveDef.name}`,
    });
    return true;
  }

  /**
   * Advances Co-op or Turn-Based Tactical Combat turns.
   */
  endPlanningTurn(): void {
    if (this.gameMode === 'wave_defense' || this.outcome !== 'none') return;
    if (this.coop.phase !== 'planning') return;

    if (this.coop.turnRule === 'individual_turns' && this.coop.activePlayer === 1) {
      this.coop.activePlayer = 2;
      this.events.push({ type: 'turn_changed', label: 'P2 Sapper Pip Turn' });
      return;
    }

    // Both players finished planning (or Team Turn finished) -> Execute combat phase!
    if (!this.waveActive && this.enemies.length === 0 && this.waveIndex < this.level.waves.length) {
      this.startNextWave();
    }
    this.coop.phase = 'executing';
    this.coop.executionTimer = 4.2;
    this.events.push({ type: 'turn_changed', label: 'Executing Battle Phase' });
  }

  private spawnEnemy(enemyId: EnemyId): void {
    const def = ENEMIES_CATALOG[enemyId];
    if (!def) return;

    if (this.cameraMode === 'isometric' && this.isoTerrain) {
      const start = this.isoTerrain.spawn;
      const pos = IsometricTerrain.isoToScreen(
        start.gx,
        start.gy,
        ISO_ORIGIN_X,
        ISO_ORIGIN_Y
      );
      const path = def.flying
        ? [start, this.isoTerrain.citadel]
        : this.isoTerrain.computePath(start);

      this.enemies.push({
        uid: this.nextUid('enm'),
        defId: enemyId,
        hp: def.maxHp,
        maxHp: def.maxHp,
        armor: def.armor,
        flying: def.flying,
        x: pos.x,
        y: def.flying ? pos.y - 34 : pos.y,
        vx: 0,
        vy: 0,
        gx: start.gx,
        gy: start.gy,
        pathIndex: 1,
        path,
        slowTimer: 0,
        slowFactor: 0,
        brittleBonus: 0,
        hitFlashTimer: 0,
        grounded: !def.flying,
        dead: false,
        deathTimer: 0,
        reachedCitadel: false,
        walkDistance: 0,
      });
    } else if (this.sideTerrain) {
      const startX = this.level.sideSpawnX ?? 96;
      const surfY = this.sideTerrain.getSurfaceY(startX, 200);
      this.enemies.push({
        uid: this.nextUid('enm'),
        defId: enemyId,
        hp: def.maxHp,
        maxHp: def.maxHp,
        armor: def.armor,
        flying: def.flying,
        x: startX,
        y: def.flying ? 210 + (this.uidSeq % 3) * 32 : surfY - def.radius,
        vx: 0,
        vy: 0,
        gx: 0,
        gy: 0,
        pathIndex: 0,
        path: [],
        slowTimer: 0,
        slowFactor: 0,
        brittleBonus: 0,
        hitFlashTimer: 0,
        grounded: !def.flying,
        dead: false,
        deathTimer: 0,
        reachedCitadel: false,
        walkDistance: 0,
      });
    }
  }

  /**
   * Main fixed/clamped simulation tick.
   */
  step(rawDt: number): void {
    if (this.lifecycle !== 'playing' || this.outcome !== 'none') return;
    const dt = Math.min(rawDt, 0.05) * this.speedMultiplier;

    // Co-op planning pause: projectiles in flight still finish, but waves/enemies wait
    const simulationPausedForPlanning =
      this.gameMode !== 'wave_defense' && this.coop.phase === 'planning';

    // Tick weapon & squad move cooldowns
    (Object.keys(this.weaponCooldowns) as WeaponId[]).forEach((k) => {
      if (this.weaponCooldowns[k] > 0) {
        this.weaponCooldowns[k] = Math.max(0, this.weaponCooldowns[k] - dt);
      }
    });
    if (this.squadMoveCooldowns[1] > 0) {
      this.squadMoveCooldowns[1] = Math.max(0, this.squadMoveCooldowns[1] - dt);
    }
    if (this.squadMoveCooldowns[2] > 0) {
      this.squadMoveCooldowns[2] = Math.max(0, this.squadMoveCooldowns[2] - dt);
    }

    if (simulationPausedForPlanning) {
      // Allow already-fired player artillery projectiles to finish resolving even in planning!
      this.stepProjectiles(dt);
      return;
    }

    // In turn-based / co-op execution phase, count down to next planning turn
    if (this.gameMode !== 'wave_defense' && this.coop.phase === 'executing') {
      this.coop.executionTimer -= dt;
    }

    // Wave countdown & spawning
    if (!this.waveActive && this.waveIndex < this.level.waves.length) {
      if (this.gameMode === 'wave_defense') {
        this.waveCountdown -= dt;
        if (this.waveCountdown <= 0) {
          this.startNextWave();
        }
      }
    } else if (this.waveActive) {
      this.waveElapsed += dt;
      while (
        this.pendingSpawns.length > 0 &&
        this.pendingSpawns[0].spawnAt <= this.waveElapsed
      ) {
        const next = this.pendingSpawns.shift()!;
        this.spawnEnemy(next.enemyId);
      }
    }

    this.stepTowers(dt);
    this.stepProjectiles(dt);
    this.stepEnemies(dt);
    this.checkWaveAndOutcome(dt);
  }

  private stepTowers(dt: number): void {
    for (const tower of this.towers) {
      if (tower.recoil > 0) {
        tower.recoil = Math.max(0, tower.recoil - dt * 6);
      }
      if (tower.cooldownRemaining > 0) {
        tower.cooldownRemaining -= dt;
      }
      if (tower.cooldownRemaining > 0) continue;

      const stats = this.getTowerStats(tower);
      const target = this.pickTarget(tower, stats.range, stats.canHitFlying, stats.canHitGround);
      if (!target) continue;

      tower.angle = Math.atan2(target.y - tower.y, target.x - tower.x);
      tower.cooldownRemaining = 1 / stats.fireRate;
      tower.recoil = 1;

      if (tower.defId === 'tesla_arc') {
        this.fireTeslaChain(tower, target, stats);
        continue;
      }

      const isMortar = tower.defId === 'mortar_lobber';
      const dx = target.x - tower.x;
      const dy = target.y - tower.y;
      const dist = Math.max(20, Math.hypot(dx, dy));
      const flightTime = dist / stats.projectileSpeed;

      this.projectiles.push({
        uid: this.nextUid('prj'),
        source: 'tower',
        towerId: tower.defId,
        ownerTowerUid: tower.uid,
        x: tower.x,
        y: tower.y - 16,
        z: 14,
        vx: dx / flightTime,
        vy: isMortar && this.cameraMode === 'side'
          ? (dy - 0.5 * GRAVITY_PX * flightTime * flightTime) / flightTime
          : dy / flightTime,
        vz: isMortar && this.cameraMode === 'isometric' ? 170 * flightTime : 0,
        targetX: target.x,
        targetY: target.y,
        damage: stats.damage,
        splashRadius: stats.splashRadius,
        armorPierce: stats.armorPierce,
        slowFactor: stats.slowFactor,
        slowDuration: stats.slowDuration,
        craterRadius: stats.craterPower > 0 ? 24 : 0,
        craterPower: stats.craterPower,
        knockback: isMortar ? 45 : 0,
        windFactor: 0,
        splitCount: 1,
        hasSplit: false,
        age: 0,
        color: stats.color,
      });

      this.events.push({ type: 'tower_fire', x: tower.x, y: tower.y - 14, color: stats.color });
    }
  }

  private fireTeslaChain(
    tower: TowerInstance,
    firstTarget: EnemyInstance,
    stats: ReturnType<GameSimulation['getTowerStats']>
  ): void {
    const maxHops = Math.max(1, stats.chainCount);
    const hitUids = new Set<string>();
    let currentTarget: EnemyInstance | null = firstTarget;
    let fromX = tower.x;
    let fromY = tower.y - 22;
    let hopDamage = stats.damage;

    for (let hop = 0; hop < maxHops && currentTarget; hop++) {
      hitUids.add(currentTarget.uid);
      const effectiveArmor = currentTarget.armor * (1 - stats.armorPierce);
      const brittleMul = 1 + currentTarget.brittleBonus;
      const dmg = Math.max(4, (hopDamage - effectiveArmor) * brittleMul);
      currentTarget.hp -= dmg;
      currentTarget.hitFlashTimer = 0.1;
      if (stats.slowFactor > 0) {
        currentTarget.slowFactor = Math.max(currentTarget.slowFactor, stats.slowFactor);
        currentTarget.slowTimer = Math.max(currentTarget.slowTimer, stats.slowDuration);
      }
      tower.totalDamage += dmg;

      this.events.push({
        type: 'chain_arc',
        x: fromX,
        y: fromY,
        toX: currentTarget.x,
        toY: currentTarget.y,
        color: '#A78BFA',
      });

      if (currentTarget.hp <= 0 && !currentTarget.dead) {
        currentTarget.dead = true;
        currentTarget.deathTimer = 0.35;
        const bounty = ENEMIES_CATALOG[currentTarget.defId].bounty;
        this.addScrap(bounty);
        this.score += bounty * 5;
        tower.kills += 1;
        this.events.push({
          type: 'enemy_killed',
          x: currentTarget.x,
          y: currentTarget.y,
          label: `+${bounty}`,
          color: '#FDE047',
        });
      }

      fromX = currentTarget.x;
      fromY = currentTarget.y;
      hopDamage *= 0.82;

      // Pick nearest unhit enemy within 130px for next electric hop
      let bestNext: EnemyInstance | null = null;
      let bestDist = 130;
      for (const candidate of this.enemies) {
        if (candidate.dead || candidate.reachedCitadel || hitUids.has(candidate.uid)) {
          continue;
        }
        const d = Math.hypot(candidate.x - fromX, candidate.y - fromY);
        if (d <= bestDist) {
          bestDist = d;
          bestNext = candidate;
        }
      }
      currentTarget = bestNext;
    }

    this.events.push({ type: 'tower_fire', x: tower.x, y: tower.y - 20, color: stats.color });
  }

  private pickTarget(
    tower: TowerInstance,
    range: number,
    canHitFlying: boolean,
    canHitGround: boolean
  ): EnemyInstance | null {
    const candidates = this.enemies.filter((e) => {
      if (e.dead || e.reachedCitadel) return false;
      if (e.flying && !canHitFlying) return false;
      if (!e.flying && !canHitGround) return false;
      return Math.hypot(e.x - tower.x, e.y - tower.y) <= range;
    });
    if (candidates.length === 0) return null;

    if (tower.targeting === 'strongest') {
      candidates.sort((a, b) => b.hp - a.hp);
    } else if (tower.targeting === 'closest') {
      candidates.sort(
        (a, b) =>
          Math.hypot(a.x - tower.x, a.y - tower.y) -
          Math.hypot(b.x - tower.x, b.y - tower.y)
      );
    } else {
      // 'first' — furthest along path or highest x in side view
      candidates.sort((a, b) =>
        this.cameraMode === 'side' ? b.x - a.x : b.pathIndex - a.pathIndex
      );
    }
    return candidates[0];
  }

  private stepProjectiles(dt: number): void {
    const remaining: ProjectileInstance[] = [];

    for (const p of this.projectiles) {
      p.age += dt;
      let impacted = false;

      if (this.cameraMode === 'side') {
        p.vx += this.windSpeed * p.windFactor * dt;
        if (p.source === 'weapon' || p.towerId === 'mortar_lobber') {
          p.vy += GRAVITY_PX * dt;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Cluster bomb mid-air apex split
        if (
          p.weaponId === 'cluster_bomb' &&
          !p.hasSplit &&
          p.splitCount > 1 &&
          p.vy > 15 &&
          p.age > 0.25
        ) {
          p.hasSplit = true;
          for (let i = 0; i < p.splitCount; i++) {
            const spread = (i - (p.splitCount - 1) / 2) * 58;
            remaining.push({
              ...p,
              uid: this.nextUid('sub'),
              vx: p.vx + spread,
              vy: p.vy - 40,
              splitCount: 1,
              hasSplit: true,
              damage: p.damage * 0.72,
              craterRadius: 24,
              splashRadius: 48,
            });
          }
          continue;
        }

        // Hit enemy directly or hit solid terrain
        const directEnemy = this.enemies.find(
          (e) =>
            !e.dead &&
            Math.hypot(e.x - p.x, e.y - p.y) <= ENEMIES_CATALOG[e.defId].radius + 8
        );
        const hitTerrain =
          this.sideTerrain && p.y > 40 && this.sideTerrain.isSolidAt(p.x, p.y);
        if (directEnemy || hitTerrain || p.y >= WORLD_HEIGHT - 12) {
          impacted = true;
        }
      } else {
        // Isometric flight
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.vz !== 0 || p.z > 0) {
          p.vz -= 420 * dt;
          p.z = Math.max(0, p.z + p.vz * dt);
        }

        // Cluster bomb split in iso mid-air
        if (
          p.weaponId === 'cluster_bomb' &&
          !p.hasSplit &&
          p.splitCount > 1 &&
          p.vz < 0 &&
          p.age > 0.22
        ) {
          p.hasSplit = true;
          for (let i = 0; i < p.splitCount; i++) {
            const angle = (i / p.splitCount) * Math.PI * 2;
            remaining.push({
              ...p,
              uid: this.nextUid('sub'),
              vx: p.vx + Math.cos(angle) * 55,
              vy: p.vy + Math.sin(angle) * 35,
              vz: 30,
              splitCount: 1,
              hasSplit: true,
              damage: p.damage * 0.72,
              craterRadius: 26,
              splashRadius: 52,
            });
          }
          continue;
        }

        if (p.targetX !== undefined && p.targetY !== undefined) {
          const distToTarget = Math.hypot(p.x - p.targetX, p.y - p.targetY);
          const airReady = p.weaponId !== 'air_strike' || p.z <= 4;
          if ((distToTarget <= 14 && airReady) || p.age > 1.8) {
            impacted = true;
          }
        }
      }

      if (impacted) {
        this.resolveImpact(p);
      } else if (
        p.x >= -140 &&
        p.x <= WORLD_WIDTH + 140 &&
        p.y >= -320 &&
        p.y <= WORLD_HEIGHT + 80
      ) {
        remaining.push(p);
      }
    }

    this.projectiles = remaining;
  }

  private resolveImpact(p: ProjectileInstance): void {
    const splash = Math.max(18, p.splashRadius);
    let hitCount = 0;

    for (const e of this.enemies) {
      if (e.dead || e.reachedCitadel) continue;
      const dist = Math.hypot(e.x - p.x, e.y - p.y);
      if (dist <= splash + ENEMIES_CATALOG[e.defId].radius) {
        const falloff = p.splashRadius > 0 ? Math.max(0.45, 1 - (dist / (splash + 16)) * 0.5) : 1;
        const effectiveArmor = e.armor * (1 - p.armorPierce);
        const brittleMul = 1 + e.brittleBonus;
        const dmg = Math.max(3, (p.damage * falloff - effectiveArmor) * brittleMul);
        e.hp -= dmg;
        e.hitFlashTimer = 0.09;
        hitCount++;

        if (p.ownerTowerUid) {
          const twr = this.towers.find((t) => t.uid === p.ownerTowerUid);
          if (twr) twr.totalDamage += dmg;
        }

        if (p.slowFactor > 0) {
          e.slowFactor = Math.max(e.slowFactor, p.slowFactor);
          e.slowTimer = Math.max(e.slowTimer, p.slowDuration);
          if (p.towerId === 'frost_spire') {
            const twr = this.towers.find((t) => t.uid === p.ownerTowerUid);
            if (twr?.branch === 'branch_b') e.brittleBonus = 0.3;
          }
        }

        if (p.knockback > 0 && !e.flying) {
          const dirX = e.x >= p.x ? 1 : -1;
          e.vx += dirX * p.knockback;
          if (this.cameraMode === 'side') {
            e.vy -= p.knockback * 0.65;
            e.grounded = false;
          }
        }

        if (e.hp <= 0 && !e.dead) {
          e.dead = true;
          e.deathTimer = 0.35;
          const bounty = ENEMIES_CATALOG[e.defId].bounty;
          this.addScrap(bounty);
          this.score += bounty * 5;
          if (p.ownerTowerUid) {
            const twr = this.towers.find((t) => t.uid === p.ownerTowerUid);
            if (twr) twr.kills += 1;
          }
          this.events.push({
            type: 'enemy_killed',
            x: e.x,
            y: e.y,
            label: `+${bounty}`,
            color: '#FBBF24',
          });
        }
      }
    }

    // Destructible terrain deformation!
    if (p.craterPower > 0 && p.craterRadius > 0) {
      if (this.cameraMode === 'side' && this.sideTerrain) {
        const carved = this.sideTerrain.carveCrater(
          p.x,
          p.y,
          p.craterRadius,
          p.craterPower
        );
        if (carved > 0) {
          this.events.push({
            type: 'terrain_carved',
            x: p.x,
            y: p.y,
            radius: p.craterRadius,
          });
        }
      } else if (this.cameraMode === 'isometric' && this.isoTerrain) {
        const isoCoord = IsometricTerrain.screenToIso(
          p.x,
          p.y,
          ISO_ORIGIN_X,
          ISO_ORIGIN_Y
        );
        const radiusTiles = p.craterRadius >= 45 ? 1.5 : 1.0;
        const deformed = this.isoTerrain.applyCrater(
          isoCoord.gx,
          isoCoord.gy,
          radiusTiles,
          p.craterPower
        );
        if (deformed) {
          // Recompute localized A* paths for all living ground enemies
          for (const e of this.enemies) {
            if (!e.dead && !e.flying) {
              const cur = IsometricTerrain.screenToIso(e.x, e.y, ISO_ORIGIN_X, ISO_ORIGIN_Y);
              const startCoord = this.isoTerrain.isWalkable(cur.gx, cur.gy)
                ? cur
                : { gx: e.gx, gy: e.gy };
              const nextPath = this.isoTerrain.computePath(startCoord);
              if (nextPath.length > 0) {
                e.path = nextPath;
                e.pathIndex = 1;
              }
            }
          }
          this.events.push({
            type: 'terrain_carved',
            x: p.x,
            y: p.y,
            radius: p.craterRadius,
          });
        }
      }
    }

    this.events.push({
      type: hitCount > 0 || p.craterRadius > 0 ? 'explosion' : 'enemy_hit',
      x: p.x,
      y: p.y,
      radius: splash,
      intensity: p.source === 'weapon' ? 1.0 : 0.4,
      color: p.color,
    });
  }

  private stepEnemies(dt: number): void {
    this.hazardTickAccum += dt;
    const applyHazardTick = this.hazardTickAccum >= 0.5;
    if (applyHazardTick) this.hazardTickAccum = 0;

    const alive: EnemyInstance[] = [];

    for (const e of this.enemies) {
      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      }
      if (e.dead) {
        e.deathTimer -= dt;
        if (e.deathTimer > 0) alive.push(e);
        continue;
      }

      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        if (e.slowTimer <= 0) {
          e.slowFactor = 0;
          e.brittleBonus = 0;
        }
      }

      const def = ENEMIES_CATALOG[e.defId];
      let moveSpeed = def.speed * (1 - e.slowFactor);

      if (this.cameraMode === 'isometric' && this.isoTerrain) {
        const tile = this.isoTerrain.getTile(e.gx, e.gy);
        if (!e.flying) {
          if (tile === 'crater') moveSpeed *= 0.62;
          if (tile === 'hazard_pit') {
            moveSpeed *= 0.48;
            if (applyHazardTick) e.hp -= 8;
          }
        }

        if (e.hp <= 0) {
          e.dead = true;
          e.deathTimer = 0.35;
          this.addScrap(def.bounty);
          this.score += def.bounty * 5;
          alive.push(e);
          continue;
        }

        const targetCoord = e.path[e.pathIndex];
        if (!targetCoord) {
          this.damageCitadel(def.citadelDamage, e.x, e.y);
          e.reachedCitadel = true;
          continue;
        }

        const targetPos = IsometricTerrain.isoToScreen(
          targetCoord.gx,
          targetCoord.gy,
          ISO_ORIGIN_X,
          ISO_ORIGIN_Y
        );
        const targetY = e.flying ? targetPos.y - 34 : targetPos.y;
        const dx = targetPos.x - e.x;
        const dy = targetY - e.y;
        const dist = Math.hypot(dx, dy);
        const stepDist = moveSpeed * dt;

        if (dist <= stepDist + 2) {
          e.x = targetPos.x;
          e.y = targetY;
          e.gx = targetCoord.gx;
          e.gy = targetCoord.gy;
          e.pathIndex += 1;
          e.walkDistance += dist;
          if (e.pathIndex >= e.path.length) {
            this.damageCitadel(def.citadelDamage, e.x, e.y);
            e.reachedCitadel = true;
            continue;
          }
        } else {
          e.x += (dx / dist) * stepDist;
          e.y += (dy / dist) * stepDist;
          e.walkDistance += stepDist;
        }
      } else if (this.sideTerrain) {
        // Side-view terrain-following physics + crater climbing/falling!
        const citadelX = this.level.sideCitadelX ?? 1152;
        if (e.flying) {
          e.x += moveSpeed * dt;
          e.y += Math.sin(e.x * 0.04) * 18 * dt;
          e.walkDistance += moveSpeed * dt;
        } else {
          // Decay horizontal knockback velocity
          e.vx *= Math.pow(0.05, dt);
          const nextX = e.x + (moveSpeed + e.vx) * dt;
          const curSurf = this.sideTerrain.getSurfaceY(e.x, e.y);
          const nextSurf = this.sideTerrain.getSurfaceY(nextX, e.y);
          const climbDelta = curSurf - nextSurf; // positive means going uphill

          // Steep crater wall slows climb!
          const effectiveDx =
            climbDelta > 26
              ? moveSpeed * 0.35 * dt
              : (moveSpeed + e.vx) * dt;
          e.x = Math.max(24, e.x + effectiveDx);
          e.walkDistance += Math.abs(effectiveDx);

          const targetGroundY = this.sideTerrain.getSurfaceY(e.x, e.y) - def.radius;
          if (e.y < targetGroundY - 2) {
            // Falling into a freshly blasted crater!
            e.vy += GRAVITY_PX * dt;
            e.y = Math.min(targetGroundY, e.y + e.vy * dt);
            e.grounded = e.y >= targetGroundY - 1;
            if (e.grounded && e.vy > 210) {
              e.hp -= Math.round((e.vy - 200) * 0.14); // Fall damage in deep craters!
              e.vy = 0;
            }
          } else {
            e.y = targetGroundY;
            e.vy = 0;
            e.grounded = true;
          }
        }

        if (e.hp <= 0) {
          e.dead = true;
          e.deathTimer = 0.35;
          this.addScrap(def.bounty);
          this.score += def.bounty * 5;
          alive.push(e);
          continue;
        }

        if (e.x >= citadelX) {
          this.damageCitadel(def.citadelDamage, e.x, e.y);
          e.reachedCitadel = true;
          continue;
        }
      }

      alive.push(e);
    }

    this.enemies = alive;
  }

  private damageCitadel(amount: number, x: number, y: number): void {
    this.lives = Math.max(0, this.lives - amount);
    this.events.push({ type: 'citadel_hit', x, y, intensity: 1.0 });
    if (this.lives <= 0 && this.outcome === 'none') {
      this.outcome = 'defeat';
      this.lifecycle = 'gameover';
      this.events.push({ type: 'defeat' });
    }
  }

  private checkWaveAndOutcome(_dt: number): void {
    if (this.outcome !== 'none') return;

    const livingCount = this.enemies.filter((e) => !e.dead).length;
    if (this.waveActive && this.pendingSpawns.length === 0 && livingCount === 0) {
      const waveDef = this.level.waves[this.waveIndex];
      this.waveActive = false;
      this.waveIndex += 1;
      this.addScrap(waveDef.rewardScrap);
      this.score += waveDef.rewardScrap * 4;
      this.waveCountdown = 5.0;
      this.events.push({
        type: 'wave_cleared',
        label: `Wave ${waveDef.waveNumber} Cleared! +${waveDef.rewardScrap} Scrap`,
      });

      if (this.waveIndex >= this.level.waves.length) {
        this.score += this.level.victoryReward + this.lives * 25;
        this.outcome = 'victory';
        this.lifecycle = 'gameover';
        this.events.push({ type: 'victory' });
        return;
      }
    }

    // Return to planning phase in Co-op / Turn-Based mode after execution timer
    if (
      this.gameMode !== 'wave_defense' &&
      this.coop.phase === 'executing' &&
      (this.coop.executionTimer <= 0 || (!this.waveActive && livingCount === 0))
    ) {
      this.coop.phase = 'planning';
      this.coop.turnNumber += 1;
      this.coop.activePlayer = 1;
      this.coop.p1Ap = this.coop.maxApPerTurn;
      this.coop.p2Ap = this.coop.maxApPerTurn;
      this.addScrap(25); // Turn stipend
      this.events.push({
        type: 'turn_changed',
        label:
          this.coop.turnRule === 'team_turn'
            ? `Turn ${this.coop.turnNumber}: Team Planning`
            : `Turn ${this.coop.turnNumber}: P1 Bristle Turn`,
      });
    }
  }

  consumeEvents(): GameEvent[] {
    const copy = [...this.events];
    this.events = [];
    return copy;
  }

  applyNetCommand(cmd: NetCommand): boolean {
    if (this.processedCmdIds.has(cmd.cmdId)) return false;
    if (this.processedCmdIds.size > 500) {
      this.processedCmdIds.clear();
    }
    this.processedCmdIds.add(cmd.cmdId);

    if (
      this.gameMode !== 'wave_defense' &&
      this.coop.turnRule === 'individual_turns' &&
      this.coop.activePlayer !== cmd.player
    ) {
      return false;
    }

    switch (cmd.type) {
      case 'BUILD_TOWER':
        return this.buildTower(cmd.towerId, cmd.gx, cmd.gy, cmd.worldX, cmd.player) !== null;
      case 'UPGRADE_TOWER':
        return this.upgradeTower(cmd.towerUid, cmd.branch);
      case 'SELL_TOWER':
        return this.sellTower(cmd.towerUid) > 0;
      case 'FIRE_WEAPON':
        return this.fireWeaponAtPoint(cmd.weaponId, cmd.x, cmd.y);
      case 'MOVE_SQUAD':
        return this.moveSquadUnit(cmd.player, cmd.gx, cmd.gy, cmd.worldX);
      case 'START_WAVE':
        return this.startNextWave();
      case 'END_TURN':
        this.endPlanningTurn();
        return true;
      default:
        return false;
    }
  }

  getHudSnapshot(): HudSnapshot {
    const selectedTower =
      this.towers.find((t) => t.uid === this.selectedTowerUid) ?? null;
    const activeScrap =
      this.gameMode !== 'wave_defense' && this.coop.turnRule === 'individual_turns'
        ? this.coop.activePlayer === 1
          ? this.coop.p1Scrap
          : this.coop.p2Scrap
        : this.scrap;

    return {
      lifecycle: this.lifecycle,
      outcome: this.outcome,
      levelId: this.level.id,
      levelName: this.level.name,
      cameraMode: this.cameraMode,
      gameMode: this.gameMode,
      coop: { ...this.coop },
      scrap: activeScrap,
      lives: this.lives,
      maxLives: this.maxLives,
      waveIndex: this.waveIndex,
      totalWaves: this.level.waves.length,
      waveActive: this.waveActive,
      waveCountdown: this.waveCountdown,
      enemiesAlive: this.enemies.filter((e) => !e.dead).length,
      score: Math.round(this.score),
      bestScore: Math.round(Math.max(this.bestScore, this.score)),
      windSpeed: this.windSpeed,
      cratersCount:
        (this.isoTerrain?.totalCraters ?? 0) + (this.sideTerrain?.totalCraters ?? 0),
      moveSquadTool: this.moveSquadTool,
      selectedTowerTool: this.selectedTowerTool,
      selectedWeaponTool: this.selectedWeaponTool,
      selectedTowerInstance: selectedTower ? { ...selectedTower } : null,
      weaponCooldowns: { ...this.weaponCooldowns },
      speedMultiplier: this.speedMultiplier,
      squadUnits: this.squadUnits.map((u) => ({ ...u })),
    };
  }

  exportSaveSnapshot(): SaveSnapshot {
    return {
      version: 1,
      savedAt: new Date().toISOString(),
      levelId: this.level.id,
      cameraMode: this.cameraMode,
      gameMode: this.gameMode,
      coop: { ...this.coop },
      scrap: this.scrap,
      lives: this.lives,
      waveIndex: this.waveIndex,
      score: this.score,
      windSpeed: this.windSpeed,
      towers: this.towers.map((t) => ({ ...t })),
      isoTerrain: this.isoTerrain?.serialize(),
      sideTerrain: this.sideTerrain?.serialize(),
    };
  }

  importSaveSnapshot(snap: SaveSnapshot): boolean {
    if (!LEVELS_CATALOG[snap.levelId]) return false;
    this.reset(snap.levelId, snap.gameMode, snap.coop.turnRule);
    this.coop = { ...snap.coop, phase: 'planning' };
    this.scrap = snap.scrap;
    this.lives = snap.lives;
    this.waveIndex = Math.min(snap.waveIndex, this.level.waves.length - 1);
    this.score = snap.score;
    this.windSpeed = snap.windSpeed;
    this.towers = snap.towers.map((t) => ({ ...t }));
    if (snap.isoTerrain && this.isoTerrain) {
      this.isoTerrain.deserialize(snap.isoTerrain);
    }
    if (snap.sideTerrain && this.sideTerrain) {
      this.sideTerrain.deserialize(snap.sideTerrain);
    }
    this.lifecycle = 'playing';
    return true;
  }
}
