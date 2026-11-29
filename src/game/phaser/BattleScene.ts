import Phaser from 'phaser';
import { soundEngine } from '../audio/soundEngine';
import { ENEMIES_CATALOG } from '../data/enemies';
import { TOWERS_CATALOG } from '../data/towers';
import { WEAPONS_CATALOG } from '../data/weapons';
import {
  GameSimulation,
  GRAVITY_PX,
  ISO_ORIGIN_X,
  ISO_ORIGIN_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../rules/simulation';
import {
  ISO_TILE_H,
  ISO_TILE_W,
  IsometricTerrain,
} from '../terrain/IsometricTerrain';
import {
  SIDE_CELL_AIR,
  SIDE_CELL_HARDROCK,
  SIDE_CELL_TOPSOIL,
} from '../terrain/SideTerrain';
import { GameEvent, HudSnapshot, NetCommand } from '../types';

type DispatchableNetCommand =
  | Omit<Extract<NetCommand, { type: 'BUILD_TOWER' }>, 'cmdId' | 'player'>
  | Omit<Extract<NetCommand, { type: 'FIRE_WEAPON' }>, 'cmdId' | 'player'>
  | Omit<Extract<NetCommand, { type: 'MOVE_SQUAD' }>, 'cmdId' | 'player'>;

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: number;
  gravity: number;
}

interface FloatingTextItem {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
}

interface LightningArc {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

export interface BattleSceneBridge {
  sim: GameSimulation;
  onHudSync: (snapshot: HudSnapshot) => void;
  onDispatchNetCommand?: (cmd: DispatchableNetCommand) => boolean;
}

export class BattleScene extends Phaser.Scene {
  private bridge!: BattleSceneBridge;
  private isoGraphics!: Phaser.GameObjects.Graphics;
  private pathGraphics!: Phaser.GameObjects.Graphics;
  private actorGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private aimGraphics!: Phaser.GameObjects.Graphics;

  private sideSkyImage?: Phaser.GameObjects.Image;
  private sideTerrainCanvasTex?: Phaser.Textures.CanvasTexture;
  private sideTerrainSprite?: Phaser.GameObjects.Image;
  private soilPatternCanvas?: HTMLCanvasElement;
  private soilPattern: CanvasPattern | null = null;

  private pointerWorld = { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.5 };
  private pointerInside = false;
  private hitstopTimer = 0;
  private shakeTrauma = 0;
  private hudSyncTimer = 0;
  private lastSyncedSignature = '';

  private particles: PooledParticle[] = [];
  private particleCursor = 0;
  private floatingTexts: FloatingTextItem[] = [];
  private lightningArcs: LightningArc[] = [];
  private lastRenderedLevelId = '';

  constructor(bridge: BattleSceneBridge) {
    super('battle');
    this.bridge = bridge;
  }

  preload(): void {
    this.load.image(
      'side_sky_bg',
      '/src/assets/images/side_sky_backdrop_1795961908951.jpg'
    );
    this.load.image(
      'soil_tile_tex',
      '/src/assets/images/soil_texture_tile_1795961908681.jpg'
    );
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#1F2937');

    // Pre-allocate zero-GC particle pool (96 items)
    this.particles = Array.from({ length: 96 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      radius: 4,
      color: 0xffffff,
      gravity: 0,
    }));

    this.sideSkyImage = this.add
      .image(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5, 'side_sky_bg')
      .setDisplaySize(WORLD_WIDTH, WORLD_HEIGHT)
      .setDepth(0)
      .setVisible(false);

    this.isoGraphics = this.add.graphics().setDepth(1);
    this.pathGraphics = this.add.graphics().setDepth(2);

    // Side-view dynamic destructible terrain canvas texture
    if (!this.textures.exists('side_terrain_canvas')) {
      this.sideTerrainCanvasTex = this.textures.createCanvas(
        'side_terrain_canvas',
        WORLD_WIDTH,
        WORLD_HEIGHT
      ) ?? undefined;
    } else {
      this.sideTerrainCanvasTex = this.textures.get(
        'side_terrain_canvas'
      ) as Phaser.Textures.CanvasTexture;
    }

    if (this.sideTerrainCanvasTex) {
      this.sideTerrainSprite = this.add
        .image(0, 0, 'side_terrain_canvas')
        .setOrigin(0, 0)
        .setDepth(2)
        .setVisible(false);
    }

    this.prepareSoilPattern();

    this.actorGraphics = this.add.graphics().setDepth(4);
    this.fxGraphics = this.add.graphics().setDepth(6);
    this.aimGraphics = this.add.graphics().setDepth(7);

    this.setupPointerHandlers();
    this.syncCameraSceneMode();
    this.emitHudSnapshot(true);
  }

  private prepareSoilPattern(): void {
    if (!this.textures.exists('soil_tile_tex')) return;
    const src = this.textures.get('soil_tile_tex').getSourceImage() as
      | HTMLImageElement
      | HTMLCanvasElement
      | undefined;
    if (!src) return;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.drawImage(src, 0, 0, 256, 256);
      this.soilPatternCanvas = c;
      const targetCtx = this.sideTerrainCanvasTex?.getContext();
      if (targetCtx) {
        this.soilPattern = targetCtx.createPattern(c, 'repeat');
      }
    }
  }

  private setupPointerHandlers(): void {
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.pointerWorld.x = p.worldX;
      this.pointerWorld.y = p.worldY;
      this.pointerInside = true;
    });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      soundEngine.unlock();
      this.pointerWorld.x = p.worldX;
      this.pointerWorld.y = p.worldY;
      this.pointerInside = true;
      this.handleWorldTap(p.worldX, p.worldY);
    });
  }

  private dispatchOrApply(cmd: DispatchableNetCommand): boolean {
    if (this.bridge.onDispatchNetCommand) {
      return this.bridge.onDispatchNetCommand(cmd);
    }
    const sim = this.bridge.sim;
    if (cmd.type === 'BUILD_TOWER') {
      return sim.buildTower(cmd.towerId, cmd.gx, cmd.gy, cmd.worldX) !== null;
    }
    if (cmd.type === 'FIRE_WEAPON') {
      return sim.fireWeaponAtPoint(cmd.weaponId, cmd.x, cmd.y);
    }
    if (cmd.type === 'MOVE_SQUAD') {
      return sim.moveSquadUnit(sim.coop.activePlayer, cmd.gx, cmd.gy, cmd.worldX);
    }
    return false;
  }

  private handleWorldTap(wx: number, wy: number): void {
    const sim = this.bridge.sim;
    if (sim.lifecycle !== 'playing' || sim.outcome !== 'none') return;

    // 1. Check if tapping an existing tower first (unless weapon or move mode is active)
    if (!sim.selectedWeaponTool && !sim.moveSquadTool) {
      const hitTower = sim.towers.find(
        (t) => Math.hypot(t.x - wx, t.y - wy) <= 30
      );
      if (hitTower) {
        sim.selectedTowerUid = hitTower.uid;
        soundEngine.playUi('click');
        this.emitHudSnapshot(true);
        return;
      }
    }

    // 2. Squad Worm Movement Mode
    if (sim.moveSquadTool) {
      if (sim.cameraMode === 'isometric') {
        const coord = IsometricTerrain.screenToIso(
          wx,
          wy,
          ISO_ORIGIN_X,
          ISO_ORIGIN_Y
        );
        const ok = this.dispatchOrApply({
          type: 'MOVE_SQUAD',
          gx: coord.gx,
          gy: coord.gy,
        });
        if (ok) {
          soundEngine.playUi('click');
          this.emitHudSnapshot(true);
        }
      } else {
        const ok = this.dispatchOrApply({
          type: 'MOVE_SQUAD',
          gx: 0,
          gy: 0,
          worldX: wx,
        });
        if (ok) {
          soundEngine.playUi('click');
          this.emitHudSnapshot(true);
        }
      }
      return;
    }

    // 3. Tactical Weapon Aim & Fire!
    if (sim.selectedWeaponTool) {
      const ok = this.dispatchOrApply({
        type: 'FIRE_WEAPON',
        weaponId: sim.selectedWeaponTool,
        x: wx,
        y: wy,
      });
      if (ok) {
        soundEngine.playShot('weapon');
        this.emitHudSnapshot(true);
      }
      return;
    }

    // 4. Tower Build Mode
    if (sim.selectedTowerTool) {
      if (sim.cameraMode === 'isometric') {
        const coord = IsometricTerrain.screenToIso(
          wx,
          wy,
          ISO_ORIGIN_X,
          ISO_ORIGIN_Y
        );
        const ok = this.dispatchOrApply({
          type: 'BUILD_TOWER',
          towerId: sim.selectedTowerTool,
          gx: coord.gx,
          gy: coord.gy,
        });
        if (ok) {
          soundEngine.playUi('build');
          const pos = IsometricTerrain.isoToScreen(coord.gx, coord.gy, ISO_ORIGIN_X, ISO_ORIGIN_Y);
          this.spawnParticleBurst(pos.x, pos.y, 10, 0xfbbf24, 110);
          this.emitHudSnapshot(true);
        }
      } else {
        const check = sim.canBuildTowerAt(0, 0, wx);
        const ok = this.dispatchOrApply({
          type: 'BUILD_TOWER',
          towerId: sim.selectedTowerTool,
          gx: 0,
          gy: 0,
          worldX: wx,
        });
        if (ok) {
          soundEngine.playUi('build');
          this.spawnParticleBurst(check.x, check.y, 10, 0xfbbf24, 110);
          this.emitHudSnapshot(true);
        }
      }
    }
  }

  syncCameraSceneMode(): void {
    const sim = this.bridge.sim;
    const isSide = sim.cameraMode === 'side';
    this.sideSkyImage?.setVisible(isSide);
    this.sideTerrainSprite?.setVisible(isSide);
    this.isoGraphics.setVisible(!isSide);
    this.pathGraphics.setVisible(!isSide);
    if (isSide) {
      this.isoGraphics.clear();
      this.pathGraphics.clear();
      if (sim.sideTerrain) {
        sim.sideTerrain.markAllChunksDirty();
        this.redrawDirtySideChunks();
      }
    } else if (sim.isoTerrain) {
      sim.isoTerrain.markAllDirty();
    }
    this.lastRenderedLevelId = sim.level.id;
  }

  update(_time: number, rawDeltaMs: number): void {
    const sim = this.bridge.sim;
    if (this.lastRenderedLevelId !== sim.level.id) {
      this.syncCameraSceneMode();
    }

    const rawDt = Math.min(rawDeltaMs / 1000, 0.05);

    // Hitstop pauses simulation step briefly while visual shake/particles continue
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
    } else if (sim.lifecycle === 'playing') {
      sim.step(rawDt);
    }

    // Process simulation events into VFX + SFX
    const events = sim.consumeEvents();
    for (const ev of events) {
      this.handleSimEvent(ev);
    }

    // Update terrain visual chunks if dirty
    if (sim.cameraMode === 'side') {
      this.redrawDirtySideChunks();
    } else {
      this.drawIsometricWorld();
    }

    this.drawActorsAndProjectiles();
    this.updateAndDrawParticles(rawDt);
    this.drawAimAndPlacementOverlay();

    // Camera trauma shake
    if (this.shakeTrauma > 0) {
      this.shakeTrauma = Math.max(0, this.shakeTrauma - rawDt * 2.4);
      const mag = this.shakeTrauma * this.shakeTrauma * 14;
      this.cameras.main.setScroll(
        (Math.random() * 2 - 1) * mag,
        (Math.random() * 2 - 1) * mag
      );
    } else {
      this.cameras.main.setScroll(0, 0);
    }

    this.hudSyncTimer += rawDt;
    if (this.hudSyncTimer >= 0.08 || events.length > 0) {
      this.hudSyncTimer = 0;
      this.emitHudSnapshot(false);
    }
  }

  private emitHudSnapshot(force: boolean): void {
    const snap = this.bridge.sim.getHudSnapshot();
    const u1 = snap.squadUnits[0];
    const sig = `${snap.lifecycle}|${snap.outcome}|${snap.scrap}|${snap.lives}|${snap.waveIndex}|${snap.waveActive}|${snap.enemiesAlive}|${snap.score}|${snap.cratersCount}|${snap.coop.phase}|${snap.coop.activePlayer}|${snap.coop.p1Ap}|${snap.coop.p2Ap}|${snap.selectedTowerInstance?.uid ?? ''}|${snap.moveSquadTool}|${snap.selectedTowerTool}|${snap.selectedWeaponTool}|${Math.round(u1?.x ?? 0)}|${Math.ceil(snap.waveCountdown)}|${Math.ceil(snap.weaponCooldowns.bazooka_shell)}|${Math.ceil(snap.weaponCooldowns.cluster_bomb)}|${Math.ceil(snap.weaponCooldowns.mole_drill)}|${Math.ceil(snap.weaponCooldowns.air_strike)}`;
    if (force || sig !== this.lastSyncedSignature) {
      this.lastSyncedSignature = sig;
      this.bridge.onHudSync(snap);
    }
  }

  private handleSimEvent(ev: GameEvent): void {
    if (ev.type === 'explosion') {
      const intensity = ev.intensity ?? 0.6;
      soundEngine.playExplosion(intensity);
      this.shakeTrauma = Math.min(1, this.shakeTrauma + intensity * 0.55);
      if (intensity >= 0.8) {
        this.hitstopTimer = 0.045;
      }
      if (ev.x !== undefined && ev.y !== undefined) {
        this.spawnParticleBurst(
          ev.x,
          ev.y,
          Math.round(12 + intensity * 16),
          0xf97316,
          160 + intensity * 110
        );
        this.spawnParticleBurst(ev.x, ev.y, 8, 0x57534e, 95);
      }
    } else if (ev.type === 'chain_arc') {
      if (
        ev.x !== undefined &&
        ev.y !== undefined &&
        ev.toX !== undefined &&
        ev.toY !== undefined
      ) {
        this.lightningArcs.push({
          x1: ev.x,
          y1: ev.y,
          x2: ev.toX,
          y2: ev.toY,
          life: 0.16,
          maxLife: 0.16,
        });
        this.spawnParticleBurst(ev.toX, ev.toY, 4, 0xc4b5fd, 75);
      }
    } else if (ev.type === 'squad_moved') {
      if (ev.x !== undefined && ev.y !== undefined) {
        this.spawnParticleBurst(ev.x, ev.y, 6, 0xd6b48a, 65);
      }
    } else if (ev.type === 'terrain_carved') {
      if (ev.x !== undefined && ev.y !== undefined) {
        this.spawnFloatingLabel(ev.x, ev.y - 18, 'CRATER!', '#FDBA74');
      }
    } else if (ev.type === 'tower_fire') {
      if (ev.color === '#0284C7') soundEngine.playShot('frost');
      else if (ev.color === '#7C3AED') soundEngine.playShot('tesla');
      else if (ev.color === '#B45309') soundEngine.playShot('mortar');
      else soundEngine.playShot('gatling');
    } else if (ev.type === 'enemy_killed') {
      if (ev.x !== undefined && ev.y !== undefined && ev.label) {
        this.spawnFloatingLabel(ev.x, ev.y - 14, ev.label, '#FDE047');
      }
    } else if (ev.type === 'citadel_hit') {
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.65);
      if (ev.x !== undefined && ev.y !== undefined) {
        this.spawnFloatingLabel(ev.x, ev.y - 24, 'BREACH!', '#F87171');
      }
    } else if (ev.type === 'victory') {
      soundEngine.playUi('victory');
    } else if (ev.type === 'defeat') {
      soundEngine.playUi('defeat');
    }
  }

  private spawnParticleBurst(
    x: number,
    y: number,
    count: number,
    color: number,
    speed: number
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particles.length;
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd - 45;
      p.maxLife = 0.28 + Math.random() * 0.35;
      p.life = p.maxLife;
      p.radius = 2.5 + Math.random() * 4.5;
      p.color = color;
      p.gravity = 240;
    }
  }

  private spawnFloatingLabel(
    x: number,
    y: number,
    msg: string,
    color: string
  ): void {
    const txt = this.add
      .text(x, y, msg, {
        fontFamily: 'Bricolage Grotesque, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#1C1917',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(8);
    this.floatingTexts.push({ text: txt, vy: -38, life: 0.75 });
  }

  private updateAndDrawParticles(dt: number): void {
    this.fxGraphics.clear();
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const alpha = Math.max(0, p.life / p.maxLife);
      this.fxGraphics.fillStyle(p.color, alpha);
      this.fxGraphics.fillCircle(p.x, p.y, p.radius * (0.5 + alpha * 0.5));
    }

    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      const arc = this.lightningArcs[i];
      arc.life -= dt;
      if (arc.life <= 0) {
        this.lightningArcs.splice(i, 1);
        continue;
      }
      const alpha = Math.max(0, arc.life / arc.maxLife);
      const midX = (arc.x1 + arc.x2) * 0.5 + (Math.random() - 0.5) * 22;
      const midY = (arc.y1 + arc.y2) * 0.5 + (Math.random() - 0.5) * 18;
      this.fxGraphics.lineStyle(4.5, 0x7c3aed, alpha * 0.65);
      this.fxGraphics.lineBetween(arc.x1, arc.y1, midX, midY);
      this.fxGraphics.lineBetween(midX, midY, arc.x2, arc.y2);
      this.fxGraphics.lineStyle(2, 0xf5f3ff, alpha);
      this.fxGraphics.lineBetween(arc.x1, arc.y1, midX, midY);
      this.fxGraphics.lineBetween(midX, midY, arc.x2, arc.y2);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const item = this.floatingTexts[i];
      item.life -= dt;
      item.text.y += item.vy * dt;
      item.text.setAlpha(Math.max(0, item.life / 0.75));
      if (item.life <= 0) {
        item.text.destroy();
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private drawIsometricWorld(): void {
    const sim = this.bridge.sim;
    const terrain = sim.isoTerrain;
    if (!terrain) return;

    const g = this.isoGraphics;
    g.clear();

    const isFrostBiome = sim.level.id === 'frostfang_ridge';

    // Stylized valley sky & layered distant hills
    if (isFrostBiome) {
      g.fillGradientStyle(0x1e3a5f, 0x1e3a5f, 0xbae6fd, 0xe0f2fe, 1);
    } else {
      g.fillGradientStyle(0x7dd3fc, 0x7dd3fc, 0xfef3c7, 0xfde68a, 1);
    }
    g.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Distant rolling ridge silhouettes
    g.fillStyle(isFrostBiome ? 0x334155 : 0x4d7c0f, 0.32);
    g.fillEllipse(240, 260, 560, 210);
    g.fillEllipse(980, 250, 620, 230);
    g.fillStyle(isFrostBiome ? 0x1e293b : 0x365314, 0.25);
    g.fillEllipse(640, 320, 980, 260);

    const halfW = ISO_TILE_W * 0.5;
    const halfH = ISO_TILE_H * 0.5;

    for (let gy = 0; gy < terrain.rows; gy++) {
      for (let gx = 0; gx < terrain.cols; gx++) {
        const kind = terrain.getTile(gx, gy);
        const pos = IsometricTerrain.isoToScreen(
          gx,
          gy,
          ISO_ORIGIN_X,
          ISO_ORIGIN_Y
        );
        const elev =
          kind === 'cliff'
            ? 18
            : kind === 'barricade'
              ? 14
              : kind === 'crater'
                ? -5
                : kind === 'hazard_pit'
                  ? -9
                  : 0;
        const topY = pos.y - elev;
        const wallH = Math.max(8, 16 + elev);

        let topColor = isFrostBiome ? 0x4d9b84 : 0x65a30d;
        let leftColor = isFrostBiome ? 0x334155 : 0x78350f;
        let rightColor = isFrostBiome ? 0x1e293b : 0x451a03;

        if (kind === 'dirt' || kind === 'spawn' || kind === 'citadel') {
          topColor = 0xd6b48a;
          leftColor = 0x92400e;
          rightColor = 0x78350f;
        } else if (kind === 'cliff') {
          topColor = 0x84cc16;
          leftColor = 0x78716c;
          rightColor = 0x57534e;
        } else if (kind === 'barricade') {
          topColor = 0xa8a29e;
          leftColor = 0x78716c;
          rightColor = 0x44403c;
        } else if (kind === 'crater') {
          topColor = 0x713f12;
          leftColor = 0x451a03;
          rightColor = 0x292524;
        } else if (kind === 'hazard_pit') {
          topColor = 0xb45309;
          leftColor = 0x451a03;
          rightColor = 0x1c1917;
        } else if ((gx + gy) % 2 === 0) {
          topColor = 0x74b71a;
        }

        // Left & Right 2.5D extruded soil walls
        g.fillStyle(leftColor, 1);
        g.beginPath();
        g.moveTo(pos.x - halfW, topY);
        g.lineTo(pos.x, topY + halfH);
        g.lineTo(pos.x, topY + halfH + wallH);
        g.lineTo(pos.x - halfW, topY + wallH);
        g.closePath();
        g.fillPath();

        g.fillStyle(rightColor, 1);
        g.beginPath();
        g.moveTo(pos.x + halfW, topY);
        g.lineTo(pos.x, topY + halfH);
        g.lineTo(pos.x, topY + halfH + wallH);
        g.lineTo(pos.x + halfW, topY + wallH);
        g.closePath();
        g.fillPath();

        // Top diamond face
        g.fillStyle(topColor, 1);
        g.lineStyle(1.4, 0x1c1917, 0.45);
        g.beginPath();
        g.moveTo(pos.x, topY - halfH);
        g.lineTo(pos.x + halfW, topY);
        g.lineTo(pos.x, topY + halfH);
        g.lineTo(pos.x - halfW, topY);
        g.closePath();
        g.fillPath();
        g.strokePath();

        // Crater scorched rim detail or barricade stone blocks
        if (kind === 'crater' || kind === 'hazard_pit') {
          g.fillStyle(kind === 'hazard_pit' ? 0xf59e0b : 0x292524, 0.72);
          g.fillEllipse(pos.x, topY, 30, 15);
        } else if (kind === 'barricade') {
          g.fillStyle(0xd6d3d1, 0.9);
          g.lineStyle(2, 0x1c1917, 0.8);
          g.fillRoundedRect(pos.x - 14, topY - 12, 28, 16, 4);
          g.strokeRoundedRect(pos.x - 14, topY - 12, 28, 16, 4);
        } else if (kind === 'spawn') {
          // Enemy tunnel mouth
          g.fillStyle(0x1c1917, 0.9);
          g.fillEllipse(pos.x, topY - 4, 34, 18);
          g.lineStyle(3, 0xdc2626, 0.9);
          g.strokeEllipse(pos.x, topY - 4, 34, 18);
        } else if (kind === 'citadel') {
          this.drawCitadelStructure(g, pos.x, topY);
        }
      }
    }

    // Dynamic A* path breadcrumb preview
    const pg = this.pathGraphics;
    pg.clear();
    const path = terrain.computePath();
    if (path.length > 1) {
      pg.lineStyle(3, 0xfef08a, 0.55);
      pg.beginPath();
      path.forEach((c, idx) => {
        const pt = IsometricTerrain.isoToScreen(c.gx, c.gy, ISO_ORIGIN_X, ISO_ORIGIN_Y);
        if (idx === 0) pg.moveTo(pt.x, pt.y);
        else pg.lineTo(pt.x, pt.y);
      });
      pg.strokePath();
    }
  }

  private drawCitadelStructure(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number
  ): void {
    // Stylized wooden/stone Root-Core Bastion keep
    g.fillStyle(0x78350f, 1);
    g.lineStyle(2.5, 0x1c1917, 1);
    g.fillRoundedRect(cx - 24, cy - 42, 48, 38, 6);
    g.strokeRoundedRect(cx - 24, cy - 42, 48, 38, 6);
    // Roof turret
    g.fillStyle(0xd97706, 1);
    g.fillTriangle(cx - 28, cy - 42, cx, cy - 68, cx + 28, cy - 42);
    g.strokeTriangle(cx - 28, cy - 42, cx, cy - 68, cx + 28, cy - 42);
    // Pennant banner
    g.lineStyle(2, 0x1c1917, 1);
    g.lineBetween(cx, cy - 68, cx, cy - 86);
    g.fillStyle(0x10b981, 1);
    g.fillTriangle(cx, cy - 86, cx + 20, cy - 79, cx, cy - 72);
  }

  private redrawDirtySideChunks(): void {
    const terrain = this.bridge.sim.sideTerrain;
    const tex = this.sideTerrainCanvasTex;
    if (!terrain || !tex || terrain.dirtyChunks.size === 0) return;

    const ctx = tex.getContext();
    const cs = terrain.cellSize;
    const chunkCells = terrain.chunkSize;
    const chunkPx = chunkCells * cs;

    for (const key of terrain.dirtyChunks) {
      const [chxStr, chyStr] = key.split(',');
      const chx = Number(chxStr);
      const chy = Number(chyStr);
      const startCx = chx * chunkCells;
      const startCy = chy * chunkCells;
      const px = startCx * cs;
      const py = startCy * cs;

      ctx.clearRect(px, py, chunkPx, chunkPx);

      for (let dy = 0; dy < chunkCells; dy++) {
        const cy = startCy + dy;
        if (cy >= terrain.rows) break;
        for (let dx = 0; dx < chunkCells; dx++) {
          const cx = startCx + dx;
          if (cx >= terrain.cols) break;

          const mat = terrain.getCell(cx, cy);
          if (mat === SIDE_CELL_AIR) continue;

          const x = cx * cs;
          const y = cy * cs;
          const aboveAir = terrain.getCell(cx, cy - 1) === SIDE_CELL_AIR;

          if (mat === SIDE_CELL_TOPSOIL) {
            ctx.fillStyle = '#65A30D';
            ctx.fillRect(x, y, cs, cs);
            if (aboveAir) {
              ctx.fillStyle = '#BEF264';
              ctx.fillRect(x, y + 1, cs, 2);
              ctx.fillStyle = '#1C1917';
              ctx.fillRect(x, y, cs, 1.5);
            }
          } else if (mat === SIDE_CELL_HARDROCK) {
            const band = Math.floor(cy / 3) % 3;
            ctx.fillStyle =
              band === 0 ? '#4A433D' : band === 1 ? '#3F3833' : '#352F2B';
            ctx.fillRect(x, y, cs, cs);
            if ((cx * 17 + cy * 31) % 23 === 0) {
              ctx.fillStyle = '#5C534B';
              ctx.fillRect(x + 1, y + 2, cs - 2, 2);
            }
            if (aboveAir) {
              ctx.fillStyle = '#1C1917';
              ctx.fillRect(x, y, cs, 2);
            }
          } else {
            if (this.soilPattern) {
              ctx.fillStyle = this.soilPattern;
              ctx.fillRect(x, y, cs, cs);
            } else {
              ctx.fillStyle = '#8F4C24';
              ctx.fillRect(x, y, cs, cs);
            }
            if (aboveAir) {
              ctx.fillStyle = '#29211B';
              ctx.fillRect(x, y, cs, 2.5);
            }
          }
        }
      }
    }

    tex.refresh();
    terrain.clearDirtyChunks();
  }

  private drawActorsAndProjectiles(): void {
    const sim = this.bridge.sim;
    const g = this.actorGraphics;
    g.clear();

    // Side-view Citadel
    if (sim.cameraMode === 'side' && sim.sideTerrain) {
      const citX = sim.level.sideCitadelX ?? 1152;
      const citY = sim.sideTerrain.getSurfaceY(citX, 240);
      this.drawCitadelStructure(g, citX, citY);
    }

    // Draw Worm Squad Units in BOTH Isometric & Side views
    for (const unit of sim.squadUnits) {
      const unitY =
        sim.cameraMode === 'side' && sim.sideTerrain
          ? sim.sideTerrain.getSurfaceY(unit.x, 200)
          : unit.y;
      const isActive =
        sim.gameMode === 'wave_defense'
          ? unit.ownerPlayer === 1
          : unit.ownerPlayer === sim.coop.activePlayer;

      if (isActive) {
        g.lineStyle(2.5, 0xfef08a, 0.88);
        g.strokeEllipse(unit.x, unitY + 4, 34, 15);
      }
      this.drawWormCommander(
        g,
        unit.x,
        unitY - 4,
        Phaser.Display.Color.HexStringToColor(unit.color).color,
        Phaser.Display.Color.HexStringToColor(unit.helmetColor).color
      );
    }

    // Draw Towers sorted by Y for 2.5D depth
    const sortedTowers = [...sim.towers].sort((a, b) => a.y - b.y);
    for (const twr of sortedTowers) {
      const def = TOWERS_CATALOG[twr.defId];
      const isSelected = sim.selectedTowerUid === twr.uid;
      const recoilOffset = twr.recoil * 5;

      // Ground shadow
      g.fillStyle(0x000000, 0.28);
      g.fillEllipse(twr.x, twr.y + 4, 40, 18);

      if (isSelected) {
        g.lineStyle(2, 0xfef08a, 0.7);
        g.strokeCircle(twr.x, twr.y, def.range);
      }

      // Base pedestal
      g.fillStyle(0x44403c, 1);
      g.lineStyle(2.2, 0x1c1917, 1);
      g.fillRoundedRect(twr.x - 16, twr.y - 12, 32, 16, 5);
      g.strokeRoundedRect(twr.x - 16, twr.y - 12, 32, 16, 5);

      // Turret body
      const mainColor = Phaser.Display.Color.HexStringToColor(def.color).color;
      const accentColor = Phaser.Display.Color.HexStringToColor(def.accentColor).color;

      if (twr.defId === 'tesla_arc') {
        // Tesla Coil spire + copper rings + glowing violet orb
        g.fillStyle(mainColor, 1);
        g.fillRoundedRect(twr.x - 9, twr.y - 26, 18, 18, 4);
        g.strokeRoundedRect(twr.x - 9, twr.y - 26, 18, 18, 4);
        g.lineStyle(2.5, 0xfbbf24, 1);
        g.lineBetween(twr.x - 11, twr.y - 19, twr.x + 11, twr.y - 19);
        g.lineBetween(twr.x - 9, twr.y - 24, twr.x + 9, twr.y - 24);
        g.fillStyle(accentColor, 1);
        g.lineStyle(2, 0x1c1917, 1);
        g.fillCircle(twr.x, twr.y - 31, 7 + twr.recoil * 2);
        g.strokeCircle(twr.x, twr.y - 31, 7 + twr.recoil * 2);
      } else {
        g.fillStyle(mainColor, 1);
        g.fillCircle(twr.x, twr.y - 16, 13);
        g.strokeCircle(twr.x, twr.y - 16, 13);

        // Barrel
        const bx =
          twr.x + Math.cos(twr.angle) * (18 - recoilOffset);
        const by =
          twr.y - 16 + Math.sin(twr.angle) * (18 - recoilOffset);
        g.lineStyle(twr.defId === 'mortar_lobber' ? 8 : 5, 0x1c1917, 1);
        g.lineBetween(twr.x, twr.y - 16, bx, by);
        g.lineStyle(twr.defId === 'mortar_lobber' ? 5 : 3, accentColor, 1);
        g.lineBetween(twr.x, twr.y - 16, bx, by);
      }

      // Level 2 crest pip
      if (twr.level >= 2) {
        g.fillStyle(0xfef08a, 1);
        g.fillCircle(twr.x, twr.y - 33, 4.5);
        g.lineStyle(1.5, 0x1c1917, 1);
        g.strokeCircle(twr.x, twr.y - 33, 4.5);
      }
    }

    // Draw Enemies sorted by Y
    const sortedEnemies = [...sim.enemies].sort((a, b) => a.y - b.y);
    for (const e of sortedEnemies) {
      const def = ENEMIES_CATALOG[e.defId];
      const bob = Math.sin(e.walkDistance * 0.16) * 2.5;
      const scaleX = e.dead ? 1 + (0.35 - e.deathTimer) * 1.4 : 1 + bob * 0.03;
      const scaleY = e.dead ? Math.max(0.2, e.deathTimer / 0.35) : 1 - bob * 0.03;
      const alpha = e.dead ? Math.max(0, e.deathTimer / 0.35) : 1;

      // Shadow
      g.fillStyle(0x000000, e.flying ? 0.2 : 0.3);
      g.fillEllipse(
        e.x,
        e.y + (e.flying ? 32 : def.radius * 0.75),
        def.radius * 1.6,
        8
      );

      const baseColor =
        e.hitFlashTimer > 0
          ? 0xffffff
          : e.slowTimer > 0
            ? 0x38bdf8
            : Phaser.Display.Color.HexStringToColor(def.color).color;
      const trimColor = Phaser.Display.Color.HexStringToColor(def.trimColor).color;

      const rx = def.radius * scaleX;
      const ry = def.radius * 0.88 * scaleY;

      if (e.defId === 'brood_queen') {
        // Boss Brood Queen: massive royal purple armored thorax + golden crown spikes
        g.fillStyle(baseColor, alpha);
        g.lineStyle(2.6, 0x1c1917, alpha);
        g.fillEllipse(e.x - 14, e.y + 2 + bob * 0.3, rx * 1.0, ry * 0.95);
        g.strokeEllipse(e.x - 14, e.y + 2 + bob * 0.3, rx * 1.0, ry * 0.95);
        g.fillEllipse(e.x, e.y - 2, rx * 1.25, ry * 1.15);
        g.strokeEllipse(e.x, e.y - 2, rx * 1.25, ry * 1.15);
        // Golden boss crown
        g.fillStyle(trimColor, alpha);
        g.fillTriangle(e.x - 12, e.y - ry, e.x - 6, e.y - ry - 12, e.x, e.y - ry);
        g.fillTriangle(e.x, e.y - ry, e.x + 6, e.y - ry - 14, e.x + 12, e.y - ry);
        g.fillStyle(0xfef08a, alpha);
        g.fillCircle(e.x + 6, e.y - 5, 3.5);
      } else if (e.defId === 'ironback_grub') {
        // Segmented armored body
        g.fillStyle(baseColor, alpha);
        g.lineStyle(2.2, 0x1c1917, alpha);
        g.fillEllipse(e.x - 10, e.y + bob * 0.4, rx * 0.9, ry * 0.9);
        g.strokeEllipse(e.x - 10, e.y + bob * 0.4, rx * 0.9, ry * 0.9);
        g.fillEllipse(e.x, e.y, rx * 1.15, ry * 1.05);
        g.strokeEllipse(e.x, e.y, rx * 1.15, ry * 1.05);
        // Brass armor crest
        g.fillStyle(trimColor, alpha);
        g.fillRect(e.x - 6, e.y - 6, 12, 5);
      } else if (e.defId === 'buzzer_wasp') {
        // Wing flutter
        const flap = Math.sin(this.time.now * 0.035) * 6;
        g.fillStyle(0xe0f2fe, 0.75 * alpha);
        g.fillEllipse(e.x - 6, e.y - 10 + flap * 0.3, 14, 7);
        g.fillEllipse(e.x + 6, e.y - 10 - flap * 0.3, 14, 7);
        g.fillStyle(baseColor, alpha);
        g.lineStyle(2, trimColor, alpha);
        g.fillEllipse(e.x, e.y + bob, rx, ry * 0.85);
        g.strokeEllipse(e.x, e.y + bob, rx, ry * 0.85);
      } else {
        // Skitter Mite
        g.fillStyle(baseColor, alpha);
        g.lineStyle(2, trimColor, alpha);
        g.fillEllipse(e.x, e.y + bob, rx, ry);
        g.strokeEllipse(e.x, e.y + bob, rx, ry);
        g.fillStyle(0x1c1917, alpha);
        g.fillCircle(e.x + 4, e.y - 2 + bob, 2.5);
      }

      // Damaged HP bar (or always shown for Boss)
      if (!e.dead && (e.hp < e.maxHp || e.defId === 'brood_queen')) {
        const bw = def.radius * (e.defId === 'brood_queen' ? 2.6 : 2.1);
        const pct = Math.max(0, e.hp / e.maxHp);
        g.fillStyle(0x1c1917, 0.85);
        g.fillRect(e.x - bw * 0.5, e.y - def.radius - 13, bw, 5);
        g.fillStyle(
          e.defId === 'brood_queen' ? 0xc084fc : pct > 0.45 ? 0x22c55e : 0xef4444,
          1
        );
        g.fillRect(e.x - bw * 0.5 + 1, e.y - def.radius - 12, (bw - 2) * pct, 3);
      }
    }

    // Projectiles
    for (const p of sim.projectiles) {
      const py = p.y - p.z;
      const col = Phaser.Display.Color.HexStringToColor(p.color).color;
      if (p.z > 0) {
        g.fillStyle(0x000000, 0.25);
        g.fillEllipse(p.x, p.y, 10, 5);
      }
      g.fillStyle(col, 1);
      g.lineStyle(2, 0x1c1917, 1);
      const rad = p.source === 'weapon' ? 7 : 4.5;
      g.fillCircle(p.x, py, rad);
      g.strokeCircle(p.x, py, rad);
    }
  }

  private drawWormCommander(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    bodyColor = 0xe07a5f,
    helmetColor = 0xb45309
  ): void {
    // Segmented earthworm silhouette + tactical helmet
    g.fillStyle(bodyColor, 1);
    g.lineStyle(2, 0x1c1917, 1);
    g.fillCircle(x + 10, y + 4, 6.5);
    g.strokeCircle(x + 10, y + 4, 6.5);
    g.fillCircle(x + 5, y - 1, 7.5);
    g.strokeCircle(x + 5, y - 1, 7.5);
    g.fillCircle(x, y - 8, 8.5);
    g.strokeCircle(x, y - 8, 8.5);
    // Helmet dome
    g.fillStyle(helmetColor, 1);
    g.fillEllipse(x, y - 14, 19, 10);
    g.strokeEllipse(x, y - 14, 19, 10);
    // Goggles
    g.fillStyle(0x38bdf8, 1);
    g.fillCircle(x - 3.5, y - 9, 2.8);
    g.strokeCircle(x - 3.5, y - 9, 2.8);
  }

  private drawAimAndPlacementOverlay(): void {
    const sim = this.bridge.sim;
    const g = this.aimGraphics;
    g.clear();
    if (!this.pointerInside || sim.lifecycle !== 'playing') return;

    if (sim.moveSquadTool) {
      if (sim.cameraMode === 'isometric') {
        const coord = IsometricTerrain.screenToIso(
          this.pointerWorld.x,
          this.pointerWorld.y,
          ISO_ORIGIN_X,
          ISO_ORIGIN_Y
        );
        if (sim.isoTerrain?.inBounds(coord.gx, coord.gy)) {
          const tile = sim.isoTerrain.getTile(coord.gx, coord.gy);
          const valid = tile !== 'cliff' && tile !== 'barricade' && tile !== 'spawn' && tile !== 'citadel';
          const pos = IsometricTerrain.isoToScreen(
            coord.gx,
            coord.gy,
            ISO_ORIGIN_X,
            ISO_ORIGIN_Y
          );
          g.lineStyle(2.5, valid ? 0x38bdf8 : 0xef4444, 0.92);
          g.strokeEllipse(pos.x, pos.y, ISO_TILE_W * 0.72, ISO_TILE_H * 0.72);
        }
      } else {
        const clampedX = Math.max(180, Math.min(1120, this.pointerWorld.x));
        const surfY = sim.sideTerrain ? sim.sideTerrain.getSurfaceY(clampedX, 200) : 360;
        g.lineStyle(2.5, 0x38bdf8, 0.92);
        g.strokeCircle(clampedX, surfY - 8, 16);
      }
      return;
    }

    if (sim.selectedWeaponTool) {
      const wDef = WEAPONS_CATALOG[sim.selectedWeaponTool];
      if (sim.selectedWeaponTool === 'air_strike') {
        // Show 5-rocket carpet drop reticle
        for (let i = 0; i < 5; i++) {
          const offset = (i - 2) * 52;
          const dx = Math.max(40, Math.min(WORLD_WIDTH - 40, this.pointerWorld.x + offset));
          const dy = this.pointerWorld.y + (i % 2 === 0 ? -12 : 12);
          g.lineStyle(2, 0x60a5fa, 0.85);
          g.strokeCircle(dx, dy, 28);
        }
        return;
      }

      // Show live trajectory arc & blast radius ring!
      if (sim.cameraMode === 'side') {
        const origin = sim.getSideArtilleryOrigin();
        const dx = this.pointerWorld.x - origin.x;
        const dy = this.pointerWorld.y - origin.y;
        const dist = Math.max(80, Math.hypot(dx, dy));
        const speed = Math.max(260, Math.min(760, dist * 0.85));
        const flightTime = Math.max(0.45, Math.min(1.8, dist / speed));
        const vx0 =
          (dx - 0.5 * sim.windSpeed * wDef.windFactor * flightTime * flightTime) /
          flightTime;
        const vy0 = (dy - 0.5 * GRAVITY_PX * flightTime * flightTime) / flightTime;

        g.fillStyle(0xfef08a, 0.85);
        for (let i = 1; i <= 12; i++) {
          const t = (i / 12) * flightTime;
          const ax = origin.x + vx0 * t + 0.5 * sim.windSpeed * wDef.windFactor * t * t;
          const ay = origin.y + vy0 * t + 0.5 * GRAVITY_PX * t * t;
          g.fillCircle(ax, ay, i === 12 ? 5 : 3);
        }
      }

      g.lineStyle(2.5, 0xf97316, 0.85);
      g.strokeCircle(this.pointerWorld.x, this.pointerWorld.y, wDef.splashRadius);
      g.lineStyle(1.5, 0xfef08a, 0.8);
      g.strokeCircle(this.pointerWorld.x, this.pointerWorld.y, wDef.craterRadius);
      return;
    }

    if (sim.selectedTowerTool) {
      const tDef = TOWERS_CATALOG[sim.selectedTowerTool];
      if (sim.cameraMode === 'isometric') {
        const coord = IsometricTerrain.screenToIso(
          this.pointerWorld.x,
          this.pointerWorld.y,
          ISO_ORIGIN_X,
          ISO_ORIGIN_Y
        );
        if (sim.isoTerrain?.inBounds(coord.gx, coord.gy)) {
          const check = sim.canBuildTowerAt(coord.gx, coord.gy);
          const pos = IsometricTerrain.isoToScreen(
            coord.gx,
            coord.gy,
            ISO_ORIGIN_X,
            ISO_ORIGIN_Y
          );
          g.lineStyle(2.5, check.ok ? 0x22c55e : 0xef4444, 0.9);
          g.strokeEllipse(pos.x, pos.y, ISO_TILE_W * 0.8, ISO_TILE_H * 0.8);
          if (check.ok) {
            g.lineStyle(1.5, 0x22c55e, 0.35);
            g.strokeCircle(pos.x, pos.y, tDef.range);
          }
        }
      } else {
        const check = sim.canBuildTowerAt(0, 0, this.pointerWorld.x);
        g.lineStyle(2.5, check.ok ? 0x22c55e : 0xef4444, 0.9);
        g.strokeCircle(check.x, check.y - 12, 16);
        if (check.ok) {
          g.lineStyle(1.5, 0x22c55e, 0.35);
          g.strokeCircle(check.x, check.y - 12, tDef.range);
        }
      }
    }
  }
}
