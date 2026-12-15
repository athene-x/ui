// The smoke suite, outside `pnpm check`: run it with
// `pnpm --filter @athene-x/ui test:smoke` (scripts/smoke.ts), which also
// checks that every example left its screenshots and writes the contact sheet.
import type { Plugin } from "vite"
import { defineConfig } from "vitest/config"

import { STYLES } from "./scripts/style.ts"
import { atheneStyle } from "./scripts/vite-style-plugin.ts"
import { browserOptions, OPTIMIZE_DEPS } from "./scripts/vitest-browser.ts"

/**
 * `/__smoke/slow-image.svg`: a small picture sent after a second, for the
 * test in src/internal/smoke.test.tsx that proves axe waits for images that
 * load late (a data: image loads too fast to show it).
 */
function slowImage(): Plugin {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#0f766e"/></svg>`
  return {
    name: "smoke-slow-image",
    configureServer(server) {
      server.middlewares.use(
        "/__smoke/slow-image.svg",
        (_request, response) => {
          setTimeout(() => {
            response.setHeader("Content-Type", "image/svg+xml")
            response.setHeader("Cache-Control", "no-store")
            response.end(svg)
          }, 1000)
        }
      )
    },
  }
}

export default defineConfig({
  optimizeDeps: { include: OPTIMIZE_DEPS },
  plugins: [slowImage()],
  test: {
    // One project per style: each renders every example with its own
    // atheneStyle, so the cn-* names resolve to that style's classes.
    projects: STYLES.map((style) => ({
      extends: true,
      plugins: [atheneStyle({ style })],
      test: {
        name: `smoke:${style}`,
        include: ["src/internal/smoke.test.tsx"],
        // Eight browsers run at once; the first test pulls in every example.
        testTimeout: 60_000,
        browser: browserOptions(),
      },
    })),
  },
})
