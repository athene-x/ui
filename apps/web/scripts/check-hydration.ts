// Opens every page of the demo app in a real browser and fails on a
// hydration mismatch, a console error, an uncaught error or a failed
// same-origin request, in the page or in any frame it holds.
//
//   pnpm --filter web check:hydration                    every route, next start
//   pnpm --filter web check:hydration --only /components the routes under a path
//   pnpm --filter web check:hydration --dev              the app's pages, next dev
//
// `next start` serves the build already in .next (build it first, with the
// style you want: `TZ=UTC LC_ALL=en_US.UTF-8 STYLE=lyra pnpm --filter web
// build`). The script starts and stops the server itself. The server runs in
// UTC with the en-US locale and the browser in Asia/Bangkok with th-TH, so a
// date or a number formatted with the machine's defaults differs between the
// server's HTML and the browser's first render. The root layout writes where
// a page was rendered in `<meta name="render-zone">`, and a page rendered
// anywhere but `UTC en-US` (a build made without TZ and LC_ALL) fails.
//
// `--dev` runs `next dev` on the app's pages only: development React reports
// mismatched attributes, which production React neither reports nor fixes.
// `--only <prefix>` checks the routes that start with it; that run is partial
// and does not report KNOWN rows that matched nothing.
//
// Each problem prints as `<route>: <kind>: <message>`. A problem that a KNOWN
// row matches is listed but does not fail the run; in a full run a KNOWN row
// that matches nothing fails it, so the list cannot go stale.
import { spawn, type ChildProcess } from "node:child_process"
import { existsSync } from "node:fs"
import path from "node:path"
import { setTimeout as sleep } from "node:timers/promises"

import { chromium } from "playwright"
import type { Page } from "playwright"

import { galleryExamples } from "../src/features/gallery/names.ts"

/** The app's own pages, checked with `next start` and with `--dev`. */
const APP_ROUTES: string[] = [
  "/",
  "/customers",
  "/customers/new",
  "/tasks",
  "/settings",
  "/components",
  "/playground",
  "/playground/conversation",
  "/server-components",
]

/**
 * Problems that are not ours to fix, matched against the whole
 * `<route>: <kind>: <message>` line. A row for an upstream example names its
 * route (`/examples/<name>/<Name>Example` and the `/components/<name>` page
 * that frames it) and the source line that causes it: src/examples/** is
 * vendored and not edited.
 */
const CALENDAR =
  "upstream's calendar-example.tsx:95 shows a month dropdown without a locale, which Calendar formats with the machine's (upstream ui/calendar.tsx:43, our calendar.tsx:77), and calendar-example.tsx:295 formats months with toLocaleString(\"default\")"

const KNOWN: { match: RegExp; reason: string }[] = [
  {
    match: /\/avatars\/shadcn\.jpg/,
    reason:
      "an image of shadcn's upstream examples that this app does not ship",
  },
  {
    match: /^\/examples\/calendar\/CalendarExample: hydration: /,
    reason: CALENDAR,
  },
  {
    match: /^\/components\/calendar: hydration: /,
    reason: `${CALENDAR} (the page frames CalendarExample)`,
  },
]

/** What to do on a route once it has loaded, to check a state behind a click. */
const STEPS: Record<string, (page: Page) => Promise<void>> = {}

const SERVER_ZONE = "UTC en-US"
const BROWSER = { locale: "th-TH", timezoneId: "Asia/Bangkok" }
const HYDRATION = /hydrat|#418|#423|#425|did not match/i
const PARALLEL = 4

const args = process.argv.slice(2)
const dev = args.includes("--dev")
const onlyAt = args.indexOf("--only")
const only = onlyAt === -1 ? undefined : args[onlyAt + 1]
if (onlyAt !== -1 && !only?.startsWith("/")) {
  console.error("--only needs a path prefix, such as /components")
  process.exit(2)
}
const unknown = args.filter(
  (arg, index) =>
    arg !== "--dev" &&
    arg !== "--only" &&
    !(onlyAt !== -1 && index === onlyAt + 1)
)
if (unknown.length > 0) {
  console.error(`Unknown arguments: ${unknown.join(" ")}`)
  process.exit(2)
}

const appDir = path.resolve(import.meta.dirname, "..")
const port = dev ? 3211 : 3210
const origin = `http://127.0.0.1:${port}`
const mode = `${dev ? "next dev" : "next start"}${only ? ", partial" : ""}`
const full = !dev && !only
const timeout = dev ? 180_000 : 60_000

function galleryRoutes() {
  return Object.entries(galleryExamples).flatMap(([name, entry]) => [
    `/components/${name}`,
    ...[...entry.ours, ...entry.upstream].map(
      (id) => `/examples/${name}/${id}`
    ),
  ])
}

const routes = (dev ? APP_ROUTES : [...APP_ROUTES, ...galleryRoutes()]).filter(
  (route) => !only || route.startsWith(only)
)
if (routes.length === 0) {
  console.error(`No route starts with ${only}`)
  process.exit(2)
}

if (!dev && !existsSync(path.join(appDir, ".next", "BUILD_ID"))) {
  console.error(
    "No build in apps/web/.next: run `TZ=UTC LC_ALL=en_US.UTF-8 pnpm --filter web build` first."
  )
  process.exit(2)
}

async function responds() {
  try {
    await fetch(origin, { signal: AbortSignal.timeout(2000) })
    return true
  } catch {
    return false
  }
}

function startServer() {
  const bin = path.join(appDir, "node_modules", "next", "dist", "bin", "next")
  const server = spawn(
    process.execPath,
    [bin, dev ? "dev" : "start", "-p", String(port), "-H", "127.0.0.1"],
    {
      cwd: appDir,
      env: { ...process.env, TZ: "UTC", LC_ALL: "en_US.UTF-8" },
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
    }
  )
  let output = ""
  server.stdout.on("data", (chunk: Buffer) => (output += chunk))
  server.stderr.on("data", (chunk: Buffer) => (output += chunk))
  return { server, output: () => output }
}

async function stopServer(server: ChildProcess) {
  if (server.exitCode !== null || server.pid === undefined) return
  const exited = new Promise((resolve) => server.once("exit", resolve))
  // The server's own children (next dev's workers) share its process group.
  process.kill(-server.pid, "SIGTERM")
  const done = await Promise.race([exited, sleep(5000, "timeout")])
  if (done === "timeout") process.kill(-server.pid, "SIGKILL")
}

async function waitUntilReady(server: ChildProcess, output: () => string) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`The server stopped while starting:\n${output()}`)
    }
    if (await responds()) return
    await sleep(250)
  }
  throw new Error(`The server did not answer in time:\n${output()}`)
}

/** Waits for the network to go quiet and each frame to have an idle moment. */
async function settle(page: Page) {
  await page.waitForLoadState("networkidle", { timeout })
  for (const frame of page.frames()) {
    await frame
      .evaluate(
        () => new Promise((resolve) => requestIdleCallback(() => resolve(null)))
      )
      .catch(() => {})
  }
}

function oneLine(text: string) {
  const line = text.replace(/\s+/g, " ").trim()
  return line.length > 400 ? `${line.slice(0, 400)}…` : line
}

// In development a hydration message ends with the diff, after a long path
// of components: keep its start and its end.
function hydrationLine(text: string) {
  const line = text
    .replace(/\s+at \S+ \(https?:[^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim()
  return line.length > 2400
    ? `${line.slice(0, 200)} … ${line.slice(-2000)}`
    : line
}

async function checkRoute(page: Page, route: string) {
  const problems = new Set<string>()
  // Only `message` is classified; `detail` (where it came from, a stack) is
  // printed after it.
  const report = (kind: string, message: string, detail = "") => {
    const hydration =
      (kind === "console" || kind === "pageerror") && HYDRATION.test(message)
    problems.add(
      hydration
        ? `${route}: hydration: ${hydrationLine(message + detail)}`
        : `${route}: ${kind}: ${oneLine(message + detail)}`
    )
  }
  page.on("console", (message) => {
    if (message.type() !== "error") return
    // Where it came from: for "Failed to load resource", the resource.
    const { url } = message.location()
    report("console", message.text(), url ? ` (at ${url})` : "")
  })
  page.on("pageerror", (error) =>
    report("pageerror", error.message, error.stack ? ` ${error.stack}` : "")
  )
  page.on("response", (response) => {
    const url = new URL(response.url())
    if (url.origin === origin && response.status() >= 400) {
      report(`http ${response.status()}`, `${url.pathname}${url.search}`)
    }
  })

  try {
    await page.goto(`${origin}${route}`, { waitUntil: "load", timeout })
    await settle(page)

    const rendered = await page
      .locator('meta[name="render-zone"]')
      .first()
      .getAttribute("content", { timeout: 1000 })
      .catch(() => null)
    if (rendered !== SERVER_ZONE) {
      report(
        "render-zone",
        `rendered in "${rendered ?? "(no meta)"}", not "${SERVER_ZONE}": build and serve with TZ=UTC LC_ALL=en_US.UTF-8`
      )
    }
    const browser = await page.evaluate(() => {
      const { timeZone, locale } = Intl.DateTimeFormat().resolvedOptions()
      return { timeZone, locale }
    })
    const [serverZone, serverLocale] = SERVER_ZONE.split(" ")
    if (browser.timeZone === serverZone || browser.locale === serverLocale) {
      report(
        "render-zone",
        `the browser runs in "${browser.timeZone} ${browser.locale}", which does not differ from the server's "${SERVER_ZONE}"`
      )
    }

    const step = STEPS[route]
    if (step) {
      await step(page)
      await settle(page)
    }
  } catch (error) {
    report("check", error instanceof Error ? error.message : String(error))
  }
  return [...problems]
}

if (await responds()) {
  console.error(
    `Something already answers on ${origin}: stop it first, so this run checks a server it started itself.`
  )
  process.exit(2)
}

const started = Date.now()
const { server, output } = startServer()
const stop = () => stopServer(server)
process.once("SIGINT", () => void stop().then(() => process.exit(130)))

const problems: string[] = []
try {
  await waitUntilReady(server, output)
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext(BROWSER)
    const queue = [...routes]
    await Promise.all(
      Array.from({ length: Math.min(PARALLEL, queue.length) }, async () => {
        for (let route = queue.shift(); route; route = queue.shift()) {
          const page = await context.newPage()
          problems.push(...(await checkRoute(page, route)))
          await page.close()
        }
      })
    )
  } finally {
    await browser.close()
  }
} finally {
  await stop()
}

const used = new Set<(typeof KNOWN)[number]>()
const known: string[] = []
const failures: string[] = []
// oxlint-disable-next-line unicorn/no-array-sort -- toSorted is not in this tsconfig's lib
for (const problem of [...problems].sort()) {
  const row = KNOWN.find((entry) => entry.match.test(problem))
  if (row) {
    used.add(row)
    known.push(`${problem} (known: ${row.reason})`)
  } else {
    failures.push(problem)
  }
}
if (full) {
  for (const row of KNOWN) {
    if (!used.has(row)) {
      failures.push(`KNOWN: ${row.match} matched nothing (${row.reason})`)
    }
  }
}

for (const line of known) console.log(line)
for (const line of failures) console.error(line)
const seconds = Math.round((Date.now() - started) / 1000)
console.log(`checked ${routes.length} routes (${mode}) in ${seconds}s`)
if (failures.length > 0) {
  console.error(`${failures.length} problems`)
  process.exit(1)
}
