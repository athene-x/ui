import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, waitFor } from "storybook/test"

import { inDark, REFERENCE_STYLE, referencePlay } from "./story"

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
