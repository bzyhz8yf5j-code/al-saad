-- Al-Saad DB-1.x
-- Seed idempotency and RBAC integrity checks
-- Run after the seed has executed at least twice.

DO $$
DECLARE
  expected_permission_count integer := 14;
  expected_reviewer_permission_count integer := 7;
  actual_permission_count integer;
  admin_role_count integer;
  reviewer_role_count integer;
  admin_permission_count integer;
  reviewer_permission_count integer;
  missing_permission_count integer;
BEGIN
  SELECT count(*)
  INTO actual_permission_count
  FROM permissions
  WHERE code IN (
    'rbac.read',
    'rbac.assign',
    'users.read',
    'users.manage',
    'admin.dashboard.read',
    'audit.read',
    'reports.read',
    'reports.manage',
    'reports.assign',
    'appeals.read',
    'appeals.manage',
    'moderation.risk.read',
    'seeds.read',
    'seeds.manage'
  );

  IF actual_permission_count <> expected_permission_count THEN
    RAISE EXCEPTION
      'Expected % core permissions, found %',
      expected_permission_count,
      actual_permission_count;
  END IF;

  SELECT count(*) INTO admin_role_count
  FROM roles WHERE code = 'PLATFORM_ADMIN';
  SELECT count(*) INTO reviewer_role_count
  FROM roles WHERE code = 'MODERATION_REVIEWER';

  IF admin_role_count <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one PLATFORM_ADMIN role, found %', admin_role_count;
  END IF;
  IF reviewer_role_count <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one MODERATION_REVIEWER role, found %', reviewer_role_count;
  END IF;

  SELECT count(*) INTO admin_permission_count
  FROM role_permissions rp
  JOIN roles r ON r.id = rp.role_id
  WHERE r.code = 'PLATFORM_ADMIN';

  IF admin_permission_count <> expected_permission_count THEN
    RAISE EXCEPTION
      'Expected PLATFORM_ADMIN to have % permissions, found %',
      expected_permission_count,
      admin_permission_count;
  END IF;

  SELECT count(*) INTO reviewer_permission_count
  FROM role_permissions rp
  JOIN roles r ON r.id = rp.role_id
  JOIN permissions p ON p.id = rp.permission_id
  WHERE r.code = 'MODERATION_REVIEWER'
    AND p.code IN (
      'reports.read',
      'reports.manage',
      'appeals.read',
      'appeals.manage',
      'moderation.risk.read',
      'seeds.read',
      'seeds.manage'
    );

  IF reviewer_permission_count <> expected_reviewer_permission_count THEN
    RAISE EXCEPTION
      'Expected MODERATION_REVIEWER to have % review permissions, found %',
      expected_reviewer_permission_count,
      reviewer_permission_count;
  END IF;

  SELECT count(*)
  INTO missing_permission_count
  FROM (
    VALUES
      ('rbac.read'),
      ('rbac.assign'),
      ('users.read'),
      ('users.manage'),
      ('admin.dashboard.read'),
      ('audit.read'),
      ('reports.read'),
      ('reports.manage'),
      ('reports.assign'),
      ('appeals.read'),
      ('appeals.manage'),
      ('moderation.risk.read'),
      ('seeds.read'),
      ('seeds.manage')
  ) AS expected(code)
  WHERE NOT EXISTS (
    SELECT 1
    FROM role_permissions rp
    JOIN roles r ON r.id = rp.role_id
    JOIN permissions p ON p.id = rp.permission_id
    WHERE r.code = 'PLATFORM_ADMIN'
      AND p.code = expected.code
  );

  IF missing_permission_count <> 0 THEN
    RAISE EXCEPTION
      'PLATFORM_ADMIN is missing % expected permissions',
      missing_permission_count;
  END IF;

  IF EXISTS (
    SELECT code FROM permissions GROUP BY code HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate permission codes detected';
  END IF;

  IF EXISTS (
    SELECT code FROM roles GROUP BY code HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate role codes detected';
  END IF;
END;
$$;
