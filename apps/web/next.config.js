import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Emit a self-contained server bundle so the Docker runtime stage does not
  // need node_modules or a package manager.
  output: "standalone",
  // This app lives in a pnpm workspace, so file tracing has to start at the
  // repo root — otherwise the standalone bundle misses the linked @repo/ui.
  outputFileTracingRoot: fileURLToPath(new URL("../../", import.meta.url)),
};

export default nextConfig;
