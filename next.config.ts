const nextConfig = {
  devIndicators: false,
  experimental: {
    useCache: true,
  },
  output: 'export',
  typescript: {
    ignoreBuildErrors: false,
  },
};

module.exports = nextConfig;
