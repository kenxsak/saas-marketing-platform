
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
       {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  experimental: {
    serverActions: {
      allowedOrigins: ["localhost:5000", "*.replit.dev", "*.repl.co", "*.spock.replit.dev", "*.firebase.app", "*.vercel.app", "*.cloudworkstations.dev" ]
    },
    allowedDevOrigins: ["*.replit.dev", "*.repl.co", "*.spock.replit.dev", "*.cloudworkstations.dev", "*.firebase.app", "*.vercel.app"]
  }
};

export default nextConfig;
