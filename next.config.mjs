/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'musclewiki-api.p.rapidapi.com',
        pathname: '/media/**',
      },
    ],
  },
};

export default nextConfig;
