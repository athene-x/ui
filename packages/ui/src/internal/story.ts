import { expect, screen, spyOn, waitFor } from "storybook/test"

import type { StyleName } from "../../scripts/styles"

/** The style whose DOM-level checks run; the other styles only render. */
export const REFERENCE_STYLE: StyleName = "nova"

/**
 * Returns the play function in the reference style and undefined in every
 * other one. Behaviour is identical across styles, so it is asserted once.
 */
export function referencePlay<T>(play: T): T | undefined {
  return __ATHENE_STYLE__ === REFERENCE_STYLE ? play : undefined
}

/** The same story with `globals.theme` set to "dark". */
export function inDark<S extends { globals?: Record<string, unknown> }>(
  story: S
): S {
  return { ...story, globals: { ...story.globals, theme: "dark" } }
}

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
 * Forgets the messages `warnOnce` has logged, so a story that expects a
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
 * For a story that triggers a warning on purpose: it is asserted, not shown.
 * Use as `beforeEach`; it returns the cleanup.
 */
export function silenceWarnings() {
  resetWarnings()
  const warn = spyOn(console, "warn").mockImplementation(() => {})
  return () => warn.mockRestore()
}

/**
 * Watches console.error and console.warn (Base UI reports misuse there)
 * without hiding them. Use as `beforeEach`; it returns the cleanup.
 */
export function spyOnConsole() {
  const error = spyOn(console, "error")
  const warn = spyOn(console, "warn")
  return () => {
    error.mockRestore()
    warn.mockRestore()
  }
}

/** Waits until no element with `role` is left on the page. */
export async function expectClosed(role: "dialog" | "alertdialog" = "dialog") {
  await waitFor(() => expect(screen.queryByRole(role)).toBeNull())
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
  await expect(ours.map(({ tag, slot }) => [tag, slot])).toEqual(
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
  await expect(differences).toEqual([])
}

type PointerEvents = {
  hover: (
    element: Element,
    options?: { position?: { x: number; y: number } }
  ) => Promise<void>
}

/**
 * Whether the story runs in Vitest's browser mode, which sets this flag on
 * the page before any test file loads. Storybook's UI does not.
 */
export function underVitest(): boolean {
  return Reflect.get(globalThis, "__vitest_browser__") === true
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

// Testing-library's hover only dispatches events; `:hover` needs the real
// pointer, which Vitest's browser mode moves. Elsewhere (Storybook's UI) the
// import throws and there is no real pointer to move.
async function pointer(): Promise<PointerEvents | undefined> {
  try {
    return (await import("vitest/browser")).userEvent as PointerEvents
  } catch {
    return undefined
  }
}

/**
 * Moves the real pointer over `element`, waits for the transitions it starts
 * and leaves it there, so axe, which runs after `play`, checks the hovered
 * colours. Returns false where there is
 * no real pointer (Storybook's UI); under Vitest it throws instead, so that a
 * hover story cannot pass on the resting colours. Pair it with
 * `releasePointer` as the story's cleanup, so the next story does not start
 * under a parked pointer. `load` is for the helper's own story.
 */
export async function parkPointer(
  element: Element,
  load: () => Promise<PointerEvents | undefined> = pointer
): Promise<boolean> {
  const events = await load()
  if (!events) {
    if (underVitest()) {
      throw new Error(
        "parkPointer: no real pointer under Vitest (vitest/browser's userEvent did not load), so :hover cannot be set"
      )
    }
    return false
  }
  await events.hover(element)
  await transitionsEnd()
  return true
}

/** Moves the real pointer off the page's content, if there is one. */
export async function releasePointer() {
  // Not `unhover`: it moves the pointer to the centre of <body>, which is
  // over the next story's content, and once left an upstream example's hover
  // colour for axe to check. The page's top-left corner holds no content.
  await (
    await pointer()
  )?.hover(document.documentElement, {
    position: { x: 0, y: 0 },
  })
  await transitionsEnd()
}
