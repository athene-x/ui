import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, userEvent, within } from "storybook/test"

import {
  Bubble,
  BubbleContent,
  BubbleGroup,
  BubbleReactions,
} from "@athene-x/ui/components/bubble"

const meta = { title: "Components/Bubble", component: Bubble } satisfies Meta<
  typeof Bubble
>
export default meta
type Story = StoryObj<typeof meta>

const variants = [
  "default",
  "secondary",
  "muted",
  "tinted",
  "outline",
  "ghost",
  "destructive",
] as const

export const Variants: Story = {
  render: () => (
    <BubbleGroup className="w-72">
      {variants.map((variant) => (
        <Bubble key={variant} variant={variant}>
          <BubbleContent>{variant}</BubbleContent>
        </Bubble>
      ))}
    </BubbleGroup>
  ),
  play: async ({ canvas }) => {
    const normal = canvas.getByText("default")
    await expect(getComputedStyle(normal).fontSize).toBe("14px")
    await expect(getComputedStyle(normal).paddingLeft).toBe("24px")
    await expect(getComputedStyle(canvas.getByText("ghost")).paddingLeft).toBe(
      "0px"
    )
    await expect(
      getComputedStyle(canvas.getByText("ghost")).backgroundColor
    ).toBe("rgba(0, 0, 0, 0)")
    for (const variant of variants.filter((value) => value !== "ghost")) {
      await expect(
        getComputedStyle(canvas.getByText(variant)).backgroundColor
      ).not.toBe("rgba(0, 0, 0, 0)")
    }
  },
}

export const NarrowWithAction: Story = {
  render: () => (
    <BubbleGroup className="w-44">
      <Bubble align="end" variant="outline" size="sm">
        <BubbleContent
          render={
            <a
              href="#customer"
              aria-label="CustomerNotificationPreferencesWithoutSpaces"
            />
          }
        >
          CustomerNotificationPreferencesWithoutSpaces
        </BubbleContent>
        <BubbleReactions side="top">
          <button type="button" aria-label="Helpful">
            👍
          </button>
        </BubbleReactions>
      </Bubble>
    </BubbleGroup>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: /WithoutSpaces/ })
    const bubble = link.closest('[data-slot="bubble"]')!
    const reactions = bubble.querySelector('[data-slot="bubble-reactions"]')!
    await expect(bubble.getBoundingClientRect().right).toBeCloseTo(
      bubble.parentElement!.getBoundingClientRect().right
    )
    await expect(getComputedStyle(link).paddingLeft).toBe("16px")
    await expect(link.scrollWidth).toBeLessThanOrEqual(link.clientWidth)
    await expect(reactions.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      link.getBoundingClientRect().top
    )
    await userEvent.tab()
    await expect(link).toHaveFocus()
    await expect(getComputedStyle(link).boxShadow).not.toBe("none")
    await userEvent.tab()
    await expect(
      within(bubble as HTMLElement).getByRole("button", { name: "Helpful" })
    ).toHaveFocus()
  },
}

function documentTheme(theme: "bold" | "soft" | "editorial") {
  return () => {
    const html = document.documentElement
    const previous = html.dataset.theme
    html.dataset.theme = theme
    return () => {
      if (previous === undefined) delete html.dataset.theme
      else html.dataset.theme = previous
    }
  }
}

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => (
    <Bubble variant="tinted">
      <BubbleContent>จะค้นหาอีเมลลูกค้าได้อย่างไร</BubbleContent>
      <BubbleReactions align="start">👍 2</BubbleReactions>
    </Bubble>
  ),
  play: async ({ canvas }) => {
    const content = canvas.getByText("จะค้นหาอีเมลลูกค้าได้อย่างไร")
    const reactions = canvas.getByText("👍 2")
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(content).borderTopWidth).toBe(
      getComputedStyle(html).getPropertyValue("--surface-border-width").trim()
    )
    await expect(reactions.getBoundingClientRect().left).toBeCloseTo(
      content.getBoundingClientRect().left
    )
    await expect(content.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      reactions.getBoundingClientRect().top
    )
  },
}
export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
