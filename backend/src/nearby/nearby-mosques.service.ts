import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateMosqueLocationDto } from './dto/create-mosque-location.dto';
import type { DirectoryMosqueDto } from './dto/directory-mosque.dto';
import type { UpdateMosqueLocationDto } from './dto/update-mosque-location.dto';
import {
  type DirectoryMosque,
  OsmMosqueDirectoryService,
} from './osm-mosque-directory.service';

type MosqueRow = {
  id: string;
  publicId: string;
  submittedById: string;
  name: string;
  address: string | null;
  city: string | null;
  countryCode: string;
  latitude: number;
  longitude: number;
  notes: string | null;
  status: string;
  source: string;
  sourceRef: string | null;
  createdAt: Date;
  updatedAt: Date;
  confirmations: Array<{ userId: string }>;
  _count: { confirmations: number };
};

@Injectable()
export class NearbyMosquesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly directory: OsmMosqueDirectoryService,
  ) {}

  async recent(viewerId: string, rawLimit?: string) {
    const limit = this.limit(rawLimit, 40, 100);
    const rows = await this.prisma.mosqueLocation.findMany({
      where: { status: 'ACTIVE', source: 'SAAD' },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: this.rowSelect(viewerId),
    });
    return rows.map((row) => this.safeRow(row, viewerId));
  }

  async nearby(
    viewerId: string,
    rawLatitude?: string,
    rawLongitude?: string,
    rawRadiusKm?: string,
    rawLimit?: string,
  ) {
    const latitude = this.coordinate(rawLatitude, -90, 90, 'latitude');
    const longitude = this.coordinate(rawLongitude, -180, 180, 'longitude');
    const radiusKm = this.numberInRange(rawRadiusKm, 20, 1, 50, 'radiusKm');
    const limit = this.limit(rawLimit, 50, 100);
    const candidates = await this.localCandidates(
      viewerId,
      latitude,
      longitude,
      radiusKm,
      'SAAD',
    );

    return candidates
      .map((row) => ({
        ...this.safeRow(row, viewerId),
        distanceKm: this.distanceKm(
          latitude,
          longitude,
          row.latitude,
          row.longitude,
        ),
      }))
      .filter((row) => row.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, limit);
  }

  async discoverDirectory(
    viewerId: string,
    rawLatitude?: string,
    rawLongitude?: string,
    rawRadiusKm?: string,
    rawLimit?: string,
  ) {
    const latitude = this.coordinate(rawLatitude, -90, 90, 'latitude');
    const longitude = this.coordinate(rawLongitude, -180, 180, 'longitude');
    const radiusKm = this.numberInRange(rawRadiusKm, 12, 1, 25, 'radiusKm');
    const limit = this.limit(rawLimit, 60, 80);
    const result = await this.directory.discover(
      latitude,
      longitude,
      radiusKm,
      Math.min(120, limit * 2),
    );
    const sourceRefs = result.items.map((item) => item.sourceRef);
    const overrides = sourceRefs.length
      ? await this.prisma.mosqueLocation.findMany({
          where: {
            source: 'OPENSTREETMAP',
            sourceRef: { in: sourceRefs },
          },
          select: this.rowSelect(viewerId),
        })
      : [];
    const bySourceRef = new Map(
      overrides
        .filter((row) => row.sourceRef)
        .map((row) => [row.sourceRef as string, row]),
    );

    const items = result.items
      .flatMap((item) => {
        const override = bySourceRef.get(item.sourceRef);
        if (!override) return [item];
        if (override.status !== 'ACTIVE') return [];
        return [
          this.applyDirectoryOverride(
            item,
            override,
            viewerId,
            latitude,
            longitude,
          ),
        ];
      })
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0))
      .slice(0, limit);

    return {
      items,
      unavailable: result.unavailable,
      source: 'OPENSTREETMAP',
      fetchedAt: new Date().toISOString(),
    };
  }

  async create(userId: string, dto: CreateMosqueLocationDto) {
    await this.assertCreateAllowed(userId);
    const values = this.normalizedValues(dto);
    await this.assertNoNearbyDuplicate(dto.latitude, dto.longitude);

    const row = await this.prisma.mosqueLocation.create({
      data: {
        publicId: this.publicId(),
        submittedById: userId,
        ...values,
        latitude: dto.latitude,
        longitude: dto.longitude,
        source: 'SAAD',
      },
      select: this.rowSelect(userId),
    });

    await this.audit.write({
      actorId: userId,
      module: 'NEARBY',
      action: 'MOSQUE_LOCATION_SUBMITTED',
      entityType: 'MosqueLocation',
      entityId: row.id,
      metadata: {
        mosquePublicId: row.publicId,
        countryCode: row.countryCode,
        city: row.city,
        source: row.source,
      },
    });

    return this.safeRow(row, userId);
  }

  async overrideDirectory(userId: string, dto: DirectoryMosqueDto) {
    return this.saveDirectoryOverride(userId, dto, 'ACTIVE');
  }

  async hideDirectory(userId: string, dto: DirectoryMosqueDto) {
    const row = await this.saveDirectoryOverride(userId, dto, 'ARCHIVED');
    return { archived: true, publicId: row.publicId, sourceRef: row.sourceRef };
  }

  async update(
    actorId: string,
    mosquePublicId: string,
    dto: UpdateMosqueLocationDto,
  ) {
    const existing = await this.prisma.mosqueLocation.findUnique({
      where: { publicId: mosquePublicId },
      select: this.rowSelect(actorId),
    });
    if (!existing) throw new NotFoundException('Mosque location not found');

    const data = {
      ...(dto.name !== undefined ? { name: this.requiredText(dto.name, 'name') } : {}),
      ...(dto.address !== undefined ? { address: this.optionalText(dto.address) } : {}),
      ...(dto.city !== undefined ? { city: this.optionalText(dto.city) } : {}),
      ...(dto.countryCode !== undefined
        ? { countryCode: dto.countryCode.trim().toUpperCase() }
        : {}),
      ...(dto.latitude !== undefined ? { latitude: dto.latitude } : {}),
      ...(dto.longitude !== undefined ? { longitude: dto.longitude } : {}),
      ...(dto.notes !== undefined ? { notes: this.optionalText(dto.notes, false) } : {}),
    };
    if (!Object.keys(data).length) {
      throw new BadRequestException('No mosque fields were supplied');
    }

    const nextLatitude = dto.latitude ?? existing.latitude;
    const nextLongitude = dto.longitude ?? existing.longitude;
    if (existing.source === 'SAAD') {
      await this.assertNoNearbyDuplicate(nextLatitude, nextLongitude, existing.id);
    }

    const updated = await this.prisma.mosqueLocation.update({
      where: { id: existing.id },
      data,
      select: this.rowSelect(actorId),
    });
    await this.audit.write({
      actorId,
      module: 'NEARBY',
      action: 'MOSQUE_LOCATION_UPDATED',
      entityType: 'MosqueLocation',
      entityId: existing.id,
      oldValues: this.auditValues(existing),
      newValues: this.auditValues(updated),
      metadata: { mosquePublicId },
    });
    return this.safeRow(updated, actorId);
  }

  async archive(actorId: string, mosquePublicId: string) {
    const existing = await this.prisma.mosqueLocation.findUnique({
      where: { publicId: mosquePublicId },
      select: this.rowSelect(actorId),
    });
    if (!existing) throw new NotFoundException('Mosque location not found');
    if (existing.status !== 'ARCHIVED') {
      await this.prisma.mosqueLocation.update({
        where: { id: existing.id },
        data: { status: 'ARCHIVED' },
      });
      await this.audit.write({
        actorId,
        module: 'NEARBY',
        action: 'MOSQUE_LOCATION_ARCHIVED',
        entityType: 'MosqueLocation',
        entityId: existing.id,
        metadata: {
          mosquePublicId,
          source: existing.source,
          sourceRef: existing.sourceRef,
        },
      });
    }
    return { archived: true, publicId: mosquePublicId };
  }

  async confirm(userId: string, mosquePublicId: string) {
    const mosque = await this.prisma.mosqueLocation.findFirst({
      where: { publicId: mosquePublicId, status: 'ACTIVE' },
      select: { id: true, publicId: true, submittedById: true },
    });
    if (!mosque) throw new NotFoundException('Mosque location not found');
    if (mosque.submittedById === userId) {
      throw new BadRequestException('لا يمكنك تأكيد موقع أضفته بنفسك');
    }

    const existing = await this.prisma.mosqueLocationConfirmation.findUnique({
      where: { mosqueId_userId: { mosqueId: mosque.id, userId } },
      select: { mosqueId: true },
    });
    if (!existing) {
      await this.prisma.mosqueLocationConfirmation.create({
        data: { mosqueId: mosque.id, userId },
      });
      await this.audit.write({
        actorId: userId,
        module: 'NEARBY',
        action: 'MOSQUE_LOCATION_CONFIRMED',
        entityType: 'MosqueLocation',
        entityId: mosque.id,
        metadata: { mosquePublicId: mosque.publicId },
      });
    }

    const confirmationCount = await this.prisma.mosqueLocationConfirmation.count({
      where: { mosqueId: mosque.id },
    });
    return {
      confirmed: true,
      duplicate: Boolean(existing),
      confirmationCount,
      communityVerified: confirmationCount >= 3,
    };
  }

  private async saveDirectoryOverride(
    actorId: string,
    dto: DirectoryMosqueDto,
    status: 'ACTIVE' | 'ARCHIVED',
  ) {
    const values = this.normalizedValues(dto);
    const existing = await this.prisma.mosqueLocation.findFirst({
      where: { source: 'OPENSTREETMAP', sourceRef: dto.sourceRef },
      select: this.rowSelect(actorId),
    });
    const row = existing
      ? await this.prisma.mosqueLocation.update({
          where: { id: existing.id },
          data: {
            ...values,
            latitude: dto.latitude,
            longitude: dto.longitude,
            status,
          },
          select: this.rowSelect(actorId),
        })
      : await this.prisma.mosqueLocation.create({
          data: {
            publicId: this.publicId(),
            submittedById: actorId,
            ...values,
            latitude: dto.latitude,
            longitude: dto.longitude,
            source: 'OPENSTREETMAP',
            sourceRef: dto.sourceRef,
            status,
          },
          select: this.rowSelect(actorId),
        });

    await this.audit.write({
      actorId,
      module: 'NEARBY',
      action:
        status === 'ACTIVE'
          ? 'DIRECTORY_MOSQUE_OVERRIDDEN'
          : 'DIRECTORY_MOSQUE_HIDDEN',
      entityType: 'MosqueLocation',
      entityId: row.id,
      oldValues: existing ? this.auditValues(existing) : undefined,
      newValues: this.auditValues(row),
      metadata: { mosquePublicId: row.publicId, sourceRef: dto.sourceRef },
    });
    return this.safeRow(row, actorId);
  }

  private applyDirectoryOverride(
    item: DirectoryMosque,
    override: MosqueRow,
    viewerId: string,
    latitude: number,
    longitude: number,
  ) {
    return {
      ...item,
      ...this.safeRow(override, viewerId),
      source: 'OPENSTREETMAP' as const,
      sourceRef: item.sourceRef,
      sourceLabel: 'OpenStreetMap + السعد',
      managedBySaad: true as const,
      distanceKm: this.distanceKm(
        latitude,
        longitude,
        override.latitude,
        override.longitude,
      ),
    };
  }

  private async localCandidates(
    viewerId: string,
    latitude: number,
    longitude: number,
    radiusKm: number,
    source: 'SAAD' | 'OPENSTREETMAP',
  ) {
    const latitudeDelta = radiusKm / 111.32;
    const longitudeScale = Math.max(
      0.15,
      Math.cos((latitude * Math.PI) / 180),
    );
    const longitudeDelta = radiusKm / (111.32 * longitudeScale);
    return this.prisma.mosqueLocation.findMany({
      where: {
        status: 'ACTIVE',
        source,
        latitude: { gte: latitude - latitudeDelta, lte: latitude + latitudeDelta },
        longitude: {
          gte: longitude - longitudeDelta,
          lte: longitude + longitudeDelta,
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 250,
      select: this.rowSelect(viewerId),
    });
  }

  private rowSelect(viewerId: string) {
    return {
      id: true,
      publicId: true,
      submittedById: true,
      name: true,
      address: true,
      city: true,
      countryCode: true,
      latitude: true,
      longitude: true,
      notes: true,
      status: true,
      source: true,
      sourceRef: true,
      createdAt: true,
      updatedAt: true,
      confirmations: {
        where: { userId: viewerId },
        select: { userId: true },
        take: 1,
      },
      _count: { select: { confirmations: true } },
    } as const;
  }

  private safeRow(row: MosqueRow, viewerId: string) {
    return {
      publicId: row.publicId,
      source: row.source as 'SAAD' | 'OPENSTREETMAP',
      sourceRef: row.sourceRef,
      sourceLabel:
        row.source === 'OPENSTREETMAP' ? 'OpenStreetMap + السعد' : 'مجتمع السعد',
      managedBySaad: row.source === 'OPENSTREETMAP',
      name: row.name,
      address: row.address,
      city: row.city,
      countryCode: row.countryCode,
      latitude: row.latitude,
      longitude: row.longitude,
      notes: row.notes,
      ownedByViewer: row.submittedById === viewerId,
      confirmedByViewer: row.confirmations.length > 0,
      confirmationCount: row._count.confirmations,
      communityVerified: row._count.confirmations >= 3,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private normalizedValues(dto: {
    name: string;
    address?: string;
    city?: string;
    countryCode?: string;
    notes?: string;
  }) {
    return {
      name: this.requiredText(dto.name, 'name'),
      address: this.optionalText(dto.address),
      city: this.optionalText(dto.city),
      countryCode: (dto.countryCode ?? 'IQ').trim().toUpperCase(),
      notes: this.optionalText(dto.notes, false),
    };
  }

  private requiredText(value: string, label: string) {
    const normalized = value.trim().replace(/\s+/g, ' ');
    if (!normalized) throw new BadRequestException(`${label} is required`);
    return normalized;
  }

  private optionalText(value?: string, singleLine = true) {
    const normalized = singleLine
      ? value?.trim().replace(/\s+/g, ' ')
      : value?.trim();
    return normalized || null;
  }

  private auditValues(row: MosqueRow) {
    return {
      publicId: row.publicId,
      source: row.source,
      sourceRef: row.sourceRef,
      name: row.name,
      address: row.address,
      city: row.city,
      countryCode: row.countryCode,
      latitude: row.latitude,
      longitude: row.longitude,
      notes: row.notes,
      status: row.status,
    };
  }

  private async assertNoNearbyDuplicate(
    latitude: number,
    longitude: number,
    excludeId?: string,
  ) {
    const duplicate = await this.prisma.mosqueLocation.findFirst({
      where: {
        status: 'ACTIVE',
        source: 'SAAD',
        ...(excludeId ? { id: { not: excludeId } } : {}),
        latitude: { gte: latitude - 0.00045, lte: latitude + 0.00045 },
        longitude: { gte: longitude - 0.00045, lte: longitude + 0.00045 },
      },
      select: { publicId: true, name: true },
    });
    if (duplicate) {
      throw new ConflictException({
        code: 'MOSQUE_LOCATION_NEAR_DUPLICATE',
        message: 'يوجد مسجد مسجل قريب جداً من هذا الموقع',
        mosque: duplicate,
      });
    }
  }

  private async assertCreateAllowed(userId: string) {
    const since = new Date(Date.now() - 24 * 60 * 60_000);
    const count = await this.prisma.mosqueLocation.count({
      where: {
        submittedById: userId,
        source: 'SAAD',
        createdAt: { gte: since },
      },
    });
    if (count >= 5) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: 'MOSQUE_LOCATION_DAILY_LIMIT',
          message: 'وصلت إلى الحد اليومي لإضافة مواقع المساجد',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private coordinate(
    raw: string | undefined,
    min: number,
    max: number,
    label: string,
  ) {
    if (!raw?.trim()) throw new BadRequestException(`${label} is required`);
    const value = Number(raw);
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new BadRequestException(`${label} is invalid`);
    }
    return value;
  }

  private numberInRange(
    raw: string | undefined,
    fallback: number,
    min: number,
    max: number,
    label: string,
  ) {
    if (!raw?.trim()) return fallback;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new BadRequestException(`${label} is invalid`);
    }
    return value;
  }

  private limit(raw: string | undefined, fallback: number, max: number) {
    const value = this.numberInRange(raw, fallback, 1, max, 'limit');
    return Math.floor(value);
  }

  private distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
    const radians = (value: number) => (value * Math.PI) / 180;
    const dLat = radians(lat2 - lat1);
    const dLon = radians(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(radians(lat1)) *
        Math.cos(radians(lat2)) *
        Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  private publicId() {
    return `msq_${randomBytes(8).toString('hex')}`;
  }
}
