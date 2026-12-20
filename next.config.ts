import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  agentRules: false,
  images: { unoptimized: true },
  turbopack: { root: path.resolve(".") },
};

export default config;
