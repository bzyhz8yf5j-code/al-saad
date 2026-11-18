import { Room, RoomEvent, Track } from 'livekit-client';

export type MajalisSfuCredentials = {
  provider: 'LIVEKIT';
  serverUrl: string;
  participantToken: string;
  roomName: string;
  canPublish: boolean;
  tokenTtlSeconds: number;
};

type PlaybackStatusHandler = (blocked: boolean) => void;

export class MajalisLiveKitClient {
  private room: Room | null = null;
  private connecting: Promise<void> | null = null;
  private connectingRoomName: string | null = null;
  private readonly audioElements = new Set<HTMLMediaElement>();

  constructor(private readonly onPlaybackStatus: PlaybackStatusHandler) {}

  get connected() {
    return Boolean(this.room && !this.connecting);
  }

  async connect(credentials: MajalisSfuCredentials) {
    if (this.connecting && this.connectingRoomName === credentials.roomName) return this.connecting;
    if (this.room?.name === credentials.roomName && !this.connecting) return;
    const operation = this.connectRoom(credentials);
    this.connecting = operation;
    this.connectingRoomName = credentials.roomName;
    try {
      await operation;
    } finally {
      if (this.connecting === operation) {
        this.connecting = null;
        this.connectingRoomName = null;
      }
    }
  }

  private async connectRoom(credentials: MajalisSfuCredentials) {
    await this.disconnectRoom();

    const room = new Room({
      adaptiveStream: false,
      dynacast: false,
    });
    this.room = room;

    room.on(RoomEvent.TrackSubscribed, (track) => {
      if (this.room !== room || track.kind !== Track.Kind.Audio) return;
      const element = track.attach();
      element.autoplay = true;
      element.className = 'sr-only';
      element.dataset.majalisSfuAudio = 'true';
      document.body.appendChild(element);
      this.audioElements.add(element);
    });

    room.on(RoomEvent.TrackUnsubscribed, (track) => {
      if (this.room !== room) return;
      for (const element of track.detach()) {
        element.remove();
        this.audioElements.delete(element);
      }
    });

    room.on(RoomEvent.AudioPlaybackStatusChanged, () => {
      if (this.room === room) this.onPlaybackStatus(!room.canPlaybackAudio);
    });

    room.on(RoomEvent.Disconnected, () => {
      if (this.room !== room) return;
      this.room = null;
      this.removeAudioElements();
    });

    try {
      await room.connect(credentials.serverUrl, credentials.participantToken, {
        autoSubscribe: true,
      });
      if (this.room !== room) {
        await room.disconnect(true).catch(() => undefined);
        return;
      }
      this.onPlaybackStatus(!room.canPlaybackAudio);
    } catch (error) {
      if (this.room === room) {
        this.room = null;
        this.removeAudioElements();
      }
      await room.disconnect().catch(() => undefined);
      throw error;
    }
  }

  async setMicrophoneEnabled(enabled: boolean) {
    if (!this.room) throw new Error('SFU room is not connected');
    return this.room.localParticipant.setMicrophoneEnabled(
      enabled,
      enabled
        ? {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          }
        : undefined,
    );
  }

  async startAudio() {
    if (!this.room) return;
    await this.room.startAudio();
    this.onPlaybackStatus(!this.room.canPlaybackAudio);
  }

  async disconnect() {
    this.connecting = null;
    this.connectingRoomName = null;
    await this.disconnectRoom();
  }

  private async disconnectRoom() {
    const room = this.room;
    this.room = null;
    this.onPlaybackStatus(false);
    this.removeAudioElements();
    if (room) await room.disconnect(true).catch(() => undefined);
  }

  private removeAudioElements() {
    for (const element of this.audioElements) element.remove();
    this.audioElements.clear();
  }
}
