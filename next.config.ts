import type { NextConfig } from "next";

// BASE_PATH is only needed while the site is served from
// https://<user>.github.io/signal-down. Once a custom domain is set on
// GitHub Pages it is empty, and the deploy workflow fills it in for you.
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

export default nextConfig;
