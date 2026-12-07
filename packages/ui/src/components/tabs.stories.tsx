import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconBell, IconLock, IconUser } from "@tabler/icons-react"
import { useState } from "react"
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test"

import { Badge } from "@athene-x/ui/components/badge"
import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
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

export const LineVariantOverflow: Story = {
  render: () => (
    <div className="w-48">
      <Tabs defaultValue="overview">
        <TabsList variant="line" aria-label="Project">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="invitations">Invitations</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole("tablist")
    const tabs = canvas.getAllByRole("tab")
    const tops = new Set(tabs.map((tab) => tab.getBoundingClientRect().top))
    await expect(tops.size).toBe(1)
    await expect(list.scrollWidth).toBeGreaterThan(list.clientWidth)
    await expect(list.getBoundingClientRect().width).toBe(192)
    for (const tab of tabs) {
      await expect(tab.getBoundingClientRect().height).toBe(
        tabs[0]!.getBoundingClientRect().height
      )
    }
  },
}

export const LineVariant: Story = {
  render: () => (
    <Tabs defaultValue="overview">
      <TabsList variant="line" aria-label="Project">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="members">Members</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">Project overview</TabsContent>
      <TabsContent value="members">Project members</TabsContent>
      <TabsContent value="settings">Project settings</TabsContent>
    </Tabs>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole("tablist")
    const overview = canvas.getByRole("tab", { name: "Overview" })
    const members = canvas.getByRole("tab", { name: "Members" })
    await expect(list).toHaveAttribute("data-variant", "line")
    await expect(getComputedStyle(list).boxShadow).toContain("inset")
    await expect(getComputedStyle(list).backgroundColor).toBe(
      "rgba(0, 0, 0, 0)"
    )
    await expect(getComputedStyle(overview).backgroundColor).toBe(
      "rgba(0, 0, 0, 0)"
    )
    const indicator = getComputedStyle(overview, "::after")
    await expect(indicator.position).toBe("absolute")
    await expect(indicator.height).toBe("2px")
    await expect(indicator.backgroundColor).not.toBe("rgba(0, 0, 0, 0)")
    const listBox = list.getBoundingClientRect()
    await expect(listBox.width).toBe(
      list.parentElement!.getBoundingClientRect().width
    )
    const indicatorBottom =
      overview.getBoundingClientRect().bottom -
      parseFloat(getComputedStyle(overview).borderBottomWidth) -
      parseFloat(indicator.bottom)
    await expect(indicatorBottom).toBe(listBox.bottom)
    await expect(getComputedStyle(members, "::after").backgroundColor).toBe(
      "rgba(0, 0, 0, 0)"
    )
    await expect(getComputedStyle(members).color).not.toBe(
      getComputedStyle(overview).color
    )
    const labelLeft = () => {
      const range = document.createRange()
      range.selectNodeContents(members)
      return range.getBoundingClientRect().left
    }
    const before = labelLeft()
    await userEvent.click(members)
    await expect(labelLeft()).toBe(before)
    await expect(getComputedStyle(members, "::after").height).toBe("2px")
    await expect(getComputedStyle(overview, "::after").backgroundColor).toBe(
      "rgba(0, 0, 0, 0)"
    )
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <Tabs defaultValue="profile">
        <TabsList aria-label="Account">
          <TabsTrigger value="profile">
            <IconUser />
            Profile
          </TabsTrigger>
          <TabsTrigger value="security">
            <IconLock />
            Security
          </TabsTrigger>
          <TabsTrigger value="alerts">
            <IconBell />
            Alerts
          </TabsTrigger>
        </TabsList>
        <TabsContent value="profile">Profile settings</TabsContent>
        <TabsContent value="security">Security settings</TabsContent>
        <TabsContent value="alerts">Alert settings</TabsContent>
      </Tabs>
      <Tabs defaultValue="day">
        <TabsList aria-label="Range">
          <TabsTrigger value="day" size="sm">
            Day
          </TabsTrigger>
          <TabsTrigger value="week" size="sm">
            Week
          </TabsTrigger>
          <TabsTrigger value="month" size="sm">
            Month
          </TabsTrigger>
        </TabsList>
        <TabsContent value="day">Today</TabsContent>
        <TabsContent value="week">This week</TabsContent>
        <TabsContent value="month">This month</TabsContent>
      </Tabs>
    </div>
  ),
  play: async ({ canvas }) => {
    const profile = canvas.getByRole("tab", { name: "Profile" })
    const day = canvas.getByRole("tab", { name: "Day" })
    await expect(profile.getBoundingClientRect().height).toBe(36)
    await expect(day.getBoundingClientRect().height).toBe(32)
    await expect(getComputedStyle(profile).paddingLeft).toBe("12px")
    await expect(getComputedStyle(day).paddingLeft).toBe("10px")
    const icon = profile.querySelector("svg")!
    await expect(icon.getBoundingClientRect().width).toBe(16)
    await expect(getComputedStyle(icon).pointerEvents).toBe("none")
    const [account, range] = canvas.getAllByRole("tablist")
    await expect(account!.getBoundingClientRect().height).toBe(44)
    await expect(range!.getBoundingClientRect().height).toBe(40)
  },
}

const steps = ["cart", "shipping", "payment"] as const

export const Controlled: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn")
    const error = spyOn(console, "error")
    return () => {
      warn.mockRestore()
      error.mockRestore()
    }
  },
  args: { onValueChange: fn() },
  render: function ControlledTabs(args) {
    const [step, setStep] = useState<(typeof steps)[number]>("cart")
    const next = steps[steps.indexOf(step) + 1]
    return (
      <Tabs
        {...args}
        value={step}
        onValueChange={(value, details) => {
          setStep(value as (typeof steps)[number])
          args.onValueChange?.(value, details)
        }}
      >
        <TabsList aria-label="Checkout">
          <TabsTrigger value="cart">Cart</TabsTrigger>
          <TabsTrigger value="shipping">Shipping</TabsTrigger>
          <TabsTrigger value="payment">Payment</TabsTrigger>
        </TabsList>
        {steps.map((value) => (
          <TabsContent
            key={value}
            value={value}
            className="flex flex-col gap-3"
          >
            <p>Step: {value}</p>
            <Button
              className="self-start"
              disabled={!next}
              onClick={() => next && setStep(next)}
            >
              Continue
            </Button>
          </TabsContent>
        ))}
      </Tabs>
    )
  },
  play: async ({ args, canvas }) => {
    const shipping = canvas.getByRole("tab", { name: "Shipping" })
    await userEvent.click(canvas.getByRole("button", { name: "Continue" }))
    await expect(shipping).toHaveAttribute("aria-selected", "true")
    await expect(
      await canvas.findByRole("tabpanel", { name: "Shipping" })
    ).toHaveTextContent("Step: shipping")
    await waitFor(() => expect(canvas.getAllByRole("tabpanel")).toHaveLength(1))
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.click(canvas.getByRole("tab", { name: "Payment" }))
    await expect(args.onValueChange).toHaveBeenCalledWith(
      "payment",
      expect.anything()
    )
    await waitFor(() => expect(canvas.getAllByRole("tabpanel")).toHaveLength(1))
    await expect(
      canvas.getByRole("button", { name: "Continue" })
    ).toBeDisabled()
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  },
}

const thaiSections = [
  "ข้อมูลทั่วไปของลูกค้า",
  "ประวัติการสั่งซื้อย้อนหลัง",
  "ใบแจ้งหนี้ที่ค้างชำระ",
  "เอกสารแนบและสัญญา",
  "บันทึกการติดต่อ",
]

export const Wrapping: Story = {
  render: () => (
    <div className="w-72">
      <Tabs defaultValue={thaiSections[0]}>
        <TabsList aria-label="ลูกค้า">
          {thaiSections.map((section) => (
            <TabsTrigger key={section} value={section}>
              {section}
            </TabsTrigger>
          ))}
        </TabsList>
        {thaiSections.map((section) => (
          <TabsContent key={section} value={section}>
            {section} ของบริษัทตัวอย่างจำกัดมหาชนที่มีชื่อยาวมาก
            REF-0000000000000000000000000000001
          </TabsContent>
        ))}
      </Tabs>
    </div>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByRole("tablist")
    const root = list.closest<HTMLElement>("[data-slot=tabs]")!
    await expect(list.getBoundingClientRect().height).toBeGreaterThan(80)
    await expect(list.getBoundingClientRect().width).toBeLessThanOrEqual(288)
    await expect(list.scrollWidth).toBe(list.clientWidth)
    await expect(root.scrollWidth).toBe(root.clientWidth)
    const panel = canvas.getByRole("tabpanel")
    await expect(panel.scrollWidth).toBe(panel.clientWidth)
    await expect(panel.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      list.getBoundingClientRect().bottom
    )
    const tabs = canvas.getAllByRole("tab")
    await expect(tabs[0]!.getBoundingClientRect().top).toBeLessThan(
      tabs[4]!.getBoundingClientRect().top
    )
    for (const tab of tabs) {
      await expect(tab.scrollWidth).toBe(tab.clientWidth)
    }
  },
}

export const KeyboardNavigation: Story = {
  render: () => (
    <Tabs defaultValue="inbox">
      <TabsList aria-label="Mail" activateOnFocus>
        <TabsTrigger value="inbox">Inbox</TabsTrigger>
        <TabsTrigger value="sent">Sent</TabsTrigger>
        <TabsTrigger value="archive">Archive</TabsTrigger>
      </TabsList>
      <TabsContent value="inbox">No new mail.</TabsContent>
      <TabsContent value="sent">Nothing sent today.</TabsContent>
      <TabsContent value="archive">Archive is empty.</TabsContent>
    </Tabs>
  ),
  play: async ({ canvas }) => {
    const inbox = canvas.getByRole("tab", { name: "Inbox" })
    const sent = canvas.getByRole("tab", { name: "Sent" })
    const archive = canvas.getByRole("tab", { name: "Archive" })
    await userEvent.tab()
    await expect(inbox).toHaveFocus()
    await expect(getComputedStyle(inbox).boxShadow).not.toBe("none")
    await userEvent.keyboard("{ArrowLeft}")
    await expect(archive).toHaveFocus()
    await expect(archive).toHaveAttribute("aria-selected", "true")
    await userEvent.keyboard("{Home}")
    await expect(inbox).toHaveFocus()
    await expect(inbox).toHaveAttribute("aria-selected", "true")
    await userEvent.keyboard("{End}")
    await expect(archive).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(inbox).toHaveFocus()
    await expect(sent).toHaveAttribute("aria-selected", "false")
    // One tab stop for the list, then the panel so its text is reachable.
    await userEvent.tab()
    const panel = canvas.getByRole("tabpanel", { name: "Inbox" })
    await expect(panel).toHaveFocus()
    await expect(panel).toHaveAttribute("tabindex", "0")
    await expect(getComputedStyle(panel).boxShadow).not.toBe("none")
    await userEvent.tab({ shift: true })
    await expect(inbox).toHaveFocus()
  },
}

export const DisabledFallback: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <Tabs>
        <TabsList aria-label="Report">
          <TabsTrigger value="summary" disabled>
            Summary
          </TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
        </TabsList>
        <TabsContent value="summary">Summary is unavailable.</TabsContent>
        <TabsContent value="details">Detailed report</TabsContent>
      </Tabs>
      <Tabs defaultValue={null}>
        <TabsList aria-label="Filters">
          <TabsTrigger value="open">Open</TabsTrigger>
          <TabsTrigger value="closed">Closed</TabsTrigger>
        </TabsList>
        <TabsContent value="open">Open items</TabsContent>
        <TabsContent value="closed">Closed items</TabsContent>
      </Tabs>
    </div>
  ),
  play: async ({ canvas }) => {
    const summary = canvas.getByRole("tab", { name: "Summary" })
    const details = canvas.getByRole("tab", { name: "Details" })
    await expect(summary).toHaveAttribute("aria-disabled", "true")
    await expect(getComputedStyle(summary).opacity).toBe("0.5")
    await expect(getComputedStyle(summary).cursor).toBe("not-allowed")
    await expect(details).toHaveAttribute("aria-selected", "true")
    await expect(canvas.getAllByRole("tabpanel")).toHaveLength(1)
    await userEvent.click(summary)
    await expect(details).toHaveAttribute("aria-selected", "true")
    const open = canvas.getByRole("tab", { name: "Open" })
    const closed = canvas.getByRole("tab", { name: "Closed" })
    await expect(open).toHaveAttribute("aria-selected", "false")
    await expect(closed).toHaveAttribute("aria-selected", "false")
    await userEvent.click(closed)
    await expect(closed).toHaveAttribute("aria-selected", "true")
    await expect(canvas.getAllByRole("tabpanel")).toHaveLength(2)
  },
}

export const InCard: Story = {
  render: () => (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle>Order 1042</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="items">
          <TabsList aria-label="Order" className="w-full *:flex-1">
            <TabsTrigger value="items">
              Items
              <Badge>3</Badge>
            </TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>
          <TabsContent value="items">
            <ul className="list-disc ps-5">
              <li>Keyboard</li>
              <li>Mouse</li>
              <li>Monitor</li>
            </ul>
          </TabsContent>
          <TabsContent value="notes">Leave at the front desk.</TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  ),
  play: async ({ canvas }) => {
    const items = canvas.getByRole("tab", { name: "Items 3" })
    const notes = canvas.getByRole("tab", { name: "Notes" })
    const list = canvas.getByRole("tablist")
    const root = list.closest<HTMLElement>("[data-slot=tabs]")!
    const content = list.closest<HTMLElement>("[data-slot=card-content]")!
    await expect(list.getBoundingClientRect().width).toBe(
      root.getBoundingClientRect().width
    )
    await expect(root.getBoundingClientRect().width).toBe(
      content.clientWidth -
        Number.parseFloat(getComputedStyle(content).paddingLeft) * 2
    )
    await expect(items.getBoundingClientRect().width).toBeCloseTo(
      notes.getBoundingClientRect().width,
      0
    )
    const badge = items.querySelector("[data-slot=badge]")!
    await expect(badge.getBoundingClientRect().height).toBe(24)
    await expect(items.getBoundingClientRect().height).toBe(36)
    await expect(
      canvas.getByRole("tabpanel", { name: "Items 3" }).getBoundingClientRect()
        .width
    ).toBe(root.getBoundingClientRect().width)
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="w-56 bg-background p-2 text-foreground"
        >
          <Tabs defaultValue="general">
            <TabsList aria-label={`ตั้งค่า ${theme}`}>
              <TabsTrigger value="general">ทั่วไป</TabsTrigger>
              <TabsTrigger value="notifications">การแจ้งเตือน</TabsTrigger>
            </TabsList>
            <TabsContent value="general">การตั้งค่าทั่วไปของ {theme}</TabsContent>
            <TabsContent value="notifications">
              การแจ้งเตือนของ {theme}
            </TabsContent>
          </Tabs>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const selected = canvas.getAllByRole("tab", { name: "ทั่วไป" })
    await expect(
      selected.map((tab) => getComputedStyle(tab).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    await expect(
      selected.map((tab) => getComputedStyle(tab).fontWeight)
    ).toEqual(["700", "600", "500"])
    await expect(getComputedStyle(selected[0]!).boxShadow).toContain(
      "3px 3px 0px 0px"
    )
    await expect(getComputedStyle(selected[1]!).boxShadow).not.toContain(
      "3px 3px"
    )
    for (const tab of selected) {
      await expect(tab.getBoundingClientRect().height).toBe(36)
      await expect(tab.scrollWidth).toBe(tab.clientWidth)
      await expect(getComputedStyle(tab).backgroundColor).not.toBe(
        "rgba(0, 0, 0, 0)"
      )
    }
  },
}
