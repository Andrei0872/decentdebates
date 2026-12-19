import path from "node:path";
import type { NextConfig } from "next";
// Validates the env at build time, not first at runtime.
import "./src/env";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Only the Docker build sets it: `next start` (`start:prod:local:client`)
  // doesn't serve a standalone build.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // The workspace packages the client imports live outside `apps/client`.
  outputFileTracingRoot: path.join(__dirname, "../.."),
};

export default nextConfig;
