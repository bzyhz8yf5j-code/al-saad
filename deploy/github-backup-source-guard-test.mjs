import { spawnSync } from 'node:child_process';
const ref = 'yaphnkknbbilppiwvfju';
const allowed = [
  'postgresql://postgres:secret123@db.' + ref + '.supabase.co:5432/postgres?sslmode=require',
  'postgres://postgres.' + ref + ':secret123@aws-0-eu-central-1.pooler.supabase.com:5432/postgres?sslmode=verify-full',
];
const blocked = [
  '',
  'postgresql://postgres:secret123@evil.example.org/postgres',
  'postgresql://postgres:secret123@db.' + ref + '.supabase.co.evil.test/postgres',
  'postgresql://postgres:secret123@db.' + ref + '.supabase.co/other',
  'postgresql://postgres.' + ref + ':secret123@aws-0-eu-central-1.pooler.supabase.com:6543/postgres',
  'postgresql://postgres:secret123@db.' + ref + '.supabase.co/postgres?sslmode=disable',
  'postgresql://postgres:secret123@localhost/postgres',
  'postgresql://postgres:[YOUR-PASSWORD]@db.' + ref + '.supabase.co/postgres',
];
for (const [accepted, cases] of [[true, allowed], [false, blocked]]) {
  for (const url of cases) {
    const result = spawnSync(process.execPath, ['deploy/validate-github-backup-source.mjs'], {
      env: { ...process.env, AL_SAAD_BACKUP_DB_URL: url }, encoding: 'utf8',
    });
    if ((result.status === 0) !== accepted) throw Error('Backup scope validator test failed.');
    if ((result.stdout + result.stderr).includes('secret123')) throw Error('Backup scope validator leaked credential.');
  }
}
console.log('Backup source guard passed: two accepted and eight rejected URLs.');
