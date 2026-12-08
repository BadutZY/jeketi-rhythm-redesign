/** @type {import('next').NextConfig} */
const nextConfig = {
  // The game engine is a set of classic scripts that attach to the DOM once.
  // Strict mode would mount the shell twice in dev, so keep it off.
  reactStrictMode: false,
};

export default nextConfig;
