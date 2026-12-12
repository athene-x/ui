import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"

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
