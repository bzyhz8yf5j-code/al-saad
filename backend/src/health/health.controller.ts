import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  API_VERSION,
  BACKEND_VERSION,
  SERVICE_NAME,
} from '../common/api.constants';
import { PrismaService } from '../prisma/prisma.service';

const STORAGE_PROBE_FILE = '.al-saad-storage-probe-v1';
const STORAGE_PROBE_CHECKPOINT = 2;

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  @Get()
  async check() {
    return this.ready();
  }

  @Get('live')
  live() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      version: BACKEND_VERSION,
      apiVersion: API_VERSION,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  async ready() {
    const startedAt = Date.now();

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      const storageProbe = await this.ensureStorageProbe();

      return {
        status: 'ok',
        database: 'ok',
        storage: 'ok',
        storageProbe,
        storageProbeCheckpoint: STORAGE_PROBE_CHECKPOINT,
        version: BACKEND_VERSION,
        apiVersion: API_VERSION,
        responseTimeMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'unavailable',
        database: 'error',
        storage: 'error',
        storageProbeCheckpoint: STORAGE_PROBE_CHECKPOINT,
        version: BACKEND_VERSION,
        apiVersion: API_VERSION,
        timestamp: new Date().toISOString(),
      });
    }
  }

  private async ensureStorageProbe(): Promise<string> {
    const storageRoot =
      this.config.get<string>('LOCAL_STORAGE_PATH') ?? join(process.cwd(), 'storage');
    const probePath = join(storageRoot, STORAGE_PROBE_FILE);

    await mkdir(storageRoot, { recursive: true });

    let probe: string;
    try {
      probe = await readFile(probePath, 'utf8');
    } catch (error) {
      if (!this.isMissingFile(error)) throw error;
      probe = `al-saad-storage:${randomUUID()}`;
      await writeFile(probePath, probe, { encoding: 'utf8', flag: 'wx' }).catch(
        async (writeError) => {
          if (!this.isExistingFile(writeError)) throw writeError;
          probe = await readFile(probePath, 'utf8');
        },
      );
    }

    return createHash('sha256').update(probe).digest('hex').slice(0, 16);
  }

  private isMissingFile(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === 'ENOENT'
    );
  }

  private isExistingFile(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === 'EEXIST'
    );
  }
}
