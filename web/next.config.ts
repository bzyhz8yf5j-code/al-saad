import type { NextConfig } from 'next';
import { validateWebDeploymentEnvironment } from './lib/deployment-env';

validateWebDeploymentEnvironment();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typedRoutes: true,
  poweredByHeader: false,
};

export default nextConfig;
