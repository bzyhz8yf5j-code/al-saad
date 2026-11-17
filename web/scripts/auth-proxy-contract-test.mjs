import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
import ts from 'typescript';

// Exercise the actual proxy without a Next request or external backend.
function loadModule(source, bindings) {
  const exports = {};
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  runInContext(compiled.outputText, createContext({ exports, ...bindings }));
  return exports;
}

const constants = loadModule(await readFile('lib/auth-constants.ts', 'utf8'), {});
const source = await readFile('lib/auth-proxy.ts', 'utf8');
const unavailable = 'خدمة الدخول غير متاحة مؤقتاً، حاول مرة أخرى بعد قليل';
const cases = [
  { status: 502, body: '<html>Bad Gateway</html>', message: unavailable },
  { status: 503, body: 'Service Unavailable', message: unavailable },
  { status: 504, body: '', message: unavailable },
  { status: 503, body: '{}', message: unavailable },
  { status: 401, body: '{"error":{"message":"Invalid credentials"}}',
    message: 'اسم المستخدم أو البريد الإلكتروني أو كلمة المرور غير صحيحة' },
  { status: 429, body: '{"error":{"message":"Too Many Requests"}}',
    message: 'محاولات كثيرة؛ انتظر قليلاً ثم أعد المحاولة' },
  { status: 409, body: '{"message":"Email is already registered"}',
    message: 'هذا البريد مسجل مسبقاً؛ استخدم تسجيل الدخول' },
  { status: 400, body: '{"error":{"message":["validation one","validation two"]}}',
    message: 'validation one، validation two' },
];

for (const scenario of cases) {
  let cookieCalls = 0;
  const { proxyAuthentication } = loadModule(source, {
    Response,
    process: { env: { AL_SAAD_API_URL: 'https://api.example.test/api/v1' } },
    require: (name) => {
      if (name === '@/lib/auth-constants') return constants;
      if (name === 'next/headers') return {
        cookies: async () => { cookieCalls += 1; throw new Error('Failed login must not set cookies'); },
      };
      throw new Error(`Unexpected import: ${name}`);
    },
    fetch: async (url, options) => {
      assert.equal(url, 'https://api.example.test/api/v1/auth/login');
      assert.equal(options.method, 'POST');
      assert.equal(options.body, '{"identifier":"test-user","password":"test-only"}');
      return new Response(scenario.body, { status: scenario.status });
    },
  });

  const response = await proxyAuthentication('/auth/login', {
    identifier: 'test-user', password: 'test-only',
  });
  assert.equal(response.status, scenario.status, `Preserve upstream HTTP ${scenario.status}`);
  assert.deepEqual(await response.json(), { message: scenario.message });
  assert.equal(cookieCalls, 0);
}

console.log(`Authentication proxy contract passed (${cases.length} upstream error responses).`);
