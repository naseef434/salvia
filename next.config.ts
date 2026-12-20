import path from "node:path";
import type { NextConfig } from "next";

const base = process.env.NEXT_PUBLIC_BASE; // set by scripts/publish.mjs for the live site, empty on this computer

const config: NextConfig = {
  output: "export",
  ...(base && { basePath: base, distDir: "live" }),
  agentRules: false,
  images: { unoptimized: true },
  turbopack: { root: path.resolve(".") },
};

export default config;
