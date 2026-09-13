import type { NextConfig } from 'next';
import { validateWebDeploymentEnvironment } from './lib/deployment-env';

validateWebDeploymentEnvironment();

const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    // Al-Saad voice messages and live Qur'an councils need microphone access,
    // but only for the same-origin application. Camera remains disabled.
    value: 'camera=(), microphone=(self), geolocation=(self)',
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typedRoutes: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
