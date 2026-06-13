import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Enable standalone output for Docker/Dockerless deployment
  output: 'standalone',
};

export default nextConfig;
