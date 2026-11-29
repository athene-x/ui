import { storybookTest } from "@storybook/addon-vitest/vitest-plugin"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [storybookTest({ configDir: ".storybook" })],
  // Prebundle up front: deps discovered mid-run make Vite reload and abort
  // the run on a cold cache (fresh clone, CI).
  optimizeDeps: {
    include: [
      "@base-ui/react/**",
      "@hugeicons/react",
      "@hugeicons/core-free-icons",
      "class-variance-authority",
      "cn",
    ],
  },
  test: {
    name: "storybook",
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
    },
  },
})
