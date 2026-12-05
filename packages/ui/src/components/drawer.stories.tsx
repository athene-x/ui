import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@athene-x/ui/components/drawer"
import { Input } from "@athene-x/ui/components/input"

const meta = {
  title: "Components/Drawer",
  component: Drawer,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to route keyboard focus around the portal.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof Drawer>

export default meta
type Story = StoryObj<typeof meta>

export const Keyboard: Story = {
  render: () => (
    <Drawer showSwipeHandle>
      <DrawerTrigger render={<Button />}>Edit workspace</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Workspace details</DrawerTitle>
          <DrawerDescription>
            Changes apply to all workspace members.
          </DrawerDescription>
        </DrawerHeader>
        <Input aria-label="Workspace name" defaultValue="Acme" />
        <DrawerFooter>
          <DrawerClose>Done</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Edit workspace" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    const panel = await screen.findByRole("dialog", {
      name: "Workspace details",
    })
    await expect(panel).toHaveAccessibleDescription(
      "Changes apply to all workspace members."
    )
    await waitFor(() => expect(panel).toHaveFocus())
    await userEvent.tab()
    await expect(within(panel).getByRole("textbox")).toHaveFocus()
    const grip = panel.querySelector('[data-slot="drawer-swipe-handle"]')!
    await expect(grip).toHaveAttribute("aria-hidden", "true")
    await expect(getComputedStyle(grip).height).toBe("20px")
    await waitFor(() =>
      expect(panel.getBoundingClientRect().bottom).toBe(window.innerHeight)
    )
    await expect(
      getComputedStyle(panel.querySelector('[data-slot="drawer-content"]')!)
        .paddingTop
    ).toBe("24px")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(panel).not.toBeInTheDocument())
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await userEvent.click(await screen.findByRole("button", { name: "Done" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  },
}

export const SnapPoints: Story = {
  render: function Example() {
    const [snap, setSnap] = useState<"240px" | "400px">("240px")
    return (
      <Drawer showSwipeHandle snapPoints={["240px", "400px"]} snapPoint={snap}>
        <DrawerTrigger render={<Button />}>Preview</DrawerTrigger>
        <DrawerContent size="sm">
          <DrawerTitle>Report preview</DrawerTitle>
          <Button className="self-start" onClick={() => setSnap("400px")}>
            Expand preview
          </Button>
        </DrawerContent>
      </Drawer>
    )
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Preview" }))
    const panel = await screen.findByRole("dialog", { name: "Report preview" })
    await waitFor(() =>
      expect(
        window.innerHeight - panel.getBoundingClientRect().top
      ).toBeCloseTo(240, 0)
    )
    await userEvent.click(
      within(panel).getByRole("button", { name: "Expand preview" })
    )
    await waitFor(() =>
      expect(
        window.innerHeight - panel.getBoundingClientRect().top
      ).toBeCloseTo(400, 0)
    )
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(panel).not.toBeInTheDocument())
  },
}

export const NonModal: Story = {
  render: () => (
    <div className="flex gap-2">
      <Drawer modal={false} swipeDirection="up" disablePointerDismissal>
        <DrawerTrigger render={<Button />}>Show status</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle>Sync status</DrawerTitle>
        </DrawerContent>
      </Drawer>
      <Button className="fixed inset-x-4 bottom-4">Outside action</Button>
    </div>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show status" }))
    const panel = await screen.findByRole("dialog", { name: "Sync status" })
    await expect(
      document.body.querySelector('[data-slot="drawer-overlay"]')
    ).toBeNull()
    await waitFor(() => expect(panel.getBoundingClientRect().top).toBe(0))
    await userEvent.click(
      canvas.getByRole("button", { name: "Outside action" })
    )
    await expect(panel).toBeInTheDocument()
    await userEvent.click(within(panel).getByRole("button", { name: "Close" }))
    await waitFor(() => expect(panel).not.toBeInTheDocument())
  },
}

const openChange = fn()

export const Controlled: Story = {
  beforeEach: () => {
    openChange.mockClear()
  },
  render: function Example() {
    const [open, setOpen] = useState(false)
    return (
      <div>
        <Button onClick={() => setOpen(true)}>Open filters</Button>
        <Drawer
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            openChange(next)
          }}
        >
          <DrawerContent showCloseButton={false} aria-label="Filters">
            <DrawerFooter>
              <DrawerClose render={<Button />}>Apply</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const opener = canvas.getByRole("button", { name: "Open filters" })
    await userEvent.click(opener)
    const panel = await screen.findByRole("dialog", { name: "Filters" })
    await expect(panel).toHaveAttribute("data-slot", "drawer-popup")
    await expect(panel).not.toHaveAttribute("data-close-button")
    await expect(
      within(panel).queryByRole("button", { name: "Close" })
    ).toBeNull()
    await expect(
      panel.querySelector('[data-slot="drawer-swipe-handle"]')
    ).toBeNull()
    await expect(openChange).not.toHaveBeenCalled()
    await userEvent.click(within(panel).getByRole("button", { name: "Apply" }))
    await expect(openChange).toHaveBeenCalledTimes(1)
    await expect(openChange).toHaveBeenLastCalledWith(false)
    await waitFor(() => expect(panel).not.toBeInTheDocument())
    await userEvent.click(opener)
    await screen.findByRole("dialog", { name: "Filters" })
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await expect(openChange).toHaveBeenCalledTimes(2)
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

function SideDrawer({ direction }: { direction: "left" | "right" }) {
  return (
    <Drawer swipeDirection={direction} showSwipeHandle>
      <DrawerTrigger render={<Button />}>เปิดรายละเอียด</DrawerTrigger>
      <DrawerContent size="sm" closeLabel="ปิด" className="w-56">
        <DrawerHeader>
          <DrawerTitle>รายละเอียด</DrawerTitle>
          <DrawerDescription>
            CustomerNotificationPreferencesWithoutSpaces
          </DrawerDescription>
        </DrawerHeader>
      </DrawerContent>
    </Drawer>
  )
}

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => <SideDrawer direction="right" />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "เปิดรายละเอียด" }))
    const panel = await screen.findByRole("dialog", { name: "รายละเอียด" })
    await waitFor(() => {
      const bounds = panel.getBoundingClientRect()
      const edgeDistance =
        panel.dataset.swipeDirection === "left"
          ? bounds.left
          : window.innerWidth - bounds.right
      return expect(edgeDistance).toBeCloseTo(0, 0)
    })
    await expect(panel.offsetWidth).toBe(224)
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(panel).backgroundColor).toBe(
      getComputedStyle(html).getPropertyValue("--popover").trim()
    )
    await expect(getComputedStyle(panel).borderTopWidth).toBe(
      getComputedStyle(html).getPropertyValue("--surface-border-width").trim()
    )
    await expect(getComputedStyle(panel).boxShadow).not.toBe("none")
    const content = panel.querySelector('[data-slot="drawer-content"]')!
    await expect(getComputedStyle(content).paddingTop).toBe("16px")
    await expect(content.scrollWidth).toBe(content.clientWidth)
    await userEvent.click(within(panel).getByRole("button", { name: "ปิด" }))
    await waitFor(() => expect(panel).not.toBeInTheDocument())
  },
}

export const SoftTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("soft"),
  render: () => <SideDrawer direction="left" />,
}
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
