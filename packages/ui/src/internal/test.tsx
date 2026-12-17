// The helpers of the browser tests (src/**/*.browser.test.tsx) and of the
// smoke suite (src/internal/smoke.test.tsx). Importing this file loads the
// page's styles and cleans up after every test.
/// <reference types="vite/client" />
import {
  queries,
  waitFor,
  within,
  type BoundFunctions,
} from "@testing-library/dom"
import axe from "axe-core"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, vi } from "vitest"

import "./test.css"

// Turns on the `style-<style>:` variant of the style being rendered, as the
// demo app's root layout does. cleanup leaves it in place.
document.documentElement.classList.add(`style-${__ATHENE_STYLE__}`)

export type Rendered = {
  /** The element the test's UI is mounted in. */
  container: HTMLElement
  /** Testing Library's queries bound to `container`. */
  canvas: BoundFunctions<typeof queries>
  rerender(ui: React.ReactElement): Promise<void>
  unmount(): Promise<void>
}

/** What `<body>` held before any test ran: never removed by `cleanup`. */
const untouched = new Set<Node>(document.body.childNodes)

const mounted = new Set<{ root: Root; container: HTMLElement }>()

/**
 * Runs a React update inside `act`, with React's act environment set only for
 * that call: a test then drives the page with real events, which React
 * would otherwise report as updates outside `act`.
 */
async function inAct(work: () => void) {
  const flags = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  const previous = flags.IS_REACT_ACT_ENVIRONMENT
  flags.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(async () => work())
  } finally {
    flags.IS_REACT_ACT_ENVIRONMENT = previous
  }
}

/** The page decoration every test renders in. */
function Page({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background p-4 font-sans text-foreground antialiased">
      {children}
    </div>
  )
}

/**
 * Mounts `ui` in a fresh element under `<body>`, in light or dark mode, with
 * the real pointer moved off the page and `warnOnce` reset first.
 */
export async function render(
  ui: React.ReactElement,
  options: { theme?: "light" | "dark" } = {}
): Promise<Rendered> {
  await releasePointer()
  resetWarnings()
  document.documentElement.classList.toggle("dark", options.theme === "dark")
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container)
  const entry = { root, container }
  mounted.add(entry)
  await inAct(() => root.render(<Page>{ui}</Page>))
  return {
    container,
    canvas: within(container),
    rerender: (next) => inAct(() => root.render(<Page>{next}</Page>)),
    unmount: async () => {
      mounted.delete(entry)
      await inAct(() => root.unmount())
      container.remove()
    },
  }
}

/**
 * Unmounts every rendered tree, removes whatever else a test left under
 * `<body>` (portals, toasts) and turns dark mode off. Runs after every test.
 */
export async function cleanup(): Promise<void> {
  for (const entry of mounted) {
    await inAct(() => entry.root.unmount())
    entry.container.remove()
  }
  mounted.clear()
  // A copy: removing a node changes the live NodeList.
  for (const node of Array.from(document.body.childNodes)) {
    if (!untouched.has(node)) node.remove()
  }
  document.documentElement.classList.remove("dark")
}

afterEach(cleanup)

export function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Waits for the animations and transitions running on `element` itself (not
 * on the elements inside it), so that its colours are final.
 */
export async function settled(element: Element): Promise<void> {
  await Promise.all(element.getAnimations().map((motion) => motion.finished))
}

/** The element's border box, relative to the viewport. */
export function box(element: Element): DOMRect {
  return element.getBoundingClientRect()
}

/**
 * Forgets the messages `warnOnce` has logged, so a test that expects a
 * warning sees it whatever ran before, and again when it runs twice. The set
 * lives under a global symbol (src/lib/warn.ts) rather than an export, so
 * the shipped `warn` item has nothing a client could call by accident.
 */
export function resetWarnings() {
  ;(globalThis as { [key: symbol]: Set<string> | undefined })[
    Symbol.for("athene-x.warn-once")
  ]?.clear()
}

/**
 * For a test that triggers a warning on purpose: it is asserted, not shown.
 * Use as `beforeEach(silenceWarnings)`; it returns the cleanup.
 */
export function silenceWarnings() {
  resetWarnings()
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  return () => warn.mockRestore()
}

/**
 * Watches console.error and console.warn (Base UI reports misuse there)
 * without hiding them. Use as `beforeEach(spyOnConsole)`; it returns the
 * cleanup.
 */
export function spyOnConsole() {
  const error = vi.spyOn(console, "error")
  const warn = vi.spyOn(console, "warn")
  return () => {
    error.mockRestore()
    warn.mockRestore()
  }
}

/** Waits until no element with `role` is left on the page. */
export async function expectClosed(role: "dialog" | "alertdialog" = "dialog") {
  await waitFor(() =>
    expect(within(document.body).queryByRole(role)).toBeNull()
  )
}

export type Snapshot = {
  tag: string
  slot: string | undefined
  /** x, y, width and height, relative to the root's box, rounded. */
  box: number[]
  values: Record<string, string>
}[]

/**
 * Every computed property and the box of an element and each element inside
 * it, in document order. Boxes are relative to the element, so two copies
 * side by side compare equal.
 */
export function snapshot(root: HTMLElement): Snapshot {
  const origin = root.getBoundingClientRect()
  const parts = [root, ...root.querySelectorAll<HTMLElement>("*")]
  return parts.map((part) => {
    const style = getComputedStyle(part)
    const values: Record<string, string> = {}
    for (const name of style) values[name] = style.getPropertyValue(name)
    const rect = part.getBoundingClientRect()
    return {
      tag: part.tagName,
      slot: part.dataset.slot,
      box: [rect.x - origin.x, rect.y - origin.y, rect.width, rect.height].map(
        Math.round
      ),
      values,
    }
  })
}

/**
 * Asserts that two snapshots have the same parts (tag and slot, in order),
 * the same computed properties and the same boxes; a failure lists every
 * difference by part.
 */
export async function expectSameSnapshot(ours: Snapshot, theirs: Snapshot) {
  expect(ours.map(({ tag, slot }) => [tag, slot])).toEqual(
    theirs.map(({ tag, slot }) => [tag, slot])
  )
  const differences = ours.flatMap((part, index) => {
    const other = theirs[index]!
    const found = Object.keys({ ...part.values, ...other.values })
      .filter((name) => part.values[name] !== other.values[name])
      .map((name) => `${name}: ${part.values[name]} vs ${other.values[name]}`)
    if (part.box.join() !== other.box.join()) {
      found.push(`box: ${part.box.join()} vs ${other.box.join()}`)
    }
    return found.map((text) => `${index} ${part.slot ?? part.tag}: ${text}`)
  })
  expect(differences).toEqual([])
}

type PointerEvents = {
  hover: (
    element: Element,
    options?: { position?: { x: number; y: number } }
  ) => Promise<void>
}

/**
 * Waits for every CSS transition running in the document: those the pointer
 * started are not only the reached element's, as its ancestors and group
 * react too. A fixed delay is too short on a loaded machine.
 */
async function transitionsEnd() {
  await Promise.allSettled(
    document
      .getAnimations()
      .filter((animation) => animation instanceof CSSTransition)
      .map((animation) => animation.finished)
  )
}

// Testing Library's hover only dispatches events; `:hover` needs the real
// pointer, which Vitest's browser mode moves.
async function pointer(): Promise<PointerEvents | undefined> {
  return (await import("vitest/browser")).userEvent as PointerEvents
}

/**
 * Moves the real pointer over `element`, waits for the transitions it starts
 * and leaves it there, so a check that follows (axe, a computed colour) sees
 * the hovered look. Throws when there is no real pointer, so that a hover
 * test cannot pass on the resting colours. `render` moves the pointer off
 * the page again before the next test. `load` is for the helper's own test.
 */
export async function parkPointer(
  element: Element,
  load: () => Promise<PointerEvents | undefined> = pointer
): Promise<void> {
  const events = await load()
  if (!events) {
    throw new Error(
      "parkPointer: no real pointer (vitest/browser's userEvent did not load), so :hover cannot be set"
    )
  }
  await events.hover(element)
  await transitionsEnd()
}

/**
 * Moves the real pointer off the page's content. Throws when there is no real
 * pointer, as `parkPointer` does, so the next test cannot start hovered.
 */
export async function releasePointer() {
  const events = await pointer()
  if (!events) {
    throw new Error(
      "releasePointer: no real pointer (vitest/browser's userEvent did not load)"
    )
  }
  // Not `unhover`: it moves the pointer to the centre of <body>, which is
  // over the next test's content, and once left an upstream example's hover
  // colour for axe to check. The page's top-left corner holds no content.
  await events.hover(document.documentElement, { position: { x: 0, y: 0 } })
  await transitionsEnd()
}

/**
 * The Example scaffold's title (src/internal/example.tsx) is dev-only page
 * chrome, not a shipped component. The selector matches only that title div,
 * never anything inside [data-slot="example-content"].
 */
const EXAMPLE_TITLE = '[data-slot="example"] > div:not([data-slot])'

/**
 * Axe's violations inside `context`, without the Example scaffold's title.
 * The rule set is axe's default but `region`: a component rendered alone
 * sits in no landmark. `disabledRules` is for
 * the smoke suite's recorded exceptions of upstream's examples only.
 */
export async function axeViolations(
  context: axe.ElementContext,
  disabledRules: readonly string[] = []
): Promise<axe.Result[]> {
  // A context object keeps its own include and exclude; anything else is
  // what to include.
  const own =
    typeof context === "object" &&
    context !== null &&
    !(context instanceof Node) &&
    ("include" in context || "exclude" in context)
      ? (context as { include?: unknown; exclude?: unknown })
      : { include: context }
  const scope = {
    ...own,
    exclude: [EXAMPLE_TITLE, ...[own.exclude ?? []].flat()],
  } as axe.ContextObject
  axe.reset()
  const rules: axe.RuleObject = { region: { enabled: false } }
  for (const rule of disabledRules) rules[rule] = { enabled: false }
  const result = await axe.run(scope, { rules })
  return result.violations
}

/** Fails with each violation axe finds in `root` (the whole page by default). */
export async function expectNoAxeViolations(
  root: Element = document.body
): Promise<void> {
  const violations = await axeViolations(root)
  expect(
    violations.map(
      (violation) =>
        `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`
    )
  ).toEqual([])
}
