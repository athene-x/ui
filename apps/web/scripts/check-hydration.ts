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
import type { Page, Request } from "playwright"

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
 * `<route>: <kind>: <message>` line. A problem in a frame (the gallery's
 * examples) starts its message with `in <frame path>: `. A row is only for
 * an upstream example: src/examples/** is vendored and not edited. It names
 * the example's route, or its frame on the `/components/<name>` page, so
 * the same problem in an example of ours on that page still fails, and its
 * reason cites the source line that causes it.
 */
const CALENDAR =
  "upstream's calendar-example.tsx:95 shows a month dropdown without a locale, which Calendar formats with the machine's (upstream ui/calendar.tsx:43, our calendar.tsx:77); its months at calendar-example.tsx:295 (toLocaleString(\"default\")) would mismatch next"

const KNOWN: { match: RegExp; reason: string }[] = [
  {
    match:
      /^(?:\/examples\/sidebar\/SidebarIconExample: |\/components\/sidebar: [^:]+: in \/examples\/sidebar\/SidebarIconExample: ).*\/avatars\/shadcn\.jpg/,
    reason:
      "upstream's sidebar-icon-example.tsx:57 shows the avatar /avatars/shadcn.jpg, an image this app does not ship",
  },
  {
    match: /^\/examples\/calendar\/CalendarExample: hydration: /,
    reason: CALENDAR,
  },
  {
    match:
      /^\/components\/calendar: hydration: in \/examples\/calendar\/CalendarExample: /,
    reason: `${CALENDAR}, in its frame`,
  },
]

const STEP_TIMEOUT = 5000

/** Waits until `check` returns nothing; fails with what it last returned. */
async function waitUntil(
  what: string,
  check: () => Promise<string | undefined>
) {
  const deadline = Date.now() + STEP_TIMEOUT
  let last: string | undefined
  while (Date.now() < deadline) {
    last = await check()
    if (last === undefined) return
    await sleep(100)
  }
  throw new Error(`${what}: ${last}`)
}

/** The card ids each board column shows, in order, keyed by column name. */
function boardOf(page: Page) {
  return page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll("[data-slot=kanban-column]")].map(
        (column) => [
          column.getAttribute("aria-label") ?? "",
          [
            // Not the inert copy dnd-kit leaves behind while a drop animates.
            ...column.querySelectorAll(
              "[data-slot=kanban-card]:not([data-dnd-placeholder])"
            ),
          ].map((card) => card.getAttribute("data-card-id") ?? ""),
        ]
      )
    )
  )
}

function waitForBoard(
  page: Page,
  what: string,
  expected: Record<string, string[]>
) {
  return waitUntil(what, async () => {
    const board = await boardOf(page)
    return JSON.stringify(board) === JSON.stringify(expected)
      ? undefined
      : `the board is ${JSON.stringify(board)}, not ${JSON.stringify(expected)}`
  })
}

function waitForAnnouncement(page: Page, text: string) {
  const announcer = page.locator("[data-slot=kanban-announcer]")
  return waitUntil(`announce "${text}"`, async () => {
    const said = (await announcer.textContent()) ?? ""
    return said === text ? undefined : `it says "${said}"`
  })
}

/** Focuses a card's handle once the board can pick it up from the keyboard. */
async function focusHandle(page: Page, title: string) {
  const handle = page.getByRole("button", { name: `Move ${title}` })
  await handle.waitFor({ timeout: STEP_TIMEOUT })
  // The description arrives when dnd-kit has set the handle up; a Space
  // pressed before then is not a pick-up.
  await waitUntil(
    `the handle "Move ${title}" gets its instructions`,
    async () =>
      (await handle.evaluate((node) => node.getAttribute("aria-describedby")))
        ? undefined
        : "it has no aria-describedby"
  )
  await handle.focus()
}

// The board as data.ts starts it.
const TASK_BOARD = {
  Backlog: ["t-101"],
  "To do": ["t-102", "t-103"],
  "In progress": ["t-104"],
  Done: ["t-105"],
}
const PAYMENT = "Payment page times out on slow connections"
const PRIVACY = "Update the privacy policy for Thai PDPA"

/**
 * (a) A card moved by keyboard from To do to Done shows as Done on the
 * schedule. (b) With saving made to fail, a moved card goes back to where it
 * was and the other cards stay where they are.
 */
async function taskSteps(page: Page) {
  await waitForBoard(page, "the board starts as data.ts has it", TASK_BOARD)

  // (a) Space, two arrows to the right, Space.
  await focusHandle(page, PAYMENT)
  await page.keyboard.press("Space")
  await waitForAnnouncement(
    page,
    `Picked up ${PAYMENT}. It is in To do, position 1 of 2.`
  )
  await page.keyboard.press("ArrowRight")
  await waitForAnnouncement(
    page,
    `${PAYMENT} moved to In progress, position 1 of 2.`
  )
  await page.keyboard.press("ArrowRight")
  await waitForAnnouncement(page, `${PAYMENT} moved to Done, position 1 of 2.`)
  await page.keyboard.press("Space")
  await waitForAnnouncement(
    page,
    `Dropped ${PAYMENT} in Done, position 1 of 2.`
  )
  const moved = {
    ...TASK_BOARD,
    "To do": ["t-103"],
    Done: ["t-102", "t-105"],
  }
  await waitForBoard(page, "the card is in Done", moved)
  await waitUntil("focus stays on the moved card", async () =>
    (await page.evaluate(() =>
      Boolean(document.activeElement?.closest("[data-card-id=t-102]"))
    ))
      ? undefined
      : "focus is elsewhere"
  )

  // Leaving the tab unmounts the board. While the drop still animates,
  // dnd-kit 0.5.3 tears its manager down by setting state from an insertion
  // effect, which development React reports; a user sees the card land first.
  await waitUntil("the drop finishes", async () =>
    (await page.locator("[data-dropping], [data-dnd-placeholder]").count()) ===
    0
      ? undefined
      : "the card is still dropping"
  )
  await page.getByRole("tab", { name: "Schedule" }).click()
  const schedule = page.getByRole("region", { name: "Task schedule" })
  await schedule.waitFor({ timeout: STEP_TIMEOUT })
  // The bar, not the row's jump button in the list, which has the same name.
  await schedule
    .locator("[data-slot=gantt-bar]")
    .and(page.getByRole("button", { name: new RegExp(`^${PAYMENT}`) }))
    .click({ timeout: STEP_TIMEOUT })
  const sheet = page.getByRole("dialog", { name: PAYMENT })
  await sheet.waitFor({ timeout: STEP_TIMEOUT })
  const status = sheet
    .locator("[data-slot=description-list-item]")
    .filter({ hasText: "Status" })
    .locator("[data-slot=description-list-details]")
  await waitUntil("the sheet shows the status Done", async () => {
    const text = (await status.textContent())?.trim()
    return text === "Done" ? undefined : `the status is "${text}"`
  })
  await page.keyboard.press("Escape")
  await sheet.waitFor({ state: "hidden", timeout: STEP_TIMEOUT })

  // (b) A fresh board, a save that fails, one column to the right.
  await page.reload({ waitUntil: "load", timeout })
  await settle(page)
  await waitForBoard(page, "the board starts again after a reload", TASK_BOARD)
  const failing = page.getByRole("switch", { name: "Make saving fail" })
  await failing.click({ timeout: STEP_TIMEOUT })
  await waitUntil("the switch turns on", async () =>
    (await failing.getAttribute("aria-checked")) === "true"
      ? undefined
      : "it is off"
  )
  await focusHandle(page, PRIVACY)
  await page.keyboard.press("Space")
  await waitForAnnouncement(
    page,
    `Picked up ${PRIVACY}. It is in To do, position 2 of 2.`
  )
  await page.keyboard.press("ArrowRight")
  await waitForAnnouncement(
    page,
    `${PRIVACY} moved to In progress, position 2 of 2.`
  )
  await page.keyboard.press("Space")
  await waitForBoard(page, "the card is in In progress until the save fails", {
    ...TASK_BOARD,
    "To do": ["t-102"],
    "In progress": ["t-104", "t-103"],
  })
  await page
    .getByText("Couldn't move the task")
    .waitFor({ timeout: STEP_TIMEOUT })
  await waitForBoard(
    page,
    "the card goes back and the others stay where they are",
    TASK_BOARD
  )
}

/** What to do on a route once it has loaded, to check a state behind a click. */
const STEPS: Record<string, (page: Page) => Promise<void>> = {
  "/tasks": taskSteps,
}

/**
 * Runs in every frame before its scripts. In a frame (not the page), it
 * starts each console.error call with `in <frame path>:` and records the
 * message of each uncaught error, so a problem names the frame it came from.
 */
function FRAME_SCRIPT() {
  if (window === window.top) return
  const where = `in ${location.pathname}${location.search}:`
  const consoleError = console.error.bind(console)
  console.error = (...args: unknown[]) => consoleError(where, ...args)
  const recorded: string[] = []
  ;(window as { frameErrors?: string[] }).frameErrors = recorded
  addEventListener("error", (event) =>
    recorded.push(String(event.error?.message ?? event.message))
  )
  addEventListener("unhandledrejection", (event) =>
    recorded.push(String(event.reason?.message ?? event.reason))
  )
}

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

function framePath(url: string) {
  const { pathname, search } = new URL(url)
  return `${pathname}${search}`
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
    // Where it came from: for "Failed to load resource", the resource. A
    // frame's own console.error calls start with `in <frame path>:`
    // (FRAME_SCRIPT); the browser's messages name their resource instead.
    const { url } = message.location()
    // A same-origin resource that failed is reported by the response
    // listener, which knows its frame.
    if (
      message.text().startsWith("Failed to load resource") &&
      url?.startsWith(`${origin}/`)
    ) {
      return
    }
    report("console", message.text(), url ? ` (at ${url})` : "")
  })
  // An uncaught error does not say which frame threw it: it is matched to
  // what each frame recorded once the page has settled.
  const uncaught: Error[] = []
  page.on("pageerror", (error) => uncaught.push(error))
  // One entry per error a frame recorded: two frames may throw the same
  // message (production React's #418 has no details), and each is reported.
  const thrownIn: { message: string; frame: string }[] = []
  const recordFrames = async () => {
    for (const frame of page.frames()) {
      if (frame === page.mainFrame()) continue
      // Taken out of the frame, so a second call does not record it again.
      const messages = await frame
        .evaluate(() =>
          (window as { frameErrors?: string[] }).frameErrors?.splice(0)
        )
        .catch(() => undefined)
      for (const message of messages ?? []) {
        thrownIn.push({ message, frame: framePath(frame.url()) })
      }
    }
  }
  const requestIn = (request: Request) => {
    let frame
    try {
      frame = request.frame()
    } catch {}
    return frame && frame !== page.mainFrame()
      ? `in ${framePath(frame.url())}: `
      : ""
  }
  page.on("response", (response) => {
    const url = new URL(response.url())
    if (url.origin !== origin || response.status() < 400) return
    report(
      `http ${response.status()}`,
      `${requestIn(response.request())}${url.pathname}${url.search}`
    )
  })
  // A request that got no response at all (refused, reset, aborted).
  page.on("requestfailed", (request) => {
    const url = new URL(request.url())
    if (url.origin !== origin) return
    report(
      "requestfailed",
      `${requestIn(request)}${url.pathname}${url.search}`,
      ` (${request.failure()?.errorText ?? "no response"})`
    )
  })

  try {
    await page.goto(`${origin}${route}`, { waitUntil: "load", timeout })
    await settle(page)
    await recordFrames()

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
      await recordFrames()
    }
  } catch (error) {
    report("check", error instanceof Error ? error.message : String(error))
  }
  for (const error of uncaught) {
    const at = thrownIn.findIndex((entry) => entry.message === error.message)
    const frame = at === -1 ? undefined : thrownIn.splice(at, 1)[0]?.frame
    report(
      "pageerror",
      frame ? `in ${frame}: ${error.message}` : error.message,
      error.stack ? ` ${error.stack}` : ""
    )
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
    await context.addInitScript(FRAME_SCRIPT)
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
