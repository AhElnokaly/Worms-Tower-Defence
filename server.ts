import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_LEVELS = new Set(['sunken_terraces', 'canyon_cross_section', 'frostfang_ridge']);
const VALID_MODES = new Set(['wave_defense', 'turn_tactical', 'coop_hybrid']);
const VALID_COOP_RULES = new Set(['team_turn', 'individual_turns']);
const VALID_CMD_TYPES = new Set([
  'BUILD_TOWER',
  'UPGRADE_TOWER',
  'SELL_TOWER',
  'FIRE_WEAPON',
  'MOVE_SQUAD',
  'START_WAVE',
  'END_TURN',
]);

interface StoredCommand {
  seq: number;
  command: Record<string, unknown>;
}

interface RoomPeer {
  player: 1 | 2;
  token: string;
  sse?: Response;
}

interface GameRoom {
  code: string;
  levelId: string;
  gameMode: string;
  coopTurnRule: string;
  createdAt: number;
  lastActiveAt: number;
  nextSeq: number;
  peers: Map<1 | 2, RoomPeer>;
  seenCmdIds: Set<string>;
  history: StoredCommand[];
}

const rooms = new Map<string, GameRoom>();
const ROOM_CODE_RE = /^[A-Z0-9]{4,6}$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
}

function sendSse(res: Response | undefined, event: string, payload: unknown): void {
  if (!res || res.writableEnded) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
}

function authenticatePeer(room: GameRoom, token: unknown): RoomPeer | null {
  if (typeof token !== 'string' || token.length < 16) return null;
  for (const peer of room.peers.values()) {
    if (peer.token === token) return peer;
  }
  return null;
}

// Expire idle rooms after 30 minutes
setInterval(() => {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.lastActiveAt < cutoff) {
      for (const peer of room.peers.values()) {
        if (peer.sse && !peer.sse.writableEnded) {
          peer.sse.end();
        }
      }
      rooms.delete(code);
    }
  }
}, 5 * 60 * 1000).unref();

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.post('/api/rooms', (req: Request, res: Response) => {
    if (rooms.size >= 500) {
      res.status(503).json({ error: 'Room capacity reached. Try again shortly.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const levelId =
      typeof body.levelId === 'string' && VALID_LEVELS.has(body.levelId)
        ? body.levelId
        : 'sunken_terraces';
    const gameMode =
      typeof body.gameMode === 'string' && VALID_MODES.has(body.gameMode)
        ? body.gameMode
        : 'coop_hybrid';
    const coopTurnRule =
      typeof body.coopTurnRule === 'string' && VALID_COOP_RULES.has(body.coopTurnRule)
        ? body.coopTurnRule
        : 'team_turn';

    const code = generateRoomCode();
    const token = crypto.randomBytes(16).toString('hex');
    const now = Date.now();

    const room: GameRoom = {
      code,
      levelId,
      gameMode,
      coopTurnRule,
      createdAt: now,
      lastActiveAt: now,
      nextSeq: 1,
      peers: new Map([[1, { player: 1, token }]]),
      seenCmdIds: new Set(),
      history: [],
    };
    rooms.set(code, room);

    res.status(201).json({
      code,
      player: 1,
      token,
      levelId,
      gameMode,
      coopTurnRule,
    });
  });

  app.post('/api/rooms/:code/join', (req: Request, res: Response) => {
    const code = String(req.params.code ?? '').toUpperCase();
    if (!ROOM_CODE_RE.test(code)) {
      res.status(400).json({ error: 'Invalid room code format' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    if (room.peers.has(2)) {
      res.status(409).json({ error: 'Room is already full' });
      return;
    }

    const token = crypto.randomBytes(16).toString('hex');
    room.peers.set(2, { player: 2, token });
    room.lastActiveAt = Date.now();

    const host = room.peers.get(1);
    sendSse(host?.sse, 'room:joined', { code, player: 2 });

    res.json({
      code,
      player: 2,
      token,
      levelId: room.levelId,
      gameMode: room.gameMode,
      coopTurnRule: room.coopTurnRule,
      history: room.history,
    });
  });

  app.get('/api/rooms/:code/events', (req: Request, res: Response) => {
    const code = String(req.params.code ?? '').toUpperCase();
    if (!ROOM_CODE_RE.test(code)) {
      res.status(400).end();
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(404).end();
      return;
    }
    const peer = authenticatePeer(room, req.query.token);
    if (!peer) {
      res.status(403).end();
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    peer.sse = res;
    room.lastActiveAt = Date.now();

    sendSse(res, 'room:ready', {
      code,
      player: peer.player,
      peerPresent: room.peers.size === 2,
    });

    if (room.peers.size === 2) {
      const otherPlayer: 1 | 2 = peer.player === 1 ? 2 : 1;
      sendSse(room.peers.get(otherPlayer)?.sse, 'room:joined', {
        code,
        player: peer.player,
      });
    }

    const keepalive = setInterval(() => {
      if (!res.writableEnded) {
        res.write(': ping\n\n');
      }
    }, 15_000);

    req.on('close', () => {
      clearInterval(keepalive);
      if (peer.sse === res) {
        peer.sse = undefined;
      }
    });
  });

  app.post('/api/rooms/:code/signal', (req: Request, res: Response) => {
    const code = String(req.params.code ?? '').toUpperCase();
    if (!ROOM_CODE_RE.test(code)) {
      res.status(400).json({ error: 'Invalid room code' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const peer = authenticatePeer(room, body.token);
    if (!peer) {
      res.status(403).json({ error: 'Unauthorized peer token' });
      return;
    }

    const signalType = body.type;
    if (signalType !== 'offer' && signalType !== 'answer' && signalType !== 'candidate') {
      res.status(400).json({ error: 'Invalid signal type' });
      return;
    }

    room.lastActiveAt = Date.now();
    const targetPlayer: 1 | 2 = peer.player === 1 ? 2 : 1;
    const targetPeer = room.peers.get(targetPlayer);
    sendSse(targetPeer?.sse, 'rtc:signal', {
      fromPlayer: peer.player,
      type: signalType,
      payload: body.payload ?? null,
    });

    res.json({ ok: true });
  });

  app.post('/api/rooms/:code/command', (req: Request, res: Response) => {
    const code = String(req.params.code ?? '').toUpperCase();
    if (!ROOM_CODE_RE.test(code)) {
      res.status(400).json({ error: 'Invalid room code' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const peer = authenticatePeer(room, body.token);
    if (!peer) {
      res.status(403).json({ error: 'Unauthorized peer token' });
      return;
    }

    const rawCmd = body.command as Record<string, unknown> | undefined;
    if (
      !rawCmd ||
      typeof rawCmd !== 'object' ||
      typeof rawCmd.cmdId !== 'string' ||
      rawCmd.cmdId.length === 0 ||
      rawCmd.cmdId.length > 64 ||
      typeof rawCmd.type !== 'string' ||
      !VALID_CMD_TYPES.has(rawCmd.type)
    ) {
      res.status(400).json({ error: 'Invalid command payload' });
      return;
    }

    room.lastActiveAt = Date.now();
    if (room.seenCmdIds.has(rawCmd.cmdId)) {
      res.json({ ok: true, duplicate: true });
      return;
    }
    room.seenCmdIds.add(rawCmd.cmdId);

    // Server-authoritative player stamp so peer tokens cannot spoof the other player
    const stampedCommand: Record<string, unknown> = {
      ...rawCmd,
      player: peer.player,
    };
    const entry: StoredCommand = {
      seq: room.nextSeq++,
      command: stampedCommand,
    };
    room.history.push(entry);
    if (room.history.length > 300) {
      room.history.shift();
    }

    // Broadcast to the peer via SSE
    const targetPlayer: 1 | 2 = peer.player === 1 ? 2 : 1;
    sendSse(room.peers.get(targetPlayer)?.sse, 'net:cmd', entry);

    res.json({ ok: true, seq: entry.seq });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Burrow Bastion server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
