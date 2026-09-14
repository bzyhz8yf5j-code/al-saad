import {
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { TrackSource } from '@livekit/protocol';
import {
  AccessToken,
  RoomServiceClient,
  ServerError,
} from 'livekit-server-sdk';

type LiveKitConfig = {
  clientUrl: string;
  apiUrl: string;
  apiKey: string;
  apiSecret: string;
};

@Injectable()
export class MajalisSfuService {
  status() {
    const requested =
      (process.env.MAJALIS_MEDIA_TRANSPORT ?? 'mesh').toLowerCase() ===
      'sfu';
    const provider = (
      process.env.MAJALIS_SFU_PROVIDER ?? 'livekit'
    ).toLowerCase();
    const config = this.liveKitConfig();

    return {
      provider: provider === 'livekit' ? ('LIVEKIT' as const) : ('NONE' as const),
      requested,
      configured: Boolean(config),
      active: requested && provider === 'livekit' && Boolean(config),
      endpoint: config?.clientUrl ?? null,
    };
  }

  async credentials(input: {
    sessionPublicId: string;
    memberPublicId: string;
    canPublish: boolean;
  }) {
    const config = this.requireActiveConfig();
    const roomName = this.roomName(input.sessionPublicId);
    const token = new AccessToken(config.apiKey, config.apiSecret, {
      identity: input.memberPublicId,
      ttl: 60,
    });
    token.addGrant({
      roomJoin: true,
      room: roomName,
      canSubscribe: true,
      canPublish: input.canPublish,
      canPublishData: false,
      canPublishSources: input.canPublish ? [TrackSource.MICROPHONE] : [],
    });

    return {
      provider: 'LIVEKIT' as const,
      serverUrl: config.clientUrl,
      participantToken: await token.toJwt(),
      roomName,
      canPublish: input.canPublish,
      tokenTtlSeconds: 60,
    };
  }

  async setPublishPermission(
    sessionPublicId: string,
    memberPublicId: string,
    canPublish: boolean,
  ) {
    const config = this.activeConfig();
    if (!config) return { updated: false, providerActive: false };

    const client = this.roomClient(config);
    try {
      await client.updateParticipant(
        this.roomName(sessionPublicId),
        memberPublicId,
        {
          permission: {
            canSubscribe: true,
            canPublish,
            canPublishData: false,
            canPublishSources: canPublish ? [TrackSource.MICROPHONE] : [],
          },
        },
      );
      return { updated: true, providerActive: true };
    } catch (error) {
      if (this.isNotFound(error)) {
        return { updated: false, providerActive: true };
      }
      throw new ServiceUnavailableException(
        'The SFU media provider could not update participant permissions',
      );
    }
  }

  async removeParticipant(
    sessionPublicId: string,
    memberPublicId: string,
  ) {
    const config = this.activeConfig();
    if (!config) return { removed: false, providerActive: false };

    await this.setPublishPermission(
      sessionPublicId,
      memberPublicId,
      false,
    );

    const client = this.roomClient(config);
    try {
      await client.removeParticipant(
        this.roomName(sessionPublicId),
        memberPublicId,
      );
      return { removed: true, providerActive: true };
    } catch (error) {
      if (this.isNotFound(error)) {
        return { removed: false, providerActive: true };
      }
      throw new ServiceUnavailableException(
        'The SFU media provider could not disconnect the participant',
      );
    }
  }

  async closeRoom(sessionPublicId: string) {
    const config = this.activeConfig();
    if (!config) return { closed: false, providerActive: false };

    const client = this.roomClient(config);
    try {
      await client.deleteRoom(this.roomName(sessionPublicId));
      return { closed: true, providerActive: true };
    } catch (error) {
      if (this.isNotFound(error)) {
        return { closed: false, providerActive: true };
      }
      throw new ServiceUnavailableException(
        'The SFU media provider could not close the live room',
      );
    }
  }

  private activeConfig() {
    const status = this.status();
    if (!status.active) return null;
    return this.liveKitConfig();
  }

  private requireActiveConfig() {
    const config = this.activeConfig();
    if (!config) {
      throw new ServiceUnavailableException(
        'The SFU media provider is not configured for this deployment',
      );
    }
    return config;
  }

  private liveKitConfig(): LiveKitConfig | null {
    const clientUrl = process.env.MAJALIS_SFU_URL?.trim();
    const apiKey = process.env.MAJALIS_SFU_API_KEY?.trim();
    const apiSecret = process.env.MAJALIS_SFU_API_SECRET?.trim();
    if (!clientUrl || !apiKey || !apiSecret) return null;

    const apiUrl =
      process.env.MAJALIS_SFU_API_URL?.trim() ||
      clientUrl.replace(/^wss:/i, 'https:').replace(/^ws:/i, 'http:');
    return { clientUrl, apiUrl, apiKey, apiSecret };
  }

  private roomClient(config: LiveKitConfig) {
    return new RoomServiceClient(
      config.apiUrl,
      config.apiKey,
      config.apiSecret,
    );
  }

  private roomName(sessionPublicId: string) {
    return `saad-${sessionPublicId}`;
  }

  private isNotFound(error: unknown) {
    return (
      error instanceof ServerError &&
      (error.status === 404 || error.code === 'not_found')
    );
  }
}
