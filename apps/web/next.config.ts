import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: [
    "@sentinel/core",
    "@sentinel/findings",
    "@sentinel/authz",
    "@sentinel/scanners",
    "@sentinel/scoring",
    "@sentinel/ai",
    "@sentinel/reporters",
    "@sentinel/storage",
  ],
  serverExternalPackages: [
    "@sentinel/db",
    "postgres",
    "bullmq",
    "ioredis",
    "@aws-sdk/client-s3",
  ],
};

export default nextConfig;
