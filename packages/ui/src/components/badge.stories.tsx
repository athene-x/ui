import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconCircleCheck } from "@tabler/icons-react"
import { expect, userEvent } from "storybook/test"

import { Badge } from "@athene-x/ui/components/badge"

const meta = {
  title: "Components/Badge",
  component: Badge,
  args: { children: "Active" },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

const appearances = ["soft", "solid", "outline"] as const
const variants = [
  "neutral",
  "brand",
  "success",
  "warning",
  "destructive",
] as const

export const Variants: Story = {
  render: () => (
    <div className="grid gap-2">
      {appearances.map((appearance) => (
        <div key={appearance} className="flex flex-wrap gap-2">
          {variants.map((variant) => (
            <Badge key={variant} appearance={appearance} variant={variant}>
              {appearance} {variant}
            </Badge>
          ))}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const soft = canvas.getByText("soft success")
    const solid = canvas.getByText("solid success")
    const outline = canvas.getByText("outline success")
    await expect(getComputedStyle(soft).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    )
    await expect(getComputedStyle(soft).backgroundColor).not.toBe(
      getComputedStyle(solid).backgroundColor
    )
    await expect(getComputedStyle(outline).backgroundColor).toBe(
      "rgba(0, 0, 0, 0)"
    )
    await expect(getComputedStyle(outline).borderTopColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    )
  },
}

export const DarkVariants: Story = {
  ...Variants,
  globals: { theme: "dark" },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="bg-background p-2">
          <Badge>โปรแกรมสมาชิก</Badge>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const badges = canvas.getAllByText("โปรแกรมสมาชิก")
    await expect(
      badges.map((badge) => getComputedStyle(badge).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    await expect(
      new Set(badges.map((badge) => getComputedStyle(badge).backgroundColor))
        .size
    ).toBe(3)
  },
}

export const Link: Story = {
  render: () => (
    <Badge
      size="sm"
      variant="success"
      render={
        <a href="#active">
          <IconCircleCheck aria-hidden="true" />
          Active members
        </a>
      }
    />
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Active members" })
    await userEvent.tab()
    await expect(link).toHaveFocus()
    await expect(getComputedStyle(link).boxShadow).not.toBe("none")
    await expect(link.getBoundingClientRect().height).toBe(20)
  },
}

export const Narrow: Story = {
  args: { children: "PendingCustomerVerification" },
  render: (args) => (
    <div className="w-24">
      <Badge {...args} variant="warning" />
    </div>
  ),
  play: async ({ args, canvas }) => {
    const badge = canvas.getByText(String(args.children))
    await expect(badge.scrollWidth).toBe(badge.clientWidth)
    await expect(badge.getBoundingClientRect().height).toBeGreaterThan(24)
  },
}

export const Attributes: Story = {
  render: () => (
    <div className="flex gap-2">
      <Badge>Draft</Badge>
      <Badge
        appearance="outline"
        variant="brand"
        size="sm"
        className="uppercase"
        render={
          <a href="#beta" className="tracking-wide" data-size="custom">
            Beta
          </a>
        }
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const badge = canvas.getByText("Draft")
    await expect(badge.tagName).toBe("SPAN")
    await expect(badge).toHaveAttribute("data-slot", "badge")
    await expect(badge).toHaveAttribute("data-appearance", "soft")
    await expect(badge).toHaveAttribute("data-variant", "neutral")
    await expect(badge).toHaveAttribute("data-size", "default")
    await expect(badge.getBoundingClientRect().height).toBe(24)

    // Class names merge; the rendered element's own props win.
    const link = canvas.getByRole("link", { name: "Beta" })
    await expect(link).toHaveClass("uppercase", "tracking-wide")
    await expect(link).toHaveAttribute("data-slot", "badge")
    await expect(link).toHaveAttribute("data-appearance", "outline")
    await expect(link).toHaveAttribute("data-variant", "brand")
    await expect(link).toHaveAttribute("data-size", "custom")
  },
}
