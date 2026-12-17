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

const style = styleFromEnv()

const styleLoader = {
  loader: "./style-loader.mjs",
  options: { style },
}

const nextConfig: NextConfig = {
  // Inlined at build time: the root layout puts `style-<style>` on <html>,
  // which turns on the variant style-loader.mjs emits for this style.
  env: { ATHENE_STYLE: style },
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
