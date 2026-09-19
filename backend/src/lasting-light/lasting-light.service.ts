import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { MediaService } from '../media/media.service';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateMemorialDto } from './dto/create-memorial.dto';
import type { UpdateMemorialDto } from './dto/update-memorial.dto';

type MemorialRow = {
  id: string;
  publicId: string;
  ownerId: string;
  fullName: string;
  deathDate: Date | null;
  relationship: string | null;
  city: string | null;
  biography: string | null;
  photoFileId: string | null;
  status: 'ACTIVE' | 'HIDDEN';
  createdAt: Date;
  updatedAt: Date;
  fatihaReads: Array<{ userId: string }>;
  _count: { fatihaReads: number };
};

@Injectable()
export class LastingLightService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly media: MediaService,
  ) {}

  async create(ownerId: string, dto: CreateMemorialDto) {
    await this.assertCreateAllowed(ownerId);
    const deathDate = dto.deathDate ? new Date(dto.deathDate) : null;
    if (deathDate && deathDate.getTime() > Date.now()) {
      throw new BadRequestException('Death date cannot be in the future');
    }
    const photo = dto.photoPublicId
      ? await this.resolveOwnedPhoto(ownerId, dto.photoPublicId)
      : null;

    const memorial = await this.prisma.memorialProfile.create({
      data: {
        publicId: this.publicId(),
        ownerId,
        fullName: dto.fullName.trim(),
        deathDate,
        relationship: this.nullableTrim(dto.relationship),
        city: this.nullableTrim(dto.city),
        biography: this.nullableTrim(dto.biography),
        photoFileId: photo?.id ?? null,
      },
      select: this.rowSelect(ownerId),
    });

    await this.audit.write({
      actorId: ownerId,
      module: 'LASTING_LIGHT',
      action: 'MEMORIAL_CREATED',
      entityType: 'MemorialProfile',
      entityId: memorial.id,
      metadata: {
        memorialPublicId: memorial.publicId,
        hasPhoto: Boolean(photo),
      },
    });

    return this.safeRow(memorial, ownerId, photo?.publicId ?? null);
  }

  async update(
    ownerId: string,
    memorialPublicId: string,
    dto: UpdateMemorialDto,
  ) {
    const memorial = await this.prisma.memorialProfile.findFirst({
      where: { publicId: memorialPublicId, ownerId },
      select: {
        id: true,
        publicId: true,
        fullName: true,
        deathDate: true,
        relationship: true,
        city: true,
        biography: true,
        photoFileId: true,
      },
    });
    if (!memorial) throw new NotFoundException('Memorial not found');

    const deathDate =
      dto.deathDate === undefined
        ? undefined
        : dto.deathDate === null
          ? null
          : new Date(dto.deathDate);
    if (deathDate instanceof Date && deathDate.getTime() > Date.now()) {
      throw new BadRequestException('Death date cannot be in the future');
    }
    const photo = dto.photoPublicId
      ? await this.resolveOwnedPhoto(ownerId, dto.photoPublicId)
      : undefined;

    const updated = await this.prisma.memorialProfile.update({
      where: { id: memorial.id },
      data: {
        fullName:
          dto.fullName !== undefined ? dto.fullName.trim() : undefined,
        deathDate,
        relationship:
          dto.relationship !== undefined
            ? this.nullableTrim(dto.relationship)
            : undefined,
        city:
          dto.city !== undefined ? this.nullableTrim(dto.city) : undefined,
        biography:
          dto.biography !== undefined
            ? this.nullableTrim(dto.biography)
            : undefined,
        photoFileId: photo?.id,
      },
      select: this.rowSelect(ownerId),
    });

    await this.audit.write({
      actorId: ownerId,
      module: 'LASTING_LIGHT',
      action: 'MEMORIAL_UPDATED',
      entityType: 'MemorialProfile',
      entityId: memorial.id,
      metadata: {
        memorialPublicId,
        changedFields: Object.keys(dto),
        replacedPhoto: Boolean(photo),
      },
    });

    const [safe] = await this.safeRows([updated], ownerId);
    return safe;
  }

  async delete(ownerId: string, memorialPublicId: string) {
    const memorial = await this.prisma.memorialProfile.findFirst({
      where: { publicId: memorialPublicId, ownerId },
      select: { id: true, publicId: true },
    });
    if (!memorial) throw new NotFoundException('Memorial not found');

    await this.prisma.memorialProfile.delete({ where: { id: memorial.id } });
    await this.audit.write({
      actorId: ownerId,
      module: 'LASTING_LIGHT',
      action: 'MEMORIAL_DELETED',
      entityType: 'MemorialProfile',
      entityId: memorial.id,
      metadata: { memorialPublicId },
    });
    return { deleted: true };
  }

  async listFeed(viewerId: string) {
    const memorials = await this.prisma.memorialProfile.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
      take: 60,
      select: this.rowSelect(viewerId),
    });
    return this.safeRows(memorials, viewerId);
  }

  async listMine(ownerId: string) {
    const memorials = await this.prisma.memorialProfile.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: this.rowSelect(ownerId),
    });
    return this.safeRows(memorials, ownerId);
  }

  async readPhoto(viewerId: string, memorialPublicId: string) {
    const memorial = await this.prisma.memorialProfile.findFirst({
      where: {
        publicId: memorialPublicId,
        OR: [{ status: 'ACTIVE' }, { ownerId: viewerId }],
      },
      select: { photoFileId: true },
    });
    if (!memorial?.photoFileId) {
      throw new NotFoundException('Memorial photo not found');
    }

    const photo = await this.prisma.storedFile.findFirst({
      where: {
        id: memorial.photoFileId,
        status: 'READY',
        deletedAt: null,
        visibility: 'PROTECTED',
        mimeType: { in: ['image/jpeg', 'image/png', 'image/webp'] },
      },
      select: { id: true },
    });
    if (!photo) throw new NotFoundException('Memorial photo not found');
    return this.media.readStoredFile(photo.id);
  }

  async readFatiha(userId: string, memorialPublicId: string) {
    const memorial = await this.prisma.memorialProfile.findFirst({
      where: { publicId: memorialPublicId, status: 'ACTIVE' },
      select: { id: true, publicId: true },
    });
    if (!memorial) throw new NotFoundException('Memorial not found');

    const existing = await this.prisma.memorialFatiha.findUnique({
      where: {
        memorialId_userId: {
          memorialId: memorial.id,
          userId,
        },
      },
      select: { memorialId: true },
    });

    if (!existing) {
      await this.prisma.memorialFatiha.create({
        data: { memorialId: memorial.id, userId },
      });
      await this.audit.write({
        actorId: userId,
        module: 'LASTING_LIGHT',
        action: 'FATIHA_READ',
        entityType: 'MemorialProfile',
        entityId: memorial.id,
        metadata: { memorialPublicId: memorial.publicId },
      });
    }

    const fatihaCount = await this.prisma.memorialFatiha.count({
      where: { memorialId: memorial.id },
    });
    return { read: true, duplicate: Boolean(existing), fatihaCount };
  }

  async updateStatus(
    ownerId: string,
    memorialPublicId: string,
    status: 'ACTIVE' | 'HIDDEN',
  ) {
    const memorial = await this.prisma.memorialProfile.findFirst({
      where: { publicId: memorialPublicId, ownerId },
      select: { id: true, publicId: true, status: true },
    });
    if (!memorial) throw new NotFoundException('Memorial not found');
    if (memorial.status === status) {
      const current = await this.prisma.memorialProfile.findUnique({
        where: { id: memorial.id },
        select: this.rowSelect(ownerId),
      });
      if (!current) throw new NotFoundException('Memorial not found');
      const [safe] = await this.safeRows([current], ownerId);
      return safe;
    }

    const updated = await this.prisma.memorialProfile.update({
      where: { id: memorial.id },
      data: { status },
      select: this.rowSelect(ownerId),
    });
    await this.audit.write({
      actorId: ownerId,
      module: 'LASTING_LIGHT',
      action: 'MEMORIAL_STATUS_UPDATED',
      entityType: 'MemorialProfile',
      entityId: memorial.id,
      oldValues: { status: memorial.status },
      newValues: { status },
      metadata: { memorialPublicId: memorial.publicId },
    });
    const [safe] = await this.safeRows([updated], ownerId);
    return safe;
  }

  private async safeRows(rows: MemorialRow[], viewerId: string) {
    const photoIds = rows
      .map((row) => row.photoFileId)
      .filter((value): value is string => Boolean(value));
    const photos = photoIds.length
      ? await this.prisma.storedFile.findMany({
          where: {
            id: { in: photoIds },
            status: 'READY',
            deletedAt: null,
            visibility: 'PROTECTED',
          },
          select: { id: true, publicId: true },
        })
      : [];
    const photoMap = new Map(photos.map((photo) => [photo.id, photo.publicId]));
    return rows.map((row) =>
      this.safeRow(
        row,
        viewerId,
        row.photoFileId ? photoMap.get(row.photoFileId) ?? null : null,
      ),
    );
  }

  private safeRow(
    memorial: MemorialRow,
    viewerId: string,
    photoPublicId: string | null,
  ) {
    return {
      publicId: memorial.publicId,
      ownedByViewer: memorial.ownerId === viewerId,
      fullName: memorial.fullName,
      deathDate: memorial.deathDate,
      relationship: memorial.relationship,
      city: memorial.city,
      biography: memorial.biography,
      photoPublicId,
      status: memorial.status,
      fatihaRead: memorial.fatihaReads.length > 0,
      fatihaCount: memorial._count.fatihaReads,
      createdAt: memorial.createdAt,
      updatedAt: memorial.updatedAt,
    };
  }

  private rowSelect(viewerId: string) {
    return {
      id: true,
      publicId: true,
      ownerId: true,
      fullName: true,
      deathDate: true,
      relationship: true,
      city: true,
      biography: true,
      photoFileId: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      fatihaReads: {
        where: { userId: viewerId },
        select: { userId: true },
        take: 1,
      },
      _count: { select: { fatihaReads: true } },
    } as const;
  }

  private async resolveOwnedPhoto(ownerId: string, publicId: string) {
    const photo = await this.prisma.storedFile.findFirst({
      where: {
        publicId,
        ownerId,
        status: 'READY',
        deletedAt: null,
        visibility: 'PROTECTED',
        mimeType: { in: ['image/jpeg', 'image/png', 'image/webp'] },
        sizeBytes: { lte: BigInt(5 * 1024 * 1024) },
      },
      select: { id: true, publicId: true },
    });
    if (!photo) {
      throw new BadRequestException('Memorial photo must be your protected JPEG, PNG, or WebP image under 5 MB');
    }
    return photo;
  }

  private async assertCreateAllowed(ownerId: string) {
    const since = new Date(Date.now() - 24 * 60 * 60_000);
    const count = await this.prisma.memorialProfile.count({
      where: { ownerId, createdAt: { gte: since } },
    });
    if (count >= 10) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: 'MEMORIAL_DAILY_LIMIT',
          message: 'Daily memorial creation limit reached',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private nullableTrim(value?: string): string | null {
    const clean = value?.trim();
    return clean ? clean : null;
  }

  private publicId(): string {
    return `mem_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
