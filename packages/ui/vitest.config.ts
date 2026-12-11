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
      "react-day-picker",
      "react-day-picker/locale",
      "react-resizable-panels",
      "recharts",
      "shiki/core",
      "shiki/engine/javascript",
      "shiki/langs/json.mjs",
      "shiki/themes/github-dark.mjs",
      "shiki/themes/github-light.mjs",
    ],
  },
  test: {
    passWithNoTests: true,
    name: "storybook",
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
    },
  },
})
