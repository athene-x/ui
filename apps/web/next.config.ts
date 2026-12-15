import type { NextConfig } from "next"

import { STYLES, type StyleName } from "@athene-x/ui/scripts/styles"

// One shadcn style per build or dev server, as in an install:
// STYLE=lyra pnpm --filter web dev
function styleFromEnv(): StyleName {
  // An empty STYLE counts as unset.
  const style = process.env.STYLE || "nova"
  if (!(STYLES as readonly string[]).includes(style)) {
    throw new Error(`STYLE must be one of ${STYLES.join(", ")}; got "${style}"`)
  }
  return style as StyleName
}

const styleLoader = {
  loader: "./style-loader.mjs",
  options: { style: styleFromEnv() },
}

const nextConfig: NextConfig = {
  transpilePackages: ["@athene-x/ui"],
  turbopack: {
    rules: {
      "*.tsx": {
        condition: { path: /packages\/ui\/src\// },
        loaders: [styleLoader],
      },
      "globals.css": {
        loaders: [styleLoader],
        as: "*.css",
      },
    },
  },
}

export default nextConfig
