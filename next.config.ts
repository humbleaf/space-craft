import type { NextConfig } from "next";

const nextConfig = {
  typescript: { ignoreBuildErrors: true },
  images: { unoptimized: true },
  output: 'export',
  distDir: 'dist',
} as NextConfig;

export default nextConfig;
