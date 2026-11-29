export const SIDE_CELL_AIR = 0;
export const SIDE_CELL_TOPSOIL = 1;
export const SIDE_CELL_SUBSOIL = 2;
export const SIDE_CELL_HARDROCK = 3;
export const SIDE_CELL_HAZARD = 4;

export type SideCellMaterial = 0 | 1 | 2 | 3 | 4;

export interface SerializedSideTerrain {
  cols: number;
  rows: number;
  cellSize: number;
  rle: number[]; // [value, count, value, count, ...]
  totalCraters: number;
}

export class SideTerrain {
  readonly cols: number;
  readonly rows: number;
  readonly cellSize: number;
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly chunkSize = 16;
  readonly chunkCols: number;
  readonly chunkRows: number;
  cells: Uint8Array;
  dirtyChunks = new Set<string>();
  totalCraters = 0;

  constructor(cols = 160, rows = 90, cellSize = 8) {
    this.cols = cols;
    this.rows = rows;
    this.cellSize = cellSize;
    this.worldWidth = cols * cellSize;
    this.worldHeight = rows * cellSize;
    this.chunkCols = Math.ceil(cols / this.chunkSize);
    this.chunkRows = Math.ceil(rows / this.chunkSize);
    this.cells = new Uint8Array(cols * rows);
    this.generateCanyonProfile();
  }

  generateCanyonProfile(): void {
    this.cells.fill(SIDE_CELL_AIR);
    for (let cx = 0; cx < this.cols; cx++) {
      // Sculpted canyon heightfield: left spawn ridge, twin hills, central gorge, citadel plateau
      const nx = cx / this.cols;
      let surfaceRow = 54;
      if (nx < 0.16) {
        surfaceRow = 48; // Spawn terrace
      } else if (nx < 0.38) {
        const t = (nx - 0.16) / 0.22;
        surfaceRow = Math.round(48 + Math.sin(t * Math.PI) * 10);
      } else if (nx < 0.62) {
        const t = (nx - 0.38) / 0.24;
        surfaceRow = Math.round(50 - Math.sin(t * Math.PI) * 11); // Central ridge
      } else if (nx < 0.84) {
        const t = (nx - 0.62) / 0.22;
        surfaceRow = Math.round(52 + Math.sin(t * Math.PI) * 9);
      } else {
        surfaceRow = 48; // Citadel bastion pad
      }

      for (let cy = surfaceRow; cy < this.rows; cy++) {
        const depth = cy - surfaceRow;
        let mat: SideCellMaterial = SIDE_CELL_SUBSOIL;
        if (cy >= this.rows - 3) {
          mat = SIDE_CELL_HARDROCK; // Indestructible bedrock floor
        } else if (depth < 2) {
          mat = SIDE_CELL_TOPSOIL;
        } else if (depth > 16 || (cx >= 134 && depth > 6)) {
          mat = SIDE_CELL_HARDROCK;
        }
        this.cells[cy * this.cols + cx] = mat;
      }
    }

    // Add a destructible earthen arch/ledge over the central dip for tactical drilling
    for (let cx = 62; cx <= 90; cx++) {
      for (let cy = 34; cy <= 36; cy++) {
        this.cells[cy * this.cols + cx] = SIDE_CELL_SUBSOIL;
      }
      this.cells[33 * this.cols + cx] = SIDE_CELL_TOPSOIL;
    }

    this.markAllChunksDirty();
  }

  markAllChunksDirty(): void {
    for (let chy = 0; chy < this.chunkRows; chy++) {
      for (let chx = 0; chx < this.chunkCols; chx++) {
        this.dirtyChunks.add(`${chx},${chy}`);
      }
    }
  }

  clearDirtyChunks(): void {
    this.dirtyChunks.clear();
  }

  getCell(cx: number, cy: number): SideCellMaterial {
    if (cx < 0 || cx >= this.cols || cy < 0 || cy >= this.rows) {
      return cy >= this.rows ? SIDE_CELL_HARDROCK : SIDE_CELL_AIR;
    }
    return this.cells[cy * this.cols + cx] as SideCellMaterial;
  }

  isSolidAt(worldX: number, worldY: number): boolean {
    const cx = Math.floor(worldX / this.cellSize);
    const cy = Math.floor(worldY / this.cellSize);
    if (cx < 0 || cx >= this.cols || cy < 0) return false;
    if (cy >= this.rows) return true;
    const mat = this.cells[cy * this.cols + cx];
    return mat !== SIDE_CELL_AIR && mat !== SIDE_CELL_HAZARD;
  }

  /**
   * Returns the top solid world Y coordinate at worldX (starting search from nearY if provided).
   */
  getSurfaceY(worldX: number, nearY = 0): number {
    const cx = Math.max(0, Math.min(this.cols - 1, Math.floor(worldX / this.cellSize)));
    const startRow = Math.max(0, Math.floor((nearY - 40) / this.cellSize));
    for (let cy = startRow; cy < this.rows; cy++) {
      const mat = this.cells[cy * this.cols + cx];
      if (mat !== SIDE_CELL_AIR && mat !== SIDE_CELL_HAZARD) {
        return cy * this.cellSize;
      }
    }
    return this.worldHeight - this.cellSize * 3;
  }

  /**
   * Carves a crater at (worldX, worldY) and marks only impacted chunks dirty.
   */
  carveCrater(
    worldX: number,
    worldY: number,
    radiusPx: number,
    power = 1.0
  ): number {
    const centerCx = Math.floor(worldX / this.cellSize);
    const centerCy = Math.floor(worldY / this.cellSize);
    const radiusCells = Math.ceil(radiusPx / this.cellSize);
    let removed = 0;

    for (let dy = -radiusCells; dy <= radiusCells; dy++) {
      for (let dx = -radiusCells; dx <= radiusCells; dx++) {
        const cx = centerCx + dx;
        const cy = centerCy + dy;
        if (cx < 0 || cx >= this.cols || cy < 0 || cy >= this.rows - 3) continue;
        // Protect citadel bedrock pad
        if (cx >= 136 && cy >= 48) continue;

        const distPx = Math.hypot(dx * this.cellSize, dy * this.cellSize);
        // Deterministic jagged crater edge
        const edgeNoise =
          (((cx * 73856093) ^ (cy * 19349663)) & 7) * 0.9 - 3.0;
        if (distPx > radiusPx + edgeNoise) continue;

        const idx = cy * this.cols + cx;
        const mat = this.cells[idx];
        if (mat === SIDE_CELL_AIR) continue;
        if (mat === SIDE_CELL_HARDROCK && power < 1.1) continue;

        this.cells[idx] = SIDE_CELL_AIR;
        removed += 1;
        const chx = Math.floor(cx / this.chunkSize);
        const chy = Math.floor(cy / this.chunkSize);
        this.dirtyChunks.add(`${chx},${chy}`);
      }
    }

    if (removed > 0) {
      this.totalCraters += 1;
    }
    return removed;
  }

  serialize(): SerializedSideTerrain {
    const rle: number[] = [];
    let current = this.cells[0];
    let count = 1;
    for (let i = 1; i < this.cells.length; i++) {
      if (this.cells[i] === current) {
        count++;
      } else {
        rle.push(current, count);
        current = this.cells[i];
        count = 1;
      }
    }
    rle.push(current, count);
    return {
      cols: this.cols,
      rows: this.rows,
      cellSize: this.cellSize,
      rle,
      totalCraters: this.totalCraters,
    };
  }

  deserialize(data: SerializedSideTerrain): void {
    if (data.cols !== this.cols || data.rows !== this.rows) return;
    let offset = 0;
    for (let i = 0; i < data.rle.length; i += 2) {
      const val = data.rle[i];
      const count = data.rle[i + 1];
      for (let j = 0; j < count && offset < this.cells.length; j++) {
        this.cells[offset++] = val;
      }
    }
    this.totalCraters = data.totalCraters;
    this.markAllChunksDirty();
  }
}
