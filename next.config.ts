import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // 修复 Turbopack 多 lockfile 根目录误判
  turbopack: {
    root: './',
  },
};

export default nextConfig;
