import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, waitFor } from "storybook/test"

import {
  inDark,
  parkPointer,
  REFERENCE_STYLE,
  referencePlay,
  releasePointer,
  underVitest,
  wait,
} from "./story"

const meta = {
  title: "Internal/Story",
  component: () => <p>Story helpers</p>,
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const ReferencePlayOnlyInNova: Story = {
  play: async () => {
    const wrapped = referencePlay(async () => {})
    await expect(wrapped !== undefined).toBe(
      __ATHENE_STYLE__ === REFERENCE_STYLE
    )
  },
}

export const DarkStoryIsDark: Story = inDark<Story>({
  play: async () => {
    await expect(document.documentElement.classList.contains("dark")).toBe(true)
  },
})

/**
 * Story tests must not depend on the network: some upstream examples load
 * remote images, and whether they load changes what axe sees. The browser
 * resolves only localhost, so a remote image ends as a failed load.
 */
export const RemoteHostsAreBlocked: Story = {
  render: () => <img src="https://github.com/shadcn.png" alt="" />,
  play: async ({ canvasElement }) => {
    const image = canvasElement.querySelector("img")
    if (!image) throw new Error("image not rendered")
    await waitFor(() => expect(image.complete).toBe(true))
    await expect(image.naturalWidth).toBe(0)
  },
}

const noPointer = async () => undefined

/**
 * A hover story checks the hovered colours only if `parkPointer` moved the
 * real pointer. Under Vitest it must, so without a pointer it throws rather
 * than let the story pass on the resting colours; in Storybook's UI, opened
 * by hand, there is none and it returns false.
 */
export const ParkPointerNeedsAPointerUnderVitest: Story = {
  beforeEach: () => releasePointer,
  render: () => <button type="button">Target</button>,
  play: async ({ canvas }) => {
    const target = canvas.getByRole("button", { name: "Target" })
    // The flag and the real pointer go together: a pointer only under Vitest.
    await expect(underVitest()).toBe(await parkPointer(target))
    if (underVitest()) {
      await expect(parkPointer(target, noPointer)).rejects.toThrow(
        /no real pointer under Vitest/
      )
    } else {
      await expect(parkPointer(target, noPointer)).resolves.toBe(false)
    }
  },
}

/** A block larger than any story's content, wherever the pointer was left. */
const pointerTarget = () => (
  <div data-testid="pointer-target" style={{ width: 300, height: 300 }} />
)

/**
 * The first of a pair: it leaves the real pointer over its content, as a
 * story that fails part way, or a real click, does.
 */
export const PointerLeftOverTheContent: Story = {
  render: pointerTarget,
  play: async ({ canvas }) => {
    const target = canvas.getByTestId("pointer-target")
    if (!(await parkPointer(target))) return
    await expect(target.matches(":hover")).toBe(true)
  },
}

/**
 * The second of the pair, and it has to stay right after the first: a story
 * starts with no element under the pointer, whatever ran before it, so
 * `…MatchesUpstream` and axe read resting colours. Only Vitest resets the
 * pointer; in Storybook's UI the developer's mouse may rest on the block.
 */
export const NextStoryStartsUnhovered: Story = {
  render: pointerTarget,
  play: async ({ canvas }) => {
    if (!underVitest()) return
    const target = canvas.getByTestId("pointer-target")
    // Chromium applies :hover under a resting pointer after the next frame.
    await wait(100)
    await expect(target.matches(":hover")).toBe(false)
  },
}

/**
 * A hover story reads colours right after `parkPointer`, so the helper waits
 * for the transitions the pointer started, however long a loaded machine
 * takes over them.
 */
export const ParkPointerWaitsForTransitions: Story = {
  beforeEach: () => releasePointer,
  render: () => (
    <button
      type="button"
      className="bg-white transition-colors duration-1000 hover:bg-black"
    >
      Slow
    </button>
  ),
  play: async ({ canvas }) => {
    const target = canvas.getByRole("button", { name: "Slow" })
    const colour = () => getComputedStyle(target).backgroundColor
    const resting = colour()
    if (!(await parkPointer(target))) return
    await expect(colour()).toBe("rgb(0, 0, 0)")
    await releasePointer()
    await expect(colour()).toBe(resting)
  },
}

/**
 * Tailwind must not scan legacy/ or upstream/: a class only the old code uses
 * would be generated and could hide a missing style class. The class is
 * assembled at runtime so that this file does not spell it out for Tailwind.
 */
export const LegacyClassesAreNotGenerated: Story = {
  render: () => (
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
  ),
  play: async ({ canvasElement }) => {
    const probe = canvasElement.querySelector<HTMLElement>(
      "[data-testid=legacy-probe]"
    )
    if (!probe) throw new Error("probe not rendered")
    await expect(getComputedStyle(probe).borderTopWidth).not.toBe("7px")
  },
}
