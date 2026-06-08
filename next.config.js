/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Keep the native better-sqlite3 module out of the bundler.
    serverComponentsExternalPackages: ['better-sqlite3'],
  },
};

module.exports = nextConfig;
