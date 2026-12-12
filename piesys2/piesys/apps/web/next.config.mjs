import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/**
 * Keep the development server within the memory budget of the local ERP workspace.
 * The route compiler otherwise fans out workers based on host capacity, which can
 * exhaust memory while compiling even the small auth routes on constrained setups.
 */
const nextConfig = (phase) => ({
  // Keep `next dev` manifests separate from production builds. Running a build
  // while the dev server is open must not replace its React Client Manifest.
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  experimental: {
    cpus: 1,
    memoryBasedWorkersCount: false,
    workerThreads: false,
  },
  onDemandEntries: {
    maxInactiveAge: 25_000,
    pagesBufferLength: 1,
  },
});

export default nextConfig;
