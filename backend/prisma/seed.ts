import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { randomBytes } from 'node:crypto';
import { seedQuranReference } from './quran-reference-seed';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({
  adapter: new PrismaPg(pool),
});

const permissions = [
  ['rbac.read', 'rbac', 'عرض الأدوار والصلاحيات'],
  ['rbac.assign', 'rbac', 'إسناد الأدوار للمستخدمين'],
  ['users.read', 'users', 'عرض المستخدمين'],
  ['users.manage', 'users', 'إدارة المستخدمين'],
  ['admin.dashboard.read', 'admin', 'عرض لوحة الإدارة'],
  ['audit.read', 'audit', 'عرض سجل العمليات'],
  ['reports.read', 'moderation', 'عرض بلاغات الإشراف'],
  ['reports.manage', 'moderation', 'مراجعة البلاغات وتنفيذ القرارات'],
  ['reports.assign', 'moderation', 'توزيع البلاغات على المراجعين'],
  ['appeals.read', 'moderation', 'عرض اعتراضات قرارات الإشراف'],
  ['appeals.manage', 'moderation', 'مراجعة الاعتراضات والبت بها'],
  ['moderation.risk.read', 'moderation', 'عرض تقييم الحسابات كثيرة المخالفات'],
  ['seeds.read', 'saad-seed', 'عرض بذور السعد المرسلة للمراجعة'],
  ['seeds.manage', 'saad-seed', 'اعتماد أو رفض بذور السعد'],
] as const;

const reviewerPermissionCodes = [
  'reports.read',
  'reports.manage',
  'appeals.read',
  'appeals.manage',
  'moderation.risk.read',
  'seeds.read',
  'seeds.manage',
] as const;

async function main(): Promise<void> {
  await seedQuranReference(prisma);

  for (const [code, module, nameAr] of permissions) {
    await prisma.permission.upsert({
      where: { code },
      create: {
        publicId: `per_${randomBytes(8).toString('hex')}`.slice(0, 20),
        code,
        module,
        nameAr,
      },
      update: {
        module,
        nameAr,
      },
    });
  }

  const admin = await prisma.role.upsert({
    where: { code: 'PLATFORM_ADMIN' },
    create: {
      publicId: `rol_${randomBytes(8).toString('hex')}`.slice(0, 20),
      code: 'PLATFORM_ADMIN',
      nameAr: 'إدارة منصة السعد',
      nameEn: 'Platform Admin',
      isSystem: true,
      isActive: true,
    },
    update: {
      isActive: true,
    },
  });

  const reviewer = await prisma.role.upsert({
    where: { code: 'MODERATION_REVIEWER' },
    create: {
      publicId: `rol_${randomBytes(8).toString('hex')}`.slice(0, 20),
      code: 'MODERATION_REVIEWER',
      nameAr: 'مراجع السعد',
      nameEn: 'Al-Saad Moderation Reviewer',
      description: 'مراجعة البلاغات والاعتراضات وبذور السعد دون صلاحيات إدارة المنصة العامة.',
      isSystem: true,
      isActive: true,
    },
    update: {
      nameAr: 'مراجع السعد',
      nameEn: 'Al-Saad Moderation Reviewer',
      description: 'مراجعة البلاغات والاعتراضات وبذور السعد دون صلاحيات إدارة المنصة العامة.',
      isActive: true,
    },
  });

  const allPermissions: Array<{ id: string }> =
    await prisma.permission.findMany({
      select: { id: true },
    });

  await prisma.rolePermission.createMany({
    data: allPermissions.map((permission: { id: string }) => ({
      roleId: admin.id,
      permissionId: permission.id,
    })),
    skipDuplicates: true,
  });

  const reviewerPermissions = await prisma.permission.findMany({
    where: { code: { in: [...reviewerPermissionCodes] } },
    select: { id: true },
  });
  await prisma.rolePermission.createMany({
    data: reviewerPermissions.map((permission) => ({
      roleId: reviewer.id,
      permissionId: permission.id,
    })),
    skipDuplicates: true,
  });

  // Admin bootstrap must always be explicit. Never fall back to a claimable
  // username in production or recovery environments.
  const primaryAdminUsername = process.env.PRIMARY_ADMIN_USERNAME?.trim();
  if (primaryAdminUsername) {
    const primaryAdminUser = await prisma.user.findFirst({
      where: {
        username: primaryAdminUsername,
        status: 'ACTIVE',
        deletedAt: null,
      },
      select: { id: true },
    });

    if (primaryAdminUser) {
      await prisma.userRole.upsert({
        where: {
          userId_roleId: {
            userId: primaryAdminUser.id,
            roleId: admin.id,
          },
        },
        create: {
          userId: primaryAdminUser.id,
          roleId: admin.id,
          assignedBy: primaryAdminUser.id,
        },
        update: {
          expiresAt: null,
        },
      });
    }
  }
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
