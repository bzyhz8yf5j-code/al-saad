import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AdminModule } from './admin/admin.module';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { validateEnvironment } from './common/env.validation';
import { DuaBoxModule } from './dua-box/dua-box.module';
import { FamilyModule } from './family/family.module';
import { HealthModule } from './health/health.module';
import { LastingLightModule } from './lasting-light/lasting-light.module';
import { MediaModule } from './media/media.module';
import { MemorizationModule } from './memorization/memorization.module';
import { MessagingModule } from './messaging/messaging.module';
import { ModerationModule } from './moderation/moderation.module';
import { NearbyModule } from './nearby/nearby.module';
import { NotificationsModule } from './notifications/notifications.module';
import { OtpModule } from './otp/otp.module';
import { PrayerTimesModule } from './prayer-times/prayer-times.module';
import { PrismaModule } from './prisma/prisma.module';
import { QuranModule } from './quran/quran.module';
import { RbacModule } from './rbac/rbac.module';
import { SaadCardModule } from './saad-card/saad-card.module';
import { SaadSeedModule } from './seed/saad-seed.module';
import { SecurityModule } from './security/security.module';
import { SessionsModule } from './sessions/sessions.module';
import { MemberStatusModule } from './statuses/member-status.module';
import { SystemModule } from './system/system.module';
import { TwoFactorModule } from './two-factor/two-factor.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnvironment,
    }),
    PrismaModule,
    SecurityModule,
    DuaBoxModule,
    LastingLightModule,
    FamilyModule,
    NearbyModule,
    SaadSeedModule,
    HealthModule,
    SystemModule,
    UsersModule,
    AuthModule,
    RbacModule,
    AuditModule,
    AdminModule,
    MediaModule,
    ModerationModule,
    MessagingModule,
    NotificationsModule,
    PrayerTimesModule,
    OtpModule,
    SessionsModule,
    QuranModule,
    MemorizationModule,
    SaadCardModule,
    MemberStatusModule,
    TwoFactorModule,
  ],
})
export class AppModule {}
