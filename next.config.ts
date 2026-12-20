import type { NextConfig } from 'next';

const config: NextConfig = {
  // PGlite ships WASM; keep it out of the server bundle and load it from node_modules.
  serverExternalPackages: ['@electric-sql/pglite'],
  images: { remotePatterns: [{ protocol: 'https', hostname: 'michealmaterazii.github.io' }] },
};
export default config;
