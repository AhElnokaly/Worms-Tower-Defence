import { IsoTileKind } from '../types';

export interface GridCoord {
  gx: number;
  gy: number;
}

export interface SerializedIsoTerrain {
  cols: number;
  rows: number;
  tiles: IsoTileKind[][];
  craterDepth: number[][];
  totalCraters: number;
}

export const ISO_TILE_W = 68;
export const ISO_TILE_H = 36;

export class IsometricTerrain {
  readonly cols: number;
  readonly rows: number;
  tiles: IsoTileKind[][];
  craterDepth: number[][];
  dirtyTiles = new Set<string>();
  totalCraters = 0;
  readonly spawn: GridCoord;
  readonly citadel: GridCoord;

  constructor(
    initialGrid: IsoTileKind[][],
    spawn: GridCoord,
    citadel: GridCoord
  ) {
    this.rows = initialGrid.length;
    this.cols = initialGrid[0]?.length ?? 16;
    this.tiles = initialGrid.map((row) => [...row]);
    this.craterDepth = Array.from({ length: this.rows }, () =>
      Array(this.cols).fill(0)
    );
    this.spawn = { ...spawn };
    this.citadel = { ...citadel };
    this.markAllDirty();
  }

  markAllDirty(): void {
    for (let gy = 0; gy < this.rows; gy++) {
      for (let gx = 0; gx < this.cols; gx++) {
        this.dirtyTiles.add(`${gx},${gy}`);
      }
    }
  }

  clearDirty(): void {
    this.dirtyTiles.clear();
  }

  inBounds(gx: number, gy: number): boolean {
    return gx >= 0 && gx < this.cols && gy >= 0 && gy < this.rows;
  }

  getTile(gx: number, gy: number): IsoTileKind {
    if (!this.inBounds(gx, gy)) return 'cliff';
    return this.tiles[gy][gx];
  }

  canBuildTower(gx: number, gy: number): boolean {
    if (!this.inBounds(gx, gy)) return false;
    const t = this.tiles[gy][gx];
    return t === 'grass' || t === 'cliff';
  }

  isWalkable(gx: number, gy: number): boolean {
    if (!this.inBounds(gx, gy)) return false;
    const t = this.tiles[gy][gx];
    return (
      t === 'dirt' ||
      t === 'crater' ||
      t === 'hazard_pit' ||
      t === 'spawn' ||
      t === 'citadel'
    );
  }

  getTileMoveCost(gx: number, gy: number): number {
    const t = this.getTile(gx, gy);
    if (t === 'dirt' || t === 'spawn' || t === 'citadel') return 1.0;
    if (t === 'crater') return 1.65; // Muddy crater slows enemies
    if (t === 'hazard_pit') return 2.4; // Deep pit hazards slow & hurt
    return 999;
  }

  /**
   * Deforms isometric terrain around (centerGx, centerGy).
   * Returns true if any tile changed state or deepened.
   */
  applyCrater(
    centerGx: number,
    centerGy: number,
    radiusTiles: number,
    power: number
  ): boolean {
    let changed = false;
    const rCeil = Math.ceil(radiusTiles);
    for (let dy = -rCeil; dy <= rCeil; dy++) {
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        const gx = centerGx + dx;
        const gy = centerGy + dy;
        if (!this.inBounds(gx, gy)) continue;
        const dist = Math.hypot(dx, dy);
        if (dist > radiusTiles) continue;
        const t = this.tiles[gy][gx];
        if (t === 'spawn' || t === 'citadel' || t === 'cliff') continue;

        const prevDepth = this.craterDepth[gy][gx];
        const added = dist <= 0.6 ? power : power * 0.55;
        this.craterDepth[gy][gx] = Math.min(3, prevDepth + added);

        if (t === 'barricade' && this.craterDepth[gy][gx] >= 0.75) {
          this.tiles[gy][gx] = 'crater';
          changed = true;
        } else if ((t === 'dirt' || t === 'grass') && dist <= radiusTiles * 0.75) {
          if (this.craterDepth[gy][gx] >= 1.75) {
            this.tiles[gy][gx] = 'hazard_pit';
          } else {
            this.tiles[gy][gx] = 'crater';
          }
          changed = true;
        } else if (t === 'crater' && this.craterDepth[gy][gx] >= 1.85) {
          this.tiles[gy][gx] = 'hazard_pit';
          changed = true;
        }

        if (this.craterDepth[gy][gx] !== prevDepth) {
          this.dirtyTiles.add(`${gx},${gy}`);
          changed = true;
        }
      }
    }
    if (changed) {
      this.totalCraters += 1;
    }
    return changed;
  }

  /**
   * Localized A* pathfinding from start tile to citadel.
   * Respects dynamic craters, hazard pits, and destroyed barricades.
   */
  computePath(start: GridCoord = this.spawn): GridCoord[] {
    const goal = this.citadel;
    const key = (gx: number, gy: number) => `${gx},${gy}`;
    const open: Array<{ gx: number; gy: number; f: number; g: number }> = [
      {
        gx: start.gx,
        gy: start.gy,
        g: 0,
        f: Math.abs(goal.gx - start.gx) + Math.abs(goal.gy - start.gy),
      },
    ];
    const cameFrom = new Map<string, GridCoord>();
    const gScore = new Map<string, number>([[key(start.gx, start.gy), 0]]);
    const closed = new Set<string>();

    const dirs: GridCoord[] = [
      { gx: 1, gy: 0 },
      { gx: -1, gy: 0 },
      { gx: 0, gy: 1 },
      { gx: 0, gy: -1 },
    ];

    while (open.length > 0) {
      open.sort((a, b) => a.f - b.f);
      const current = open.shift()!;
      const cKey = key(current.gx, current.gy);

      if (current.gx === goal.gx && current.gy === goal.gy) {
        const path: GridCoord[] = [{ gx: goal.gx, gy: goal.gy }];
        let traceKey = cKey;
        while (cameFrom.has(traceKey)) {
          const prev = cameFrom.get(traceKey)!;
          path.unshift(prev);
          traceKey = key(prev.gx, prev.gy);
        }
        return path;
      }

      closed.add(cKey);

      for (const d of dirs) {
        const nx = current.gx + d.gx;
        const ny = current.gy + d.gy;
        const nKey = key(nx, ny);
        if (closed.has(nKey) || !this.isWalkable(nx, ny)) continue;

        const tentativeG = current.g + this.getTileMoveCost(nx, ny);
        const existingG = gScore.get(nKey);
        if (existingG === undefined || tentativeG < existingG) {
          cameFrom.set(nKey, { gx: current.gx, gy: current.gy });
          gScore.set(nKey, tentativeG);
          const h = Math.abs(goal.gx - nx) + Math.abs(goal.gy - ny);
          const existingIdx = open.findIndex((o) => o.gx === nx && o.gy === ny);
          if (existingIdx >= 0) {
            open[existingIdx].g = tentativeG;
            open[existingIdx].f = tentativeG + h;
          } else {
            open.push({ gx: nx, gy: ny, g: tentativeG, f: tentativeG + h });
          }
        }
      }
    }

    return [];
  }

  static isoToScreen(
    gx: number,
    gy: number,
    originX: number,
    originY: number
  ): { x: number; y: number } {
    return {
      x: originX + (gx - gy) * (ISO_TILE_W * 0.5),
      y: originY + (gx + gy) * (ISO_TILE_H * 0.5),
    };
  }

  static screenToIso(
    px: number,
    py: number,
    originX: number,
    originY: number
  ): GridCoord {
    const dx = px - originX;
    const dy = py - originY;
    const halfW = ISO_TILE_W * 0.5;
    const halfH = ISO_TILE_H * 0.5;
    const gx = Math.round((dx / halfW + dy / halfH) * 0.5);
    const gy = Math.round((dy / halfH - dx / halfW) * 0.5);
    return { gx, gy };
  }

  serialize(): SerializedIsoTerrain {
    return {
      cols: this.cols,
      rows: this.rows,
      tiles: this.tiles.map((r) => [...r]),
      craterDepth: this.craterDepth.map((r) => [...r]),
      totalCraters: this.totalCraters,
    };
  }

  deserialize(data: SerializedIsoTerrain): void {
    if (data.cols !== this.cols || data.rows !== this.rows) return;
    this.tiles = data.tiles.map((r) => [...r]);
    this.craterDepth = data.craterDepth.map((r) => [...r]);
    this.totalCraters = data.totalCraters;
    this.markAllDirty();
  }
}
