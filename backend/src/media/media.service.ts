import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'audio/mpeg',
  'audio/mp4',
  'audio/ogg',
]);

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  async upload(
    ownerId: string,
    file: Express.Multer.File,
    visibility: 'PRIVATE' | 'PROTECTED' | 'PUBLIC',
  ) {
    if (!file) {
      throw new BadRequestException('A file is required');
    }

    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new UnsupportedMediaTypeException('Unsupported file type');
    }

    const extension = extname(file.originalname).replace('.', '').toLowerCase() || undefined;
    const objectKey = this.objectKey(extension);
    const root = this.storageRoot();
    const absolutePath = join(root, objectKey);
    await mkdir(dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, file.buffer);

    const record = await this.prisma.storedFile.create({
      data: {
        publicId: this.publicId('fil'),
        ownerId,
        provider: 'LOCAL',
        visibility,
        status: 'READY',
        bucket: 'local',
        objectKey,
        originalName: file.originalname,
        mimeType: file.mimetype,
        extension,
        sizeBytes: BigInt(file.size),
        sha256: createHash('sha256').update(file.buffer).digest('hex'),
      },
      select: {
        id: true,
        publicId: true,
        visibility: true,
        status: true,
        originalName: true,
        mimeType: true,
        sizeBytes: true,
        uploadedAt: true,
      },
    });

    await this.audit.write({
      actorId: ownerId,
      module: 'media',
      action: 'file.upload',
      entityType: 'StoredFile',
      entityId: record.id,
      metadata: { mimeType: file.mimetype, sizeBytes: file.size, visibility },
    });

    return { ...record, sizeBytes: record.sizeBytes.toString() };
  }

  async listMine(ownerId: string) {
    const files = await this.prisma.storedFile.findMany({
      where: { ownerId, deletedAt: null, status: 'READY' },
      orderBy: { uploadedAt: 'desc' },
      select: {
        id: true,
        publicId: true,
        visibility: true,
        status: true,
        originalName: true,
        mimeType: true,
        sizeBytes: true,
        uploadedAt: true,
      },
    });
    return files.map((file) => ({ ...file, sizeBytes: file.sizeBytes.toString() }));
  }

  async read(publicId: string, requesterId?: string) {
    const file = await this.prisma.storedFile.findUnique({ where: { publicId } });
    if (!file || file.deletedAt || file.status !== 'READY') {
      throw new NotFoundException('File not found');
    }
    if (file.visibility !== 'PUBLIC' && file.ownerId !== requesterId) {
      throw new NotFoundException('File not found');
    }
    const buffer = await readFile(join(this.storageRoot(), file.objectKey));
    return { file, buffer };
  }

  async remove(publicId: string, ownerId: string): Promise<void> {
    const file = await this.prisma.storedFile.findFirst({
      where: { publicId, ownerId, deletedAt: null },
    });
    if (!file) throw new NotFoundException('File not found');

    await rm(join(this.storageRoot(), file.objectKey), { force: true });
    await this.prisma.storedFile.update({
      where: { id: file.id },
      data: { status: 'DELETED', deletedAt: new Date() },
    });
    await this.audit.write({
      actorId: ownerId,
      module: 'media',
      action: 'file.delete',
      entityType: 'StoredFile',
      entityId: file.id,
    });
  }

  private storageRoot(): string {
    return this.config.get<string>('LOCAL_STORAGE_PATH') ?? join(process.cwd(), 'storage');
  }

  private objectKey(extension?: string): string {
    const now = new Date();
    const suffix = extension ? `.${extension}` : '';
    return `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${randomBytes(16).toString('hex')}${suffix}`;
  }

  private publicId(prefix: string): string {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
