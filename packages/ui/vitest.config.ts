import { storybookTest } from "@storybook/addon-vitest/vitest-plugin"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"

import { STYLES } from "./scripts/style.ts"
import { atheneStyle } from "./scripts/vite-style-plugin.ts"

export default defineConfig({
  // Prebundle up front: deps discovered mid-run make Vite reload and abort
  // the run on a cold cache (fresh clone, CI).
  optimizeDeps: {
    include: [
      "@base-ui/react",
      "@base-ui/react/**",
      "@shadcn/react/message-scroller",
      "@shadcn/react/questionnaire",
      "@tabler/icons-react",
      "@dnd-kit/dom",
      "@dnd-kit/dom/sortable",
      "@dnd-kit/helpers",
      "@dnd-kit/react",
      "@dnd-kit/react/sortable",
      "class-variance-authority",
      "date-fns",
      "cn",
      "cmdk",
      "input-otp",
      "embla-carousel-react",
      "next-themes",
      "react-day-picker",
      "react-day-picker/locale",
      "react-dom",
      "react-dom/client",
      "react-resizable-panels",
      "recharts",
      "shiki/core",
      "shiki/engine/javascript",
      "shiki/langs/json.mjs",
      "shiki/themes/github-dark.mjs",
      "shiki/themes/github-light.mjs",
      "sonner",
      "@tanstack/react-table",
    ],
  },
  test: {
    // One project per style: each runs every story with its own atheneStyle,
    // so the cn-* names resolve to that style's classes.
    projects: STYLES.map((style) => ({
      extends: true,
      plugins: [
        storybookTest({ configDir: ".storybook" }),
        atheneStyle({ style }),
      ],
      test: {
        name: `storybook:${style}`,
        // Eight browsers run at once; under that load the first story (which
        // pulls in the transformed module graph) can pass the 15 s default.
        testTimeout: 60_000,
        // The addon moves the real pointer off the page before every story,
        // so no story inherits a :hover from an earlier one, in this file or
        // another. It adds this file itself only when `browser.enabled` is
        // set on the root config, not per project as here. Guarded by the
        // pointer pair in src/internal/story.stories.tsx.
        setupFiles: ["@storybook/addon-vitest/internal/setup-file.browser.4"],
        browser: {
          enabled: true,
          headless: true,
          // Only localhost resolves, so a remote image or font fails to load
          // the same way on every machine and the axe results of the stories
          // do not depend on the network.
          provider: playwright({
            launchOptions: {
              args: [
                "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1",
              ],
            },
          }),
          instances: [{ browser: "chromium" }],
        },
      },
    })),
  },
})
