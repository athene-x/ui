// The smoke suite, outside `pnpm check`: run it with
// `pnpm --filter @athene-x/ui test:smoke` (scripts/smoke.ts), which also
// checks that every example left its screenshots and writes the contact sheet.
import { defineConfig } from "vitest/config"

import { STYLES } from "./scripts/style.ts"
import { atheneStyle } from "./scripts/vite-style-plugin.ts"
import { browserOptions, OPTIMIZE_DEPS } from "./scripts/vitest-browser.ts"

export default defineConfig({
  optimizeDeps: { include: OPTIMIZE_DEPS },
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
