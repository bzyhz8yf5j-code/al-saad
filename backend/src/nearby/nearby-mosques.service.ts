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
  ) {}

  async recent(viewerId: string, rawLimit?: string) {
    const limit = this.limit(rawLimit, 40, 100);
    const rows = await this.prisma.mosqueLocation.findMany({
      where: { status: 'ACTIVE' },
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

    const latitudeDelta = radiusKm / 111.32;
    const longitudeScale = Math.max(
      0.15,
      Math.cos((latitude * Math.PI) / 180),
    );
    const longitudeDelta = radiusKm / (111.32 * longitudeScale);

    const candidates = await this.prisma.mosqueLocation.findMany({
      where: {
        status: 'ACTIVE',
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

  async create(userId: string, dto: CreateMosqueLocationDto) {
    await this.assertCreateAllowed(userId);
    const name = dto.name.trim().replace(/\s+/g, ' ');
    const city = dto.city?.trim().replace(/\s+/g, ' ') || null;
    const address = dto.address?.trim().replace(/\s+/g, ' ') || null;
    const notes = dto.notes?.trim() || null;
    const countryCode = (dto.countryCode ?? 'IQ').trim().toUpperCase();

    const duplicate = await this.prisma.mosqueLocation.findFirst({
      where: {
        status: 'ACTIVE',
        latitude: { gte: dto.latitude - 0.00045, lte: dto.latitude + 0.00045 },
        longitude: { gte: dto.longitude - 0.00045, lte: dto.longitude + 0.00045 },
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

    const row = await this.prisma.mosqueLocation.create({
      data: {
        publicId: this.publicId(),
        submittedById: userId,
        name,
        address,
        city,
        countryCode,
        latitude: dto.latitude,
        longitude: dto.longitude,
        notes,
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
        countryCode,
        city,
      },
    });

    return this.safeRow(row, userId);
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

  private async assertCreateAllowed(userId: string) {
    const since = new Date(Date.now() - 24 * 60 * 60_000);
    const count = await this.prisma.mosqueLocation.count({
      where: { submittedById: userId, createdAt: { gte: since } },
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
