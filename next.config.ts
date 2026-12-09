import type { NextConfig } from 'next';

const config: NextConfig = {
  // The browser calls /api/... on this site and Next.js passes it on to the BFF, so no CORS.
  rewrites: async () => [
    { source: '/api/:path*', destination: `${process.env.BFF_URL ?? 'http://localhost:4100'}/:path*` },
  ],
  turbopack: { root: import.meta.dirname },
  // Stop `next dev` from writing AGENTS.md into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
