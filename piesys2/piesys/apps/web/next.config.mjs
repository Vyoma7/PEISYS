/**
 * Keep the development server within the memory budget of the local ERP workspace.
 * The route compiler otherwise fans out workers based on host capacity, which can
 * exhaust memory while compiling even the small auth routes on constrained setups.
 */
const nextConfig = {
  experimental: {
    cpus: 1,
    memoryBasedWorkersCount: false,
    workerThreads: false,
  },
  onDemandEntries: {
    maxInactiveAge: 25_000,
    pagesBufferLength: 1,
  },
};

export default nextConfig;
