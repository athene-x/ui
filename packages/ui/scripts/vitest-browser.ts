// What every Vitest browser project shares: vitest.config.ts (the browser
// tests) and vitest.smoke.config.ts (the all-style smoke suite).
import { playwright } from "@vitest/browser-playwright"
import type { BrowserConfigOptions } from "vitest/node"

/**
 * Prebundled up front: a dependency discovered mid-run makes Vite reload and
 * abort the run on a cold cache (fresh clone, CI).
 */
export const OPTIMIZE_DEPS: string[] = [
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
  "axe-core",
  "@testing-library/dom",
  "@testing-library/user-event",
]

/**
 * Headless Chromium, one instance, with the network locked to localhost, at
 * a 1200 × 900 viewport: below
 * 768px wide upstream's sidebar turns into a sheet and wide tables scroll,
 * which changes what axe finds.
 */
export function browserOptions(): BrowserConfigOptions {
  return {
    enabled: true,
    headless: true,
    // Only localhost resolves, so a remote image or font fails to load the
    // same way on every machine and the axe results do not depend on the
    // network.
    provider: playwright({
      launchOptions: {
        args: [
          "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1",
        ],
      },
      // A zone off UTC, the same on every machine: the date picker's form
      // test tells local dates from ISO ones only off UTC (a container or a
      // cloud box is often set to UTC). The locale stays the machine's.
      contextOptions: { timezoneId: "Asia/Bangkok" },
    }),
    instances: [{ browser: "chromium" }],
    viewport: { width: 1200, height: 900 },
  }
}
