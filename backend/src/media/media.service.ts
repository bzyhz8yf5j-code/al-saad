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
  'audio/x-m4a',
  'audio/ogg',
  'audio/webm',
  'video/mp4',
  'video/quicktime',
  'video/webm',
]);

const PROFILE_AVATAR_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const GROUP_RECITATION_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/ogg',
]);

const DIRECT_MESSAGE_AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/ogg',
  'audio/webm',
]);

const MEMBER_STATUS_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MEMBER_STATUS_VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/quicktime',
  'video/webm',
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

    if (!ALLOWED_MIME_TYPES.has(this.baseMimeType(file.mimetype))) {
      throw new UnsupportedMediaTypeException('Unsupported file type');
    }

    const record = await this.persist(ownerId, file, visibility);

    await this.audit.write({
      actorId: ownerId,
      module: 'media',
      action: 'file.upload',
      entityType: 'StoredFile',
      entityId: record.id,
      metadata: {
        mimeType: file.mimetype,
        sizeBytes: file.size,
        visibility,
      },
    });

    return this.publicRecord(record);
  }

  async uploadProfileAvatar(ownerId: string, file: Express.Multer.File) {
    this.assertProfileAvatar(file);

    const record = await this.persist(ownerId, file, 'PRIVATE', {
      purpose: 'PROFILE_AVATAR',
    });

    await this.audit.write({
      actorId: ownerId,
      module: 'PROFILE',
      action: 'AVATAR_FILE_STORED',
      entityType: 'StoredFile',
      entityId: record.id,
      metadata: {
        mimeType: record.mimeType,
        sizeBytes: record.sizeBytes.toString(),
      },
    });

    return record;
  }

  async uploadGroupRecitation(ownerId: string, file: Express.Multer.File) {
    this.assertGroupRecitation(file);

    const record = await this.persist(ownerId, file, 'PROTECTED', {
      purpose: 'GROUP_RECITATION',
    });

    await this.audit.write({
      actorId: ownerId,
      module: 'GROUPS',
      action: 'GROUP_RECITATION_AUDIO_STORED',
      entityType: 'StoredFile',
      entityId: record.id,
      metadata: {
        mimeType: record.mimeType,
        sizeBytes: record.sizeBytes.toString(),
      },
    });

    return record;
  }

  async uploadDirectMessageAudio(ownerId: string, file: Express.Multer.File) {
    this.assertDirectMessageAudio(file);

    const record = await this.persist(ownerId, file, 'PROTECTED', {
      purpose: 'DIRECT_MESSAGE_AUDIO',
    });

    await this.audit.write({
      actorId: ownerId,
      module: 'MESSAGING',
      action: 'DIRECT_MESSAGE_AUDIO_STORED',
      entityType: 'StoredFile',
      entityId: record.id,
      metadata: {
        mimeType: record.mimeType,
        sizeBytes: record.sizeBytes.toString(),
      },
    });

    return record;
  }

  async uploadMemberStatusMedia(ownerId: string, file: Express.Multer.File) {
    const mediaKind = this.assertMemberStatusMedia(file);
    const record = await this.persist(ownerId, file, 'PROTECTED', {
      purpose: 'MEMBER_STATUS_MEDIA',
      mediaKind,
    });

    await this.audit.write({
      actorId: ownerId,
      module: 'MEMBER_STATUS',
      action: 'STATUS_MEDIA_STORED',
      entityType: 'StoredFile',
      entityId: record.id,
      metadata: {
        mediaKind,
        mimeType: record.mimeType,
        sizeBytes: record.sizeBytes.toString(),
      },
    });

    return { record, mediaKind };
  }

  async readStoredFile(fileId: string) {
    const file = await this.prisma.storedFile.findFirst({
      where: { id: fileId, deletedAt: null, status: 'READY' },
    });
    if (!file) throw new NotFoundException('File not found');

    const buffer = await readFile(join(this.storageRoot(), file.objectKey));
    return { file, buffer };
  }

  async readProfileAvatar(fileId: string, ownerId: string) {
    const file = await this.prisma.storedFile.findFirst({
      where: {
        id: fileId,
        ownerId,
        deletedAt: null,
        status: 'READY',
      },
    });

    if (!file || !this.isProfileAvatar(file.metadata)) {
      throw new NotFoundException('Avatar not found');
    }

    const buffer = await readFile(join(this.storageRoot(), file.objectKey));
    return { file, buffer };
  }

  async deletePhysicalObject(objectKey: string | null | undefined): Promise<void> {
    if (!objectKey) return;
    await rm(join(this.storageRoot(), objectKey), { force: true });
  }

  async rollbackUpload(fileId: string, objectKey: string): Promise<void> {
    await this.prisma.storedFile
      .delete({ where: { id: fileId } })
      .catch(() => undefined);
    await this.deletePhysicalObject(objectKey);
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
    return files.map((file) => ({
      ...file,
      sizeBytes: file.sizeBytes.toString(),
    }));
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

    const groupRecitation =
      await this.prisma.memberGroupRecitation.findUnique({
        where: { audioFileId: file.id },
        select: { id: true },
      });
    if (groupRecitation) {
      throw new BadRequestException(
        'Council recitation audio is managed from its council',
      );
    }

    const directMessageAudio = await this.prisma.directMessage.findUnique({
      where: { audioFileId: file.id },
      select: { id: true },
    });
    if (directMessageAudio) {
      throw new BadRequestException(
        'Voice message audio is managed from its conversation',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.userProfile.updateMany({
        where: { userId: ownerId, avatarFileId: file.id },
        data: { avatarFileId: null, avatarUrl: null },
      });
      await tx.storedFile.update({
        where: { id: file.id },
        data: { status: 'DELETED', deletedAt: new Date() },
      });
    });

    await this.deletePhysicalObject(file.objectKey);
    await this.audit.write({
      actorId: ownerId,
      module: 'media',
      action: 'file.delete',
      entityType: 'StoredFile',
      entityId: file.id,
    });
  }

  private async persist(
    ownerId: string,
    file: Express.Multer.File,
    visibility: 'PRIVATE' | 'PROTECTED' | 'PUBLIC',
    metadata?: Record<string, string>,
  ) {
    const extension =
      extname(file.originalname).replace('.', '').toLowerCase() || undefined;
    const objectKey = this.objectKey(extension);
    const absolutePath = join(this.storageRoot(), objectKey);
    await mkdir(dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, file.buffer);

    try {
      return await this.prisma.storedFile.create({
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
          metadata,
        },
      });
    } catch (error) {
      await this.deletePhysicalObject(objectKey);
      throw error;
    }
  }

  private assertGroupRecitation(
    file: Express.Multer.File | undefined,
  ): void {
    if (!file) throw new BadRequestException('An audio recitation is required');
    const mimeType = this.baseMimeType(file.mimetype);
    if (!GROUP_RECITATION_MIME_TYPES.has(mimeType)) {
      throw new UnsupportedMediaTypeException(
        'Recitation must be MP3, M4A/MP4, or OGG audio',
      );
    }
    if (file.size <= 0 || file.size > 15 * 1024 * 1024) {
      throw new BadRequestException('Recitation audio must not exceed 15 MB');
    }
    if (!this.matchesDeclaredAudioType(file.buffer, mimeType)) {
      throw new UnsupportedMediaTypeException(
        'File content does not match its declared audio type',
      );
    }
  }

  private assertDirectMessageAudio(
    file: Express.Multer.File | undefined,
  ): void {
    if (!file) throw new BadRequestException('A voice message is required');
    const mimeType = this.baseMimeType(file.mimetype);
    if (!DIRECT_MESSAGE_AUDIO_MIME_TYPES.has(mimeType)) {
      throw new UnsupportedMediaTypeException(
        'Voice message must be MP3, M4A/MP4, OGG, or WebM audio',
      );
    }
    if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
      throw new BadRequestException('Voice message must not exceed 10 MB');
    }
    if (!this.matchesDeclaredAudioType(file.buffer, mimeType)) {
      throw new UnsupportedMediaTypeException(
        'File content does not match its declared audio type',
      );
    }
  }

  private matchesDeclaredAudioType(buffer: Buffer, mimeType: string): boolean {
    if (mimeType === 'audio/ogg') {
      return buffer.length >= 4 && buffer.subarray(0, 4).toString('ascii') === 'OggS';
    }
    if (mimeType === 'audio/mp4' || mimeType === 'audio/x-m4a') {
      return buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp';
    }
    if (mimeType === 'audio/mpeg') {
      return (
        (buffer.length >= 3 && buffer.subarray(0, 3).toString('ascii') === 'ID3') ||
        (buffer.length >= 2 && buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0)
      );
    }
    if (mimeType === 'audio/webm') {
      return (
        buffer.length >= 4 &&
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );
    }
    return false;
  }

  private assertMemberStatusMedia(
    file: Express.Multer.File | undefined,
  ): 'IMAGE' | 'VIDEO' {
    if (!file) throw new BadRequestException('A story photo or video is required');
    if (file.size <= 0 || file.size > 25 * 1024 * 1024) {
      throw new BadRequestException('Story media must not exceed 25 MB');
    }

    const mimeType = this.baseMimeType(file.mimetype);
    if (MEMBER_STATUS_IMAGE_MIME_TYPES.has(mimeType)) {
      if (!this.matchesDeclaredImageType(file.buffer, mimeType)) {
        throw new UnsupportedMediaTypeException(
          'File content does not match its declared image type',
        );
      }
      return 'IMAGE';
    }

    if (MEMBER_STATUS_VIDEO_MIME_TYPES.has(mimeType)) {
      if (!this.matchesDeclaredVideoType(file.buffer, mimeType)) {
        throw new UnsupportedMediaTypeException(
          'File content does not match its declared video type',
        );
      }
      return 'VIDEO';
    }

    throw new UnsupportedMediaTypeException(
      'Story media must be JPEG, PNG, WebP, MP4, MOV, or WebM',
    );
  }

  private matchesDeclaredVideoType(buffer: Buffer, mimeType: string): boolean {
    if (mimeType === 'video/mp4' || mimeType === 'video/quicktime') {
      return buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp';
    }
    if (mimeType === 'video/webm') {
      return (
        buffer.length >= 4 &&
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );
    }
    return false;
  }

  private assertProfileAvatar(file: Express.Multer.File | undefined): void {
    if (!file) throw new BadRequestException('An avatar image is required');
    const mimeType = this.baseMimeType(file.mimetype);
    if (!PROFILE_AVATAR_MIME_TYPES.has(mimeType)) {
      throw new UnsupportedMediaTypeException(
        'Profile avatar must be JPEG, PNG, or WebP',
      );
    }
    if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
      throw new BadRequestException('Profile avatar must not exceed 5 MB');
    }
    if (!this.matchesDeclaredImageType(file.buffer, mimeType)) {
      throw new UnsupportedMediaTypeException(
        'File content does not match its declared image type',
      );
    }
  }

  private matchesDeclaredImageType(buffer: Buffer, mimeType: string): boolean {
    if (mimeType === 'image/jpeg') {
      return (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
      );
    }
    if (mimeType === 'image/png') {
      return (
        buffer.length >= 8 &&
        buffer.subarray(0, 8).equals(
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        )
      );
    }
    if (mimeType === 'image/webp') {
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    return false;
  }

  private isProfileAvatar(metadata: unknown): boolean {
    if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
      return false;
    }
    return (metadata as Record<string, unknown>).purpose === 'PROFILE_AVATAR';
  }

  private publicRecord(record: {
    id: string;
    publicId: string;
    visibility: string;
    status: string;
    originalName: string;
    mimeType: string;
    sizeBytes: bigint;
    uploadedAt: Date;
  }) {
    return {
      id: record.id,
      publicId: record.publicId,
      visibility: record.visibility,
      status: record.status,
      originalName: record.originalName,
      mimeType: record.mimeType,
      sizeBytes: record.sizeBytes.toString(),
      uploadedAt: record.uploadedAt,
    };
  }

  private baseMimeType(value: string): string {
    return value.split(';', 1)[0]?.trim().toLowerCase() ?? value.toLowerCase();
  }

  private storageRoot(): string {
    return (
      this.config.get<string>('LOCAL_STORAGE_PATH') ??
      join(process.cwd(), 'storage')
    );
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
