import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, userEvent, waitFor } from "storybook/test"

import { Direction } from "@athene-x/ui/components/direction"
import { Input } from "@athene-x/ui/components/input"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@athene-x/ui/components/tabs"

const meta = {
  title: "Components/Tabs",
  component: Tabs,
} satisfies Meta<typeof Tabs>

export default meta
type Story = StoryObj<typeof meta>

export const ManualActivation: Story = {
  render: () => (
    <Tabs defaultValue="details">
      <TabsList aria-label="Customer">
        <TabsTrigger value="details">Details</TabsTrigger>
        <TabsTrigger value="invoices" disabled>
          Invoices
        </TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
      </TabsList>
      <TabsContent value="details">Customer details</TabsContent>
      <TabsContent value="activity">Recent activity</TabsContent>
    </Tabs>
  ),
  play: async ({ canvas }) => {
    const details = canvas.getByRole("tab", { name: "Details" })
    const invoices = canvas.getByRole("tab", { name: "Invoices" })
    const activity = canvas.getByRole("tab", { name: "Activity" })
    await expect(details.getBoundingClientRect().height).toBe(36)
    await userEvent.tab()
    await expect(details).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(invoices).toHaveFocus()
    await expect(invoices).toHaveAttribute("aria-disabled", "true")
    await userEvent.keyboard("{Enter}")
    await expect(details).toHaveAttribute("aria-selected", "true")
    await userEvent.keyboard("{ArrowRight}")
    await expect(activity).toHaveFocus()
    await expect(details).toHaveAttribute("aria-selected", "true")
    await userEvent.keyboard("{Enter}")
    await expect(activity).toHaveAttribute("aria-selected", "true")
    const panel = canvas.getByRole("tabpanel", { name: "Activity" })
    await expect(panel).toHaveTextContent("Recent activity")
    await expect(activity).toHaveAttribute("aria-controls", panel.id)
  },
}

export const PersistentPanel: Story = {
  render: () => (
    <Tabs defaultValue="draft">
      <TabsList aria-label="Workspace">
        <TabsTrigger value="draft">Draft</TabsTrigger>
        <TabsTrigger value="history">History</TabsTrigger>
      </TabsList>
      <TabsContent value="draft" keepMounted>
        <Input aria-label="Draft name" />
      </TabsContent>
      <TabsContent value="history">No changes yet.</TabsContent>
    </Tabs>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Draft name" })
    await userEvent.type(input, "Handover")
    await userEvent.click(canvas.getByRole("tab", { name: "History" }))
    await waitFor(() => expect(input).not.toBeVisible())
    await userEvent.click(canvas.getByRole("tab", { name: "Draft" }))
    await expect(input).toHaveValue("Handover")
  },
}

export const Vertical: Story = {
  globals: { theme: "dark" },
  render: () => (
    <Direction
      direction="rtl"
      data-theme="editorial"
      className="w-52 bg-background p-2 text-foreground"
    >
      <Tabs orientation="vertical" defaultValue="profile">
        <TabsList variant="line" aria-label="الحساب" activateOnFocus>
          <TabsTrigger value="profile" size="sm">
            الملف الشخصي
          </TabsTrigger>
          <TabsTrigger value="privacy" size="sm">
            الخصوصية
          </TabsTrigger>
        </TabsList>
        <TabsContent value="profile">إعدادات الملف الشخصي</TabsContent>
        <TabsContent value="privacy">إعدادات الخصوصية</TabsContent>
      </Tabs>
    </Direction>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const list = canvas.getByRole("tablist")
    await expect(list).toHaveAttribute("aria-orientation", "vertical")
    await expect(list.scrollWidth).toBe(list.clientWidth)
    await userEvent.tab()
    await userEvent.keyboard("{ArrowDown}")
    const privacy = canvas.getByRole("tab", { name: "الخصوصية" })
    await expect(privacy).toHaveFocus()
    await expect(privacy).toHaveAttribute("aria-selected", "true")
    await expect(getComputedStyle(privacy, "::after").width).toBe("2px")
  },
}
