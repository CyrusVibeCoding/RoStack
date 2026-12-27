import type { NextConfig } from "next";

const config: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  devIndicators: false,
  images: { unoptimized: true },
};

export default config;
