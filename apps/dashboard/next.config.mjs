/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@secretshield/detectors', '@secretshield/remediation'],
  serverExternalPackages: []
};

export default nextConfig;
