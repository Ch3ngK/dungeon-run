import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: __dirname },
  async redirects() {
    return [
      {
        source: "/game/dungeon/:biome(forest-ruins|ice-temple|lava-cavern|shadow-fortress)",
        destination: "/biomes/:biome",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
