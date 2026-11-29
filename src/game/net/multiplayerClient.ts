import { CoopTurnRule, GameMode, NetCommand } from '../types';

export type TransportKind = 'disconnected' | 'relay' | 'p2p';

export interface RoomStatusSnapshot {
  connected: boolean;
  code: string | null;
  player: 1 | 2 | null;
  peerJoined: boolean;
  transport: TransportKind;
  levelId: string | null;
  gameMode: GameMode | null;
  coopTurnRule: CoopTurnRule | null;
}

export interface RoomJoinedInfo {
  code: string;
  player: 1 | 2;
  levelId: string;
  gameMode: GameMode;
  coopTurnRule: CoopTurnRule;
  history: NetCommand[];
}

export class MultiplayerClient {
  private code: string | null = null;
  private player: 1 | 2 | null = null;
  private token: string | null = null; // In-memory only (never localStorage)
  private peerJoined = false;
  private transport: TransportKind = 'disconnected';
  private levelId: string | null = null;
  private gameMode: GameMode | null = null;
  private coopTurnRule: CoopTurnRule | null = null;

  private eventSource: EventSource | null = null;
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private cmdSeq = 1;

  onCommand: ((cmd: NetCommand) => void) | null = null;
  onStatusChange: ((status: RoomStatusSnapshot) => void) | null = null;

  getStatus(): RoomStatusSnapshot {
    return {
      connected: Boolean(this.code && this.token),
      code: this.code,
      player: this.player,
      peerJoined: this.peerJoined,
      transport: this.transport,
      levelId: this.levelId,
      gameMode: this.gameMode,
      coopTurnRule: this.coopTurnRule,
    };
  }

  private emitStatus(): void {
    this.onStatusChange?.(this.getStatus());
  }

  nextCmdId(): string {
    const p = this.player ?? 1;
    return `p${p}_${Date.now().toString(36)}_${this.cmdSeq++}`;
  }

  async createRoom(opts: {
    levelId: string;
    gameMode: GameMode;
    coopTurnRule: CoopTurnRule;
  }): Promise<RoomJoinedInfo> {
    this.disconnect();
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(opts),
    });
    const data = (await res.json()) as {
      code?: string;
      player?: 1 | 2;
      token?: string;
      levelId?: string;
      gameMode?: GameMode;
      coopTurnRule?: CoopTurnRule;
      error?: string;
    };
    if (!res.ok || !data.code || !data.token || !data.player) {
      throw new Error(data.error ?? 'Failed to create multiplayer room');
    }

    this.code = data.code;
    this.player = data.player;
    this.token = data.token;
    this.levelId = data.levelId ?? opts.levelId;
    this.gameMode = data.gameMode ?? opts.gameMode;
    this.coopTurnRule = data.coopTurnRule ?? opts.coopTurnRule;
    this.peerJoined = false;
    this.transport = 'relay';

    this.openEventStream();
    this.emitStatus();

    return {
      code: this.code,
      player: this.player,
      levelId: this.levelId,
      gameMode: this.gameMode,
      coopTurnRule: this.coopTurnRule,
      history: [],
    };
  }

  async joinRoom(rawCode: string): Promise<RoomJoinedInfo> {
    const cleanCode = rawCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,6}$/.test(cleanCode)) {
      throw new Error('Enter a valid 4-character room code');
    }
    this.disconnect();

    const res = await fetch(`/api/rooms/${cleanCode}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    const data = (await res.json()) as {
      code?: string;
      player?: 1 | 2;
      token?: string;
      levelId?: string;
      gameMode?: GameMode;
      coopTurnRule?: CoopTurnRule;
      history?: Array<{ seq: number; command: NetCommand }>;
      error?: string;
    };
    if (!res.ok || !data.code || !data.token || !data.player) {
      throw new Error(data.error ?? 'Unable to join room');
    }

    this.code = data.code;
    this.player = data.player;
    this.token = data.token;
    this.levelId = data.levelId ?? 'sunken_terraces';
    this.gameMode = data.gameMode ?? 'coop_hybrid';
    this.coopTurnRule = data.coopTurnRule ?? 'team_turn';
    this.peerJoined = true;
    this.transport = 'relay';

    this.openEventStream();
    this.emitStatus();

    const history = (data.history ?? []).map((h) => h.command);
    return {
      code: this.code,
      player: this.player,
      levelId: this.levelId,
      gameMode: this.gameMode,
      coopTurnRule: this.coopTurnRule,
      history,
    };
  }

  private openEventStream(): void {
    if (!this.code || !this.token || typeof EventSource === 'undefined') return;
    const url = `/api/rooms/${this.code}/events?token=${encodeURIComponent(this.token)}`;
    const es = new EventSource(url);
    this.eventSource = es;

    es.addEventListener('room:ready', (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as { peerPresent?: boolean };
        if (data.peerPresent) {
          this.peerJoined = true;
          this.emitStatus();
          if (this.player === 1) {
            void this.startWebRtcOffer();
          }
        }
      } catch {
        // ignore malformed frame
      }
    });

    es.addEventListener('room:joined', () => {
      this.peerJoined = true;
      this.emitStatus();
      if (this.player === 1) {
        void this.startWebRtcOffer();
      }
    });

    es.addEventListener('rtc:signal', (ev) => {
      try {
        const msg = JSON.parse((ev as MessageEvent).data) as {
          type: 'offer' | 'answer' | 'candidate';
          payload: unknown;
        };
        void this.handleRtcSignal(msg.type, msg.payload);
      } catch {
        // ignore malformed frame
      }
    });

    es.addEventListener('net:cmd', (ev) => {
      try {
        const entry = JSON.parse((ev as MessageEvent).data) as {
          seq: number;
          command: NetCommand;
        };
        if (entry?.command) {
          this.onCommand?.(entry.command);
        }
      } catch {
        // ignore malformed frame
      }
    });
  }

  private ensurePeerConnection(): RTCPeerConnection | null {
    if (typeof RTCPeerConnection === 'undefined') return null;
    if (this.pc) return this.pc;

    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    this.pc = pc;

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        void this.postSignal('candidate', event.candidate.toJSON());
      }
    };

    pc.ondatachannel = (event) => {
      this.attachDataChannel(event.channel);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        if (this.transport === 'p2p') {
          this.transport = this.code ? 'relay' : 'disconnected';
          this.emitStatus();
        }
      }
    };

    return pc;
  }

  private attachDataChannel(channel: RTCDataChannel): void {
    this.dc = channel;
    channel.onopen = () => {
      this.transport = 'p2p';
      this.emitStatus();
    };
    channel.onclose = () => {
      if (this.transport === 'p2p') {
        this.transport = this.code ? 'relay' : 'disconnected';
        this.emitStatus();
      }
    };
    channel.onmessage = (ev) => {
      try {
        const cmd = JSON.parse(String(ev.data)) as NetCommand;
        if (cmd && cmd.cmdId && cmd.type) {
          this.onCommand?.(cmd);
        }
      } catch {
        // ignore invalid packet
      }
    };
  }

  private async startWebRtcOffer(): Promise<void> {
    try {
      const pc = this.ensurePeerConnection();
      if (!pc || this.dc) return;
      const channel = pc.createDataChannel('burrow-cmds', { ordered: true });
      this.attachDataChannel(channel);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await this.postSignal('offer', pc.localDescription);
    } catch {
      // Fallback remains SSE relay
    }
  }

  private async handleRtcSignal(
    type: 'offer' | 'answer' | 'candidate',
    payload: unknown
  ): Promise<void> {
    try {
      const pc = this.ensurePeerConnection();
      if (!pc || !payload) return;

      if (type === 'offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(payload as RTCSessionDescriptionInit));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await this.postSignal('answer', pc.localDescription);
      } else if (type === 'answer') {
        await pc.setRemoteDescription(new RTCSessionDescription(payload as RTCSessionDescriptionInit));
      } else if (type === 'candidate') {
        await pc.addIceCandidate(new RTCIceCandidate(payload as RTCIceCandidateInit));
      }
    } catch {
      // Keep SSE relay intact if ICE/SDP fails in sandboxed networks
    }
  }

  private async postSignal(
    type: 'offer' | 'answer' | 'candidate',
    payload: unknown
  ): Promise<void> {
    if (!this.code || !this.token) return;
    await fetch(`/api/rooms/${this.code}/signal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: this.token, type, payload }),
    });
  }

  async sendCommand(cmd: NetCommand): Promise<void> {
    if (!this.code || !this.token) return;

    // Fast path over WebRTC DataChannel when open
    if (this.dc && this.dc.readyState === 'open') {
      try {
        this.dc.send(JSON.stringify(cmd));
      } catch {
        // fall through to reliable relay
      }
    }

    // Always persist & relay via room server (receiver deduplicates by cmdId)
    await fetch(`/api/rooms/${this.code}/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: this.token, command: cmd }),
    });
  }

  disconnect(): void {
    this.eventSource?.close();
    this.eventSource = null;
    this.dc?.close();
    this.dc = null;
    this.pc?.close();
    this.pc = null;
    this.code = null;
    this.player = null;
    this.token = null;
    this.peerJoined = false;
    this.transport = 'disconnected';
    this.levelId = null;
    this.gameMode = null;
    this.coopTurnRule = null;
    this.emitStatus();
  }
}
