import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Spinner } from "@athene-x/ui/components/spinner"

const meta = {
  title: "Components/Spinner",
  component: Spinner,
} satisfies Meta<typeof Spinner>

export default meta
type Story = StoryObj<typeof meta>

export const Status: Story = {
  play: async ({ canvas }) => {
    const status = canvas.getByRole("status")
    const glyph = status.querySelector("svg")!
    await expect(status).toHaveTextContent("Loading")
    await expect(canvas.getByText("Loading")).toHaveClass("sr-only")
    await expect(glyph).toHaveAttribute("aria-hidden", "true")
    await expect(getComputedStyle(glyph).animationName).toBe("spin")
    await expect(glyph).toHaveClass("motion-safe:animate-spin")
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Spinner size="sm" />
      <Spinner />
      <Spinner size="lg" />
    </div>
  ),
  play: async ({ canvas }) => {
    const widths = canvas
      .getAllByRole("status")
      .map(
        (status) => status.querySelector("svg")!.getBoundingClientRect().width
      )
    await expect(widths).toEqual([14, 16, 24])
  },
}

export const Decorative: Story = {
  render: () => (
    <Button disabled startIcon={<Spinner decorative size="sm" />}>
      Saving changes
    </Button>
  ),
  play: async ({ canvas }) => {
    const control = canvas.getByRole("button", { name: "Saving changes" })
    await expect(control).toBeDisabled()
    await expect(canvas.queryByRole("status")).toBeNull()
    await expect(control.querySelector("[data-slot=spinner]")).toHaveAttribute(
      "aria-hidden",
      "true"
    )
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  args: {
    showLabel: true,
    loadingLabel: "กำลังโหลดข้อมูลลูกค้าและประวัติการติดต่อ",
    render: <div className="w-full" />,
  },
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="w-28 bg-background p-2 text-foreground"
        >
          <Spinner {...args} />
        </div>
      ))}
    </div>
  ),
  play: async ({ args, canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    for (const status of canvas.getAllByRole("status")) {
      await expect(status.tagName).toBe("DIV")
      await expect(status).toHaveTextContent(args.loadingLabel!)
      await expect(status.scrollWidth).toBe(status.clientWidth)
      await expect(getComputedStyle(status.querySelector("svg")!).color).toBe(
        getComputedStyle(status.parentElement!).color
      )
    }
  },
}

export const VisibleLabel: Story = {
  args: { showLabel: true, loadingLabel: "Saving draft" },
  render: (args) => (
    <div className="grid gap-2">
      <Spinner {...args} />
      <output aria-label="Uploading files">
        <Spinner {...args} decorative loadingLabel="Uploading" />
      </output>
    </div>
  ),
  play: async ({ canvas }) => {
    const label = canvas.getByText("Saving draft")
    await expect(label).toBeVisible()
    await expect(label).not.toHaveClass("sr-only")
    await expect(label.closest("[role=status]")).toHaveAttribute(
      "data-slot",
      "spinner"
    )
    // A decorative spinner keeps its visible text but leaves the announcement
    // to the parent.
    const decorative = canvas.getByText("Uploading").parentElement!
    await expect(decorative).toHaveAttribute("aria-hidden", "true")
    await expect(decorative).not.toHaveAttribute("role")
    await expect(canvas.getAllByRole("status")).toHaveLength(2)
  },
}
