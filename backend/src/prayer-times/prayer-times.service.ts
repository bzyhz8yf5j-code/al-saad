import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PolarCircleResolution,
  PrayerTimes,
  SunnahTimes,
} from 'adhan';
import { createHash } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client';
import type { PrayerSetting } from '../../generated/prisma/client';
import type {
  PrayerAlertKind,
  PrayerCalculationMethod,
  PrayerName,
} from '../../generated/prisma/enums';
import { AuditService } from '../audit/audit.service';
import { NotificationDeliveryService } from '../notifications/notification-delivery.service';
import { PrismaService } from '../prisma/prisma.service';
import { PrayerScheduleQueryDto } from './dto/prayer-schedule-query.dto';
import { UpdatePrayerSettingsDto } from './dto/update-prayer-settings.dto';

const CALCULATION_VERSION = 'adhan-js@4.4.4/iraq-egyptian-v1';
const CACHE_DAYS = 14;

type CityDefinition = {
  nameAr: string;
  nameEn: string;
  latitude: number;
  longitude: number;
  timezone: string;
};

const IRAQ_CITIES: CityDefinition[] = [
  { nameAr: 'بغداد', nameEn: 'Baghdad', latitude: 33.315241, longitude: 44.366067, timezone: 'Asia/Baghdad' },
  { nameAr: 'الرمادي', nameEn: 'Ramadi', latitude: 33.425126, longitude: 43.29958, timezone: 'Asia/Baghdad' },
  { nameAr: 'الفلوجة', nameEn: 'Fallujah', latitude: 33.349159, longitude: 43.784199, timezone: 'Asia/Baghdad' },
  { nameAr: 'الموصل', nameEn: 'Mosul', latitude: 36.34561, longitude: 43.157478, timezone: 'Asia/Baghdad' },
  { nameAr: 'أربيل', nameEn: 'Erbil', latitude: 36.191113, longitude: 44.009167, timezone: 'Asia/Baghdad' },
  { nameAr: 'كركوك', nameEn: 'Kirkuk', latitude: 35.468056, longitude: 44.392223, timezone: 'Asia/Baghdad' },
  { nameAr: 'النجف', nameEn: 'Najaf', latitude: 31.99959, longitude: 44.32667, timezone: 'Asia/Baghdad' },
  { nameAr: 'كربلاء', nameEn: 'Karbala', latitude: 32.616028, longitude: 44.02488, timezone: 'Asia/Baghdad' },
  { nameAr: 'البصرة', nameEn: 'Basra', latitude: 30.50852, longitude: 47.7804, timezone: 'Asia/Baghdad' },
  { nameAr: 'السليمانية', nameEn: 'Sulaymaniyah', latitude: 35.561333, longitude: 45.430859, timezone: 'Asia/Baghdad' },
  { nameAr: 'الناصرية', nameEn: 'Nasiriyah', latitude: 31.043894, longitude: 46.257607, timezone: 'Asia/Baghdad' },
  { nameAr: 'الحلة', nameEn: 'Hillah', latitude: 32.472138, longitude: 44.421722, timezone: 'Asia/Baghdad' },
];

const PRAYER_LABELS: Record<PrayerName, string> = {
  FAJR: 'الفجر',
  SUNRISE: 'الشروق',
  DHUHR: 'الظهر',
  ASR: 'العصر',
  MAGHRIB: 'المغرب',
  ISHA: 'العشاء',
  NIGHT_PRAYER: 'قيام الليل',
};

type ScheduleTime = {
  iso: string;
  local: string;
};

type DaySchedule = {
  date: string;
  timezone: string;
  calculationMethod: PrayerCalculationMethod;
  calculationVersion: string;
  times: Record<PrayerName, ScheduleTime>;
};

@Injectable()
export class PrayerTimesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notificationDelivery: NotificationDeliveryService,
  ) {}

  cities() {
    return IRAQ_CITIES.map((city) => ({
      nameAr: city.nameAr,
      nameEn: city.nameEn,
      countryCode: 'IQ',
      latitude: city.latitude,
      longitude: city.longitude,
      timezone: city.timezone,
    }));
  }

  async settings(userId: string) {
    const setting = await this.settingRecord(userId);
    return this.publicSetting(setting);
  }

  async updateSettings(userId: string, dto: UpdatePrayerSettingsDto) {
    const current = await this.settingRecord(userId);
    const locationMode = dto.locationMode ?? current.locationMode;
    const city = this.nullableTrim(dto.city) ?? current.city;
    const countryCode = dto.countryCode?.trim().toUpperCase() ?? current.countryCode;
    const timezone = dto.timezone?.trim() ?? current.timezone;
    this.assertTimezone(timezone);

    let latitude = dto.latitude ?? this.decimalNumber(current.latitude);
    let longitude = dto.longitude ?? this.decimalNumber(current.longitude);
    let locationConsentAt = current.locationConsentAt;

    if ((dto.latitude === null) !== (dto.longitude === null)) {
      throw new BadRequestException('Latitude and longitude must be provided together');
    }

    if (locationMode === 'CITY') {
      const matched = city ? this.findCity(city) : undefined;
      if (matched && dto.latitude === undefined && dto.longitude === undefined) {
        latitude = matched.latitude;
        longitude = matched.longitude;
      }
      if (latitude === null || longitude === null) {
        throw new BadRequestException('A supported city or coordinates are required');
      }
      locationConsentAt = null;
    } else {
      if (dto.locationConsent === false) {
        throw new BadRequestException('Device location cannot be used without consent');
      }
      if (!locationConsentAt && dto.locationConsent !== true) {
        throw new BadRequestException('Device location requires explicit consent');
      }
      if (latitude === null || longitude === null) {
        throw new BadRequestException('Device coordinates are required');
      }
      if (dto.locationConsent === true) locationConsentAt = new Date();
    }

    const updated = await this.prisma.prayerSetting.update({
      where: { userId },
      data: {
        locationMode,
        city,
        countryCode,
        latitude,
        longitude,
        timezone,
        locationConsentAt,
        calculationMethod: dto.calculationMethod,
        madhab: dto.madhab,
        alertMode: dto.alertMode,
        minutesBefore: dto.minutesBefore,
        soundMode: dto.soundMode,
        respectQuietHours: dto.respectQuietHours,
        fajrEnabled: dto.fajrEnabled,
        dhuhrEnabled: dto.dhuhrEnabled,
        asrEnabled: dto.asrEnabled,
        maghribEnabled: dto.maghribEnabled,
        ishaEnabled: dto.ishaEnabled,
        sunriseEnabled: dto.sunriseEnabled,
        nightPrayerEnabled: dto.nightPrayerEnabled,
        calculationVersion: CALCULATION_VERSION,
      },
    });

    await this.prisma.$transaction([
      this.prisma.prayerScheduleCache.deleteMany({ where: { userId } }),
      this.prisma.prayerAlertDelivery.deleteMany({
        where: { userId, status: { in: ['SCHEDULED', 'FAILED'] } },
      }),
    ]);

    await this.audit.write({
      actorId: userId,
      module: 'PRAYER_TIMES',
      action: 'PRAYER_SETTINGS_UPDATED',
      entityType: 'PrayerSetting',
      entityId: updated.id,
      oldValues: this.auditSetting(current),
      newValues: this.auditSetting(updated),
    });

    return this.publicSetting(updated);
  }

  async schedule(userId: string, query: PrayerScheduleQueryDto) {
    const setting = await this.settingRecord(userId);
    const startDate = query.startDate ?? this.localDate(new Date(), setting.timezone);
    this.dateParts(startDate);
    const days = Math.min(Math.max(query.days ?? 7, 1), CACHE_DAYS);
    const schedules: DaySchedule[] = [];

    for (let offset = 0; offset < days; offset += 1) {
      const date = this.addDays(startDate, offset);
      schedules.push(await this.scheduleDay(setting, date));
    }

    await this.persistAlerts(setting, schedules);

    const now = new Date();
    const nextPrayer = schedules
      .flatMap((day) =>
        (Object.entries(day.times) as [PrayerName, ScheduleTime][]).map(
          ([prayer, time]) => ({ prayer, ...time, date: day.date }),
        ),
      )
      .filter((item) => new Date(item.iso) > now)
      .sort((left, right) => Date.parse(left.iso) - Date.parse(right.iso))[0] ?? null;

    return {
      settings: this.publicSetting(setting),
      generatedAt: now.toISOString(),
      offlineCacheUntil: this.addDays(startDate, days - 1),
      nextPrayer,
      days: schedules,
    };
  }

  async dispatchDue(limit = 50) {
    const due = await this.prisma.prayerAlertDelivery.findMany({
      where: { status: 'SCHEDULED', scheduledFor: { lte: new Date() } },
      orderBy: { scheduledFor: 'asc' },
      take: Math.min(Math.max(limit, 1), 100),
    });
    const result = { selected: due.length, enqueued: 0, skipped: 0, failed: 0 };

    for (const alert of due) {
      try {
        const setting = await this.prisma.prayerSetting.findUnique({
          where: { userId: alert.userId },
        });
        if (!setting || !this.prayerEnabled(setting, alert.prayer)) {
          await this.prisma.prayerAlertDelivery.update({
            where: { id: alert.id },
            data: { status: 'SKIPPED', failureReason: 'PRAYER_ALERT_DISABLED' },
          });
          result.skipped += 1;
          continue;
        }

        const label = PRAYER_LABELS[alert.prayer];
        const before = alert.alertKind === 'BEFORE';
        const enqueue = await this.notificationDelivery.enqueue({
          userId: alert.userId,
          type: 'REMINDER',
          priority: 'HIGH',
          title: before ? `اقترب موعد صلاة ${label}` : `حان وقت صلاة ${label}`,
          body: before
            ? `بقي نحو ${setting.minutesBefore} دقائق على صلاة ${label}.`
            : `دخل وقت صلاة ${label}. تقبّل الله طاعتكم.`,
          actionUrl: '/mihrab',
          actionData: {
            category: 'PRAYER',
            prayer: alert.prayer,
            prayerDate: alert.prayerDate.toISOString().slice(0, 10),
            bypassQuietHours: !setting.respectQuietHours,
          },
        });

        const deliveredAt = new Date();
        await this.prisma.prayerAlertDelivery.update({
          where: { id: alert.id },
          data: {
            status: enqueue.suppressed ? 'SKIPPED' : 'SENT',
            deliveredAt: enqueue.suppressed ? null : deliveredAt,
            failureReason: enqueue.suppressed ? enqueue.reason : null,
          },
        });
        if (enqueue.suppressed) result.skipped += 1;
        else result.enqueued += 1;
      } catch (error) {
        await this.prisma.prayerAlertDelivery.update({
          where: { id: alert.id },
          data: {
            status: 'FAILED',
            failureReason: this.errorMessage(error),
          },
        });
        result.failed += 1;
      }
    }

    return result;
  }

  private async settingRecord(userId: string): Promise<PrayerSetting> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) throw new NotFoundException('User not found');
    const baghdad = IRAQ_CITIES[0];
    return this.prisma.prayerSetting.upsert({
      where: { userId },
      create: {
        userId,
        city: baghdad.nameAr,
        countryCode: 'IQ',
        latitude: baghdad.latitude,
        longitude: baghdad.longitude,
        timezone: baghdad.timezone,
        calculationVersion: CALCULATION_VERSION,
      },
      update: {},
    });
  }

  private async scheduleDay(
    setting: PrayerSetting,
    dateString: string,
  ): Promise<DaySchedule> {
    const latitude = this.requiredCoordinate(setting.latitude, 'latitude');
    const longitude = this.requiredCoordinate(setting.longitude, 'longitude');
    const fingerprint = this.fingerprint(setting, dateString, latitude, longitude);
    const prayerDate = this.dateValue(dateString);
    const cached = await this.prisma.prayerScheduleCache.findUnique({
      where: { userId_prayerDate: { userId: setting.userId, prayerDate } },
    });

    if (
      cached &&
      cached.fingerprint === fingerprint &&
      cached.expiresAt > new Date()
    ) {
      return cached.schedule as unknown as DaySchedule;
    }

    const [year, month, day] = this.dateParts(dateString);
    const date = new Date(year, month - 1, day, 12, 0, 0);
    const coordinates = new Coordinates(latitude, longitude);
    const parameters = this.calculationParameters(setting.calculationMethod);
    parameters.madhab = setting.madhab === 'HANAFI' ? Madhab.Hanafi : Madhab.Shafi;
    parameters.highLatitudeRule = HighLatitudeRule.recommended(coordinates);
    parameters.polarCircleResolution = PolarCircleResolution.AqrabYaum;

    const calculated = new PrayerTimes(coordinates, date, parameters);
    const sunnah = new SunnahTimes(calculated);
    const raw: Record<PrayerName, Date> = {
      FAJR: calculated.fajr,
      SUNRISE: calculated.sunrise,
      DHUHR: calculated.dhuhr,
      ASR: calculated.asr,
      MAGHRIB: calculated.maghrib,
      ISHA: calculated.isha,
      NIGHT_PRAYER: sunnah.lastThirdOfTheNight,
    };
    const times = Object.fromEntries(
      (Object.entries(raw) as [PrayerName, Date][]).map(([prayer, time]) => {
        if (!(time instanceof Date) || Number.isNaN(time.getTime())) {
          throw new BadRequestException(`Unable to calculate ${prayer} for ${dateString}`);
        }
        return [
          prayer,
          { iso: time.toISOString(), local: this.formatTime(time, setting.timezone) },
        ];
      }),
    ) as Record<PrayerName, ScheduleTime>;

    const schedule: DaySchedule = {
      date: dateString,
      timezone: setting.timezone,
      calculationMethod: setting.calculationMethod,
      calculationVersion: CALCULATION_VERSION,
      times,
    };

    await this.prisma.prayerScheduleCache.upsert({
      where: { userId_prayerDate: { userId: setting.userId, prayerDate } },
      create: {
        userId: setting.userId,
        prayerDate,
        timezone: setting.timezone,
        latitude,
        longitude,
        calculationMethod: setting.calculationMethod,
        madhab: setting.madhab,
        calculationVersion: CALCULATION_VERSION,
        schedule: schedule as unknown as Prisma.InputJsonValue,
        fingerprint,
        expiresAt: new Date(Date.now() + 36 * 60 * 60_000),
      },
      update: {
        timezone: setting.timezone,
        latitude,
        longitude,
        calculationMethod: setting.calculationMethod,
        madhab: setting.madhab,
        calculationVersion: CALCULATION_VERSION,
        schedule: schedule as unknown as Prisma.InputJsonValue,
        fingerprint,
        generatedAt: new Date(),
        expiresAt: new Date(Date.now() + 36 * 60 * 60_000),
      },
    });

    return schedule;
  }

  private async persistAlerts(setting: PrayerSetting, schedules: DaySchedule[]) {
    for (const day of schedules) {
      const prayerDate = this.dateValue(day.date);
      const sent = await this.prisma.prayerAlertDelivery.findMany({
        where: { userId: setting.userId, prayerDate, status: 'SENT' },
        select: { prayer: true, alertKind: true },
      });
      const sentKeys = new Set(sent.map((row) => `${row.prayer}:${row.alertKind}`));

      for (const [prayer, time] of Object.entries(day.times) as [PrayerName, ScheduleTime][]) {
        if (!this.prayerEnabled(setting, prayer)) continue;
        const kinds: PrayerAlertKind[] =
          setting.alertMode === 'BOTH'
            ? ['BEFORE', 'AT_TIME']
            : [setting.alertMode === 'BEFORE' ? 'BEFORE' : 'AT_TIME'];

        for (const alertKind of kinds) {
          if (sentKeys.has(`${prayer}:${alertKind}`)) continue;
          const prayerTime = new Date(time.iso);
          const scheduledFor =
            alertKind === 'BEFORE'
              ? new Date(prayerTime.getTime() - setting.minutesBefore * 60_000)
              : prayerTime;
          await this.prisma.prayerAlertDelivery.upsert({
            where: {
              userId_prayerDate_prayer_alertKind: {
                userId: setting.userId,
                prayerDate,
                prayer,
                alertKind,
              },
            },
            create: {
              userId: setting.userId,
              prayerDate,
              prayer,
              alertKind,
              scheduledFor,
            },
            update: {
              status: 'SCHEDULED',
              scheduledFor,
              deliveredAt: null,
              failureReason: null,
            },
          });
        }
      }
    }
  }

  private calculationParameters(method: PrayerCalculationMethod) {
    switch (method) {
      case 'UMM_AL_QURA':
        return CalculationMethod.UmmAlQura();
      case 'MUSLIM_WORLD_LEAGUE':
        return CalculationMethod.MuslimWorldLeague();
      case 'KARACHI':
        return CalculationMethod.Karachi();
      case 'DUBAI':
        return CalculationMethod.Dubai();
      case 'QATAR':
        return CalculationMethod.Qatar();
      case 'KUWAIT':
        return CalculationMethod.Kuwait();
      case 'SINGAPORE':
        return CalculationMethod.Singapore();
      case 'TURKEY':
        return CalculationMethod.Turkey();
      case 'MOONSIGHTING_COMMITTEE':
        return CalculationMethod.MoonsightingCommittee();
      case 'EGYPTIAN':
      case 'IRAQ_DEFAULT':
      default:
        return CalculationMethod.Egyptian();
    }
  }

  private prayerEnabled(setting: PrayerSetting, prayer: PrayerName): boolean {
    switch (prayer) {
      case 'FAJR': return setting.fajrEnabled;
      case 'SUNRISE': return setting.sunriseEnabled;
      case 'DHUHR': return setting.dhuhrEnabled;
      case 'ASR': return setting.asrEnabled;
      case 'MAGHRIB': return setting.maghribEnabled;
      case 'ISHA': return setting.ishaEnabled;
      case 'NIGHT_PRAYER': return setting.nightPrayerEnabled;
    }
  }

  private publicSetting(setting: PrayerSetting) {
    return {
      locationMode: setting.locationMode,
      city: setting.city,
      countryCode: setting.countryCode.trim(),
      latitude: this.decimalNumber(setting.latitude),
      longitude: this.decimalNumber(setting.longitude),
      timezone: setting.timezone,
      locationConsent: Boolean(setting.locationConsentAt),
      calculationMethod: setting.calculationMethod,
      madhab: setting.madhab,
      alertMode: setting.alertMode,
      minutesBefore: setting.minutesBefore,
      soundMode: setting.soundMode,
      respectQuietHours: setting.respectQuietHours,
      fajrEnabled: setting.fajrEnabled,
      dhuhrEnabled: setting.dhuhrEnabled,
      asrEnabled: setting.asrEnabled,
      maghribEnabled: setting.maghribEnabled,
      ishaEnabled: setting.ishaEnabled,
      sunriseEnabled: setting.sunriseEnabled,
      nightPrayerEnabled: setting.nightPrayerEnabled,
      calculationVersion: setting.calculationVersion,
      updatedAt: setting.updatedAt,
    };
  }

  private auditSetting(setting: PrayerSetting) {
    return {
      locationMode: setting.locationMode,
      city: setting.city,
      countryCode: setting.countryCode.trim(),
      timezone: setting.timezone,
      calculationMethod: setting.calculationMethod,
      madhab: setting.madhab,
      alertMode: setting.alertMode,
      minutesBefore: setting.minutesBefore,
      soundMode: setting.soundMode,
      respectQuietHours: setting.respectQuietHours,
      enabled: {
        fajr: setting.fajrEnabled,
        dhuhr: setting.dhuhrEnabled,
        asr: setting.asrEnabled,
        maghrib: setting.maghribEnabled,
        isha: setting.ishaEnabled,
        sunrise: setting.sunriseEnabled,
        nightPrayer: setting.nightPrayerEnabled,
      },
    };
  }

  private fingerprint(
    setting: PrayerSetting,
    date: string,
    latitude: number,
    longitude: number,
  ): string {
    return createHash('sha256')
      .update(
        JSON.stringify({
          date,
          latitude,
          longitude,
          timezone: setting.timezone,
          method: setting.calculationMethod,
          madhab: setting.madhab,
          version: CALCULATION_VERSION,
        }),
      )
      .digest('hex');
  }

  private findCity(value: string): CityDefinition | undefined {
    const normalized = value.trim().toLocaleLowerCase('ar');
    return IRAQ_CITIES.find(
      (city) =>
        city.nameAr.toLocaleLowerCase('ar') === normalized ||
        city.nameEn.toLowerCase() === normalized,
    );
  }

  private decimalNumber(value: Prisma.Decimal | null): number | null {
    return value === null ? null : Number(value);
  }

  private requiredCoordinate(value: Prisma.Decimal | null, name: string): number {
    const number = this.decimalNumber(value);
    if (number === null) throw new BadRequestException(`${name} is required`);
    return number;
  }

  private nullableTrim(value?: string | null): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;
    const trimmed = value.trim();
    return trimmed || null;
  }

  private assertTimezone(timezone: string) {
    try {
      new Intl.DateTimeFormat('en', { timeZone: timezone }).format(new Date());
    } catch {
      throw new BadRequestException('Invalid timezone');
    }
  }

  private formatTime(date: Date, timezone: string): string {
    return new Intl.DateTimeFormat('ar-IQ', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h12',
    }).format(date);
  }

  private localDate(date: Date, timezone: string): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const value = (type: string) => parts.find((part) => part.type === type)?.value;
    return `${value('year')}-${value('month')}-${value('day')}`;
  }

  private dateParts(value: string): [number, number, number] {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) throw new BadRequestException('Date must use YYYY-MM-DD');
    const parts: [number, number, number] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    if (
      date.getUTCFullYear() !== parts[0] ||
      date.getUTCMonth() !== parts[1] - 1 ||
      date.getUTCDate() !== parts[2]
    ) {
      throw new BadRequestException('Invalid calendar date');
    }
    return parts;
  }

  private dateValue(value: string): Date {
    const [year, month, day] = this.dateParts(value);
    return new Date(Date.UTC(year, month - 1, day));
  }

  private addDays(value: string, days: number): string {
    const date = this.dateValue(value);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  private errorMessage(error: unknown): string {
    return (error instanceof Error ? error.message : 'Unknown prayer alert failure').slice(0, 1000);
  }
}
