import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  serverExternalPackages: ['drizzle-orm', 'postgres'],
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
