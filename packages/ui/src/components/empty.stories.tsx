import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconUsers } from "@tabler/icons-react"
import { expect, fn, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@athene-x/ui/components/empty"

const meta = {
  title: "Components/Empty",
  component: Empty,
} satisfies Meta<typeof Empty>

export default meta
type Story = StoryObj<typeof meta>

const addCustomer = fn()

export const WithAction: Story = {
  beforeEach: () => addCustomer.mockClear(),
  render: (args) => (
    <Empty {...args}>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconUsers />
        </EmptyMedia>
        <EmptyTitle render={<h2>No customers yet</h2>} />
        <EmptyDescription>Add a customer to get started.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={addCustomer}>Add customer</Button>
      </EmptyContent>
    </Empty>
  ),
  play: async ({ canvas, canvasElement }) => {
    const heading = canvas.getByRole("heading", { name: "No customers yet" })
    const action = canvas.getByRole("button", { name: "Add customer" })
    const media = canvasElement.querySelector("[data-slot=empty-media]")!
    await expect(media).toHaveAttribute("aria-hidden", "true")
    await expect(media.getBoundingClientRect().width).toBe(40)
    await expect(
      getComputedStyle(heading.closest("[data-slot=empty]")!).paddingLeft
    ).toBe("24px")
    await userEvent.tab()
    await expect(action).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(addCustomer).toHaveBeenCalledOnce()
  },
}

export const Compact: Story = {
  args: { size: "sm" },
  render: (args) => (
    <Empty {...args}>
      <EmptyTitle>No matches</EmptyTitle>
    </Empty>
  ),
  play: async ({ canvas, canvasElement }) => {
    const title = canvas.getByText("No matches")
    await expect(getComputedStyle(title).fontSize).toBe("16px")
    await expect(getComputedStyle(title.parentElement!).paddingLeft).toBe(
      "16px"
    )
    await expect(
      canvasElement.querySelectorAll("[data-slot^=empty-]")
    ).toHaveLength(1)
  },
}

export const Themed: Story = {
  args: { variant: "outline", size: "sm" },
  globals: { theme: "dark" },
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="w-36 bg-background p-2 text-foreground"
        >
          <Empty {...args}>
            <EmptyTitle>ไม่พบข้อมูลลูกค้าในตัวกรองที่เลือก</EmptyTitle>
            <EmptyDescription>ลองค้นหาอีกครั้ง</EmptyDescription>
          </Empty>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const panels = [...canvasElement.querySelectorAll("[data-slot=empty]")]
    await expect(
      panels.map((panel) => getComputedStyle(panel).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    for (const panel of panels) {
      await expect(panel.scrollWidth).toBe(panel.clientWidth)
      await expect(getComputedStyle(panel).borderTopStyle).toBe("dashed")
    }
  },
}
