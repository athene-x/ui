// The guarantees of the test helpers (src/internal/test.tsx): the network is
// locked, the real pointer is moved and reset, and nothing a test leaves
// behind (hover, dark mode, portals, warnOnce's memory) reaches the next one.
// Pairs must stay next to each other, in this order: tests in a file run in
// order, and the second of a pair checks what the first left.
import { useState } from "react"
import { createPortal } from "react-dom"
import { expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import { warnOnce } from "../lib/warn"
import {
  parkPointer,
  releasePointer,
  render,
  silenceWarnings,
  spyOnConsole,
  wait,
} from "./test"

/**
 * Tests must not depend on the network: some upstream examples load remote
 * images, and whether they load changes what axe sees. The browser resolves
 * only localhost, so a remote image ends as a failed load.
 */
test("remote hosts are blocked", async () => {
  const { container } = await render(
    <img src="https://github.com/shadcn.png" alt="" />
  )
  const image = container.querySelector("img")
  if (!image) throw new Error("image not rendered")
  await expect.poll(() => image.complete).toBe(true)
  expect(image.naturalWidth).toBe(0)
})

const noPointer = async () => undefined

/**
 * A hover test checks the hovered colours only if `parkPointer` moved the
 * real pointer, so without a pointer it throws rather than let the test pass
 * on the resting colours.
 */
test("parkPointer needs a pointer", async () => {
  const { canvas } = await render(<button type="button">Target</button>)
  const target = canvas.getByRole("button", { name: "Target" })
  await parkPointer(target)
  expect(target.matches(":hover")).toBe(true)
  await expect(parkPointer(target, noPointer)).rejects.toThrow(
    /no real pointer/
  )
})

/** A block larger than any test's content, wherever the pointer was left. */
const pointerTarget = () => (
  <div data-testid="pointer-target" style={{ width: 300, height: 300 }} />
)

/**
 * The first of a pair: it leaves the real pointer over its content, as a
 * test that fails part way, or a real click, does.
 */
test("pointer left over the content", async () => {
  const { canvas } = await render(pointerTarget())
  const target = canvas.getByTestId("pointer-target")
  await parkPointer(target)
  expect(target.matches(":hover")).toBe(true)
})

/**
 * The second of the pair, and it has to stay right after the first: a test
 * starts with no element under the pointer, whatever ran before it, so a
 * colour read and axe see resting colours.
 */
test("next test starts unhovered", async () => {
  const { canvas } = await render(pointerTarget())
  const target = canvas.getByTestId("pointer-target")
  // Chromium applies :hover under a resting pointer after the next frame.
  await wait(100)
  expect(target.matches(":hover")).toBe(false)
})

/**
 * A hover test reads colours right after `parkPointer`, so the helper waits
 * for the transitions the pointer started, however long a loaded machine
 * takes over them.
 */
test("parkPointer waits for transitions", async () => {
  const { canvas } = await render(
    <button
      type="button"
      className="bg-white transition-colors duration-1000 hover:bg-black"
    >
      Slow
    </button>
  )
  const target = canvas.getByRole("button", { name: "Slow" })
  const colour = () => getComputedStyle(target).backgroundColor
  const resting = colour()
  await parkPointer(target)
  expect(colour()).toBe("rgb(0, 0, 0)")
  await releasePointer()
  expect(colour()).toBe(resting)
})

/**
 * Tailwind must not scan legacy/ or upstream/: a class only the old code uses
 * would be generated and could hide a missing style class. The class is
 * assembled at runtime so that this file does not spell it out for Tailwind.
 */
test("legacy classes are not generated", async () => {
  const { container } = await render(
    <div
      data-testid="legacy-probe"
      className={["border-(length:", "--control-border-width)"].join("")}
      style={
        {
          "--control-border-width": "7px",
          borderStyle: "solid",
        } as React.CSSProperties
      }
    />
  )
  const probe = container.querySelector<HTMLElement>(
    "[data-testid=legacy-probe]"
  )
  if (!probe) throw new Error("probe not rendered")
  expect(getComputedStyle(probe).borderTopWidth).not.toBe("7px")
})

/** The first of a pair: a test in dark mode. */
test("dark mode is on in a dark test", async () => {
  await render(<p>Dark</p>, { theme: "dark" })
  expect(document.documentElement.classList.contains("dark")).toBe(true)
})

/** The second of the pair: the next test starts light. */
test("dark does not leak", async () => {
  expect(document.documentElement.classList.contains("dark")).toBe(false)
  await render(<p>Light</p>)
  expect(document.documentElement.classList.contains("dark")).toBe(false)
})

/** The first of a pair: a portal and a node added by hand under `<body>`. */
test("a test leaves a portal and a stray node", async () => {
  await render(
    <div>{createPortal(<p data-testid="portal">Portal</p>, document.body)}</div>
  )
  const stray = document.createElement("p")
  stray.dataset.testid = "stray"
  document.body.append(stray)
  expect(document.querySelector("[data-testid=portal]")).not.toBeNull()
  expect(document.querySelector("[data-testid=stray]")).not.toBeNull()
})

/** The second of the pair: neither is left. */
test("portals are removed", () => {
  expect(document.querySelector("[data-testid=portal]")).toBeNull()
  expect(document.querySelector("[data-testid=stray]")).toBeNull()
})

const message = "test helpers: a message logged once"

/** The first of a pair: warnOnce logs its message and remembers it. */
test("warnOnce logs a message once", async () => {
  const restore = silenceWarnings()
  try {
    await render(<p>Warn</p>)
    warnOnce(message)
    warnOnce(message)
    expect(console.warn).toHaveBeenCalledTimes(1)
  } finally {
    restore()
  }
})

/**
 * The second of the pair: `render` forgot it, so it is logged again. The spy
 * is not `silenceWarnings`, which resets the set itself.
 */
test("warnings reset", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  try {
    await render(<p>Warn again</p>)
    warnOnce(message)
    expect(warn).toHaveBeenCalledWith(message)
  } finally {
    warn.mockRestore()
  }
})

function Counter() {
  const [count, setCount] = useState(0)
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      Clicked {count}
    </button>
  )
}

/**
 * Real events from `vitest/browser` reach React outside `act`; neither they
 * nor `render` may make React complain, since tests assert a quiet console.
 */
test("render and a real click log nothing", async () => {
  const restore = spyOnConsole()
  try {
    const { canvas } = await render(<Counter />)
    await userEvent.click(canvas.getByRole("button", { name: "Clicked 0" }))
    await expect
      .poll(() => canvas.queryByRole("button", { name: "Clicked 1" }))
      .not.toBeNull()
    expect(console.error).not.toHaveBeenCalled()
    expect(console.warn).not.toHaveBeenCalled()
  } finally {
    restore()
  }
})
