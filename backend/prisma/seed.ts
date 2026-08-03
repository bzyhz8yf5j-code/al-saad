import { PrismaClient } from '../../generated/prisma';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { randomBytes } from 'node:crypto';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const permissions = [
  ['rbac.read', 'rbac', 'عرض الأدوار والصلاحيات'],
  ['rbac.assign', 'rbac', 'إسناد الأدوار للمستخدمين'],
  ['users.read', 'users', 'عرض المستخدمين'],
  ['users.manage', 'users', 'إدارة المستخدمين'],
  ['admin.dashboard.read', 'admin', 'عرض لوحة الإدارة'],
  ['audit.read', 'audit', 'عرض سجل العمليات'],
] as const;

async function main() {
  for (const [code, module, nameAr] of permissions) {
    await prisma.permission.upsert({
      where: { code },
      create: {
        publicId: `per_${randomBytes(8).toString('hex')}`.slice(0, 20),
        code,
        module,
        nameAr,
      },
      update: { module, nameAr },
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
    update: { isActive: true },
  });

  const allPermissions = await prisma.permission.findMany({ select: { id: true } });
  await prisma.rolePermission.createMany({
    data: allPermissions.map((permission) => ({
      roleId: admin.id,
      permissionId: permission.id,
    })),
    skipDuplicates: true,
  });
}

main()
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
