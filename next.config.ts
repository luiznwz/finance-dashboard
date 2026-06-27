import type { NextConfig } from "next";

// Sitio 100% estático (no usa servidor): se exporta a /out y se puede alojar
// en cualquier hosting estático. `PAGES_BASE_PATH` lo usa GitHub Pages para
// servir bajo /<repo>; en local / Vercel queda vacío (raíz).
let basePath = process.env.PAGES_BASE_PATH || "";
if (basePath && !basePath.startsWith("/")) basePath = "/" + basePath;
if (basePath.endsWith("/")) basePath = basePath.slice(0, -1);

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  basePath,
  assetPrefix: basePath || undefined,
};

export default nextConfig;
