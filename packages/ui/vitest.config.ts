import { storybookTest } from "@storybook/addon-vitest/vitest-plugin"
import { defineConfig } from "vitest/config"

import { STYLES } from "./scripts/style.ts"
import { atheneStyle } from "./scripts/vite-style-plugin.ts"
import { browserOptions, OPTIMIZE_DEPS } from "./scripts/vitest-browser.ts"

export default defineConfig({
  optimizeDeps: { include: OPTIMIZE_DEPS },
  test: {
    projects: [
      // The browser tests, in nova. render() (src/internal/test.tsx) moves
      // the real pointer off the page before every test, so none inherits a
      // :hover from an earlier one; src/internal/test.browser.test.tsx
      // guards that.
      {
        extends: true,
        plugins: [atheneStyle({ style: "nova" })],
        test: {
          name: "browser",
          include: ["src/**/*.browser.test.tsx"],
          // The Storybook projects below still run beside it, eight browsers
          // at once; back to the default once they are gone.
          testTimeout: 60_000,
          browser: browserOptions(),
        },
      },
      // One project per style: each runs every story with its own
      // atheneStyle, so the cn-* names resolve to that style's classes.
      ...STYLES.map((style) => ({
        extends: true,
        plugins: [
          storybookTest({ configDir: ".storybook" }),
          atheneStyle({ style }),
        ],
        test: {
          name: `storybook:${style}`,
          // Eight browsers run at once; under that load the first story
          // (which pulls in the transformed module graph) can pass the 15 s
          // default.
          testTimeout: 60_000,
          // The addon moves the real pointer off the page before every
          // story, so no story inherits a :hover from an earlier one, in this
          // file or another. It adds this file itself only when
          // `browser.enabled` is set on the root config, not per project as
          // here. Guarded by the pointer pair in
          // src/internal/story.stories.tsx.
          setupFiles: ["@storybook/addon-vitest/internal/setup-file.browser.4"],
          browser: browserOptions(),
        },
      })),
    ],
  },
})
