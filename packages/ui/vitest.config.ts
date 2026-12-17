import { defineConfig } from "vitest/config"

import { atheneStyle } from "./scripts/vite-style-plugin.ts"
import { browserOptions, OPTIMIZE_DEPS } from "./scripts/vitest-browser.ts"

export default defineConfig({
  optimizeDeps: { include: OPTIMIZE_DEPS },
  test: {
    projects: [
      // The browser tests, in nova. render() (src/internal/test.tsx) moves
      // the real pointer off the page before every test, so none inherits a
      // :hover from an earlier one; src/internal/test.browser.test.tsx
      // guards that. The other styles render in the smoke suite
      // (vitest.smoke.config.ts).
      {
        extends: true,
        plugins: [atheneStyle({ style: "nova" })],
        test: {
          name: "browser",
          include: ["src/**/*.browser.test.tsx"],
          browser: browserOptions(),
        },
      },
    ],
  },
})
