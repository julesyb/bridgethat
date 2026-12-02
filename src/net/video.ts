/**
 * Video at a table with friends (web). Each pair of players who turn video on is joined directly, browser to
 * browser (WebRTC); the room's relay only carries the short messages that set each connection up. Nothing is
 * recorded or stored.
 *
 * Joining says hello to everyone. Of each pair, the player with the smaller id makes the offer, so two players
 * never offer to each other at once.
 */
import type { VideoSignal } from './room';

/**
 * Public STUN finds each browser's address. A TURN relay (optional, set in the environment) carries the video for
 * the few networks that block direct connections.
 */
function iceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
  const turn = process.env.EXPO_PUBLIC_TURN_URL;
  if (turn) servers.push({ urls: turn.split(',').map((u: string) => u.trim()), username: process.env.EXPO_PUBLIC_TURN_USERNAME, credential: process.env.EXPO_PUBLIC_TURN_CREDENTIAL });
  return servers;
}

export const videoSupported = () =>
  typeof window !== 'undefined' && typeof (window as unknown as { RTCPeerConnection?: unknown }).RTCPeerConnection === 'function' && !!navigator.mediaDevices?.getUserMedia;

export class VideoMesh {
  private pcs = new Map<string, RTCPeerConnection>();
  /** candidates that arrive before the other side's description is in */
  private pending = new Map<string, RTCIceCandidateInit[]>();
  private local: MediaStream | null = null;
  /** everyone else's video, by player id */
  readonly streams = new Map<string, MediaStream>();

  constructor(
    private me: string,
    private send: (s: VideoSignal) => void,
    private onChange: () => void,
  ) {}

  get joined() {
    return !!this.local;
  }

  /** Turn the camera and microphone on and say hello to the table. Throws if the browser refuses. */
  async start(): Promise<MediaStream> {
    this.local = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 15 } },
      audio: { echoCancellation: true, noiseSuppression: true },
    });
    this.signal('*', 'hello');
    return this.local;
  }

  private signal(to: string, kind: VideoSignal['kind'], extra: Partial<VideoSignal> = {}) {
    this.send({ t: 'rtc', from: this.me, to, kind, ...extra });
  }

  private connection(peer: string): RTCPeerConnection {
    const existing = this.pcs.get(peer);
    if (existing) return existing;
    const pc = new RTCPeerConnection({ iceServers: iceServers() });
    this.pcs.set(peer, pc);
    this.local?.getTracks().forEach((track) => pc.addTrack(track, this.local!));
    pc.onicecandidate = (e) => {
      if (e.candidate) this.signal(peer, 'ice', { candidate: e.candidate.toJSON() });
    };
    pc.ontrack = (e) => {
      const stream = e.streams[0] ?? new MediaStream([e.track]);
      this.streams.set(peer, stream);
      this.onChange();
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.drop(peer);
    };
    return pc;
  }

  private async flush(peer: string, pc: RTCPeerConnection) {
    for (const c of this.pending.get(peer) ?? []) await pc.addIceCandidate(c).catch(() => {});
    this.pending.delete(peer);
  }

  /** A setup message from another player. Ignored until this player has joined the video. */
  async handle(s: VideoSignal) {
    if (!this.local || s.from === this.me || (s.to !== '*' && s.to !== this.me)) return;
    const peer = s.from;
    try {
      if (s.kind === 'hello') {
        // answer a hello to everyone, so the newcomer knows we're here too
        if (s.to === '*') this.signal(peer, 'hello');
        if (this.me < peer && !this.pcs.has(peer)) {
          const pc = this.connection(peer);
          await pc.setLocalDescription(await pc.createOffer());
          this.signal(peer, 'offer', { sdp: pc.localDescription?.sdp });
        }
      } else if (s.kind === 'offer' && s.sdp) {
        const pc = this.connection(peer);
        await pc.setRemoteDescription({ type: 'offer', sdp: s.sdp });
        await this.flush(peer, pc);
        await pc.setLocalDescription(await pc.createAnswer());
        this.signal(peer, 'answer', { sdp: pc.localDescription?.sdp });
      } else if (s.kind === 'answer' && s.sdp) {
        const pc = this.pcs.get(peer);
        if (pc && pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription({ type: 'answer', sdp: s.sdp });
          await this.flush(peer, pc);
        }
      } else if (s.kind === 'ice' && s.candidate) {
        const pc = this.pcs.get(peer);
        if (pc?.remoteDescription) await pc.addIceCandidate(s.candidate).catch(() => {});
        else this.pending.set(peer, [...(this.pending.get(peer) ?? []), s.candidate]);
      } else if (s.kind === 'bye') this.drop(peer);
    } catch {
      this.drop(peer);
    }
  }

  /** Forget anyone who has left the table. */
  keepOnly(present: string[]) {
    for (const peer of [...this.pcs.keys()]) if (!present.includes(peer)) this.drop(peer);
  }

  private drop(peer: string) {
    this.pcs.get(peer)?.close();
    this.pcs.delete(peer);
    this.pending.delete(peer);
    if (this.streams.delete(peer)) this.onChange();
  }

  setMic(on: boolean) {
    this.local?.getAudioTracks().forEach((tr) => (tr.enabled = on));
  }

  setCamera(on: boolean) {
    this.local?.getVideoTracks().forEach((tr) => (tr.enabled = on));
  }

  /** Leave the video: tell the others, close every connection, turn the camera off. */
  stop() {
    if (this.local) this.signal('*', 'bye');
    for (const peer of [...this.pcs.keys()]) this.drop(peer);
    this.local?.getTracks().forEach((tr) => tr.stop());
    this.local = null;
    this.onChange();
  }
}
