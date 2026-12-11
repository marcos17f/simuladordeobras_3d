import type { NextConfig } from "next";

// O navegador fala só com o Next; o Next repassa /api para o Spring (sem CORS).
const api = process.env.API_URL ?? "http://localhost:8080";
const config: NextConfig = {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${api}/api/:path*` }];
  },
  experimental: { proxyTimeout: 180_000 }, // a leitura da planta pode demorar
};
export default config;
