import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@athene-x/ui/components/sheet"

const meta = {
  title: "Components/Sheet",
  component: Sheet,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to route keyboard focus around the portal.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof Sheet>

export default meta
type Story = StoryObj<typeof meta>

export const Keyboard: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button />}>Edit customer</SheetTrigger>
      <SheetContent showCloseButton={false}>
        <SheetHeader>
          <SheetTitle>Customer details</SheetTitle>
          <SheetDescription>Update the workspace contact.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <Input aria-label="Contact name" defaultValue="Ava" />
        </SheetBody>
        <SheetFooter>
          <SheetClose>Done</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Edit customer" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    const sheet = await screen.findByRole("dialog", {
      name: "Customer details",
    })
    await expect(sheet).toHaveAccessibleDescription(
      "Update the workspace contact."
    )
    const input = within(sheet).getByRole("textbox")
    await waitFor(() => expect(input).toHaveFocus())
    await waitFor(() =>
      expect(sheet.getBoundingClientRect().right).toBe(window.innerWidth)
    )
    await expect(
      getComputedStyle(input.closest('[data-slot="sheet-body"]')!).paddingLeft
    ).toBe("24px")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(sheet).not.toBeInTheDocument())
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await userEvent.click(await screen.findByRole("button", { name: "Done" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  },
}

export const HiddenTitle: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetContent size="sm">
        <SheetTitle className="sr-only">Filters</SheetTitle>
        <SheetBody>
          <Input aria-label="Search" />
        </SheetBody>
      </SheetContent>
    </Sheet>
  ),
  play: async () => {
    const sheet = await screen.findByRole("dialog", { name: "Filters" })
    const body = within(sheet)
      .getByRole("textbox")
      .closest<HTMLElement>('[data-slot="sheet-body"]')!
    const close = within(sheet).getByRole("button", { name: "Close" })
    await waitFor(() =>
      expect(sheet.getBoundingClientRect().right).toBe(window.innerWidth)
    )
    const style = getComputedStyle(body)
    await expect(style.paddingTop).toBe("16px")
    // The padding plus room for the close button, which moves with it.
    await expect(style.paddingRight).toBe("48px")
    await expect(body.getBoundingClientRect().right).toBeLessThanOrEqual(
      close.getBoundingClientRect().left + 56
    )
  },
}

export const LongContent: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button />}>Open transcript</SheetTrigger>
      <SheetContent side="left" className="w-60" size="sm">
        <SheetHeader>
          <SheetTitle>Transcript</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <ol className="grid gap-4">
            {Array.from({ length: 50 }, (_, index) => (
              <li key={index}>
                Message {index + 1} with aLongWorkspaceNameWithoutWordBreaks.
              </li>
            ))}
          </ol>
        </SheetBody>
        <SheetFooter>
          <SheetClose>Done</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Open transcript" })
    )
    const sheet = await screen.findByRole("dialog", { name: "Transcript" })
    await waitFor(() => expect(sheet.getBoundingClientRect().left).toBe(0))
    const body = within(sheet).getByRole("list").parentElement!
    await waitFor(() => expect(body).toHaveAttribute("tabindex", "0"))
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
    await expect(body.scrollWidth).toBe(body.clientWidth)
    await expect(getComputedStyle(body).paddingLeft).toBe("16px")
    const heading = within(sheet).getByRole("heading", { name: "Transcript" })
    const initialTop = heading.getBoundingClientRect().top
    body.scrollTop = body.scrollHeight
    await waitFor(() => expect(body.scrollTop).toBeGreaterThan(0))
    await expect(heading.getBoundingClientRect().top).toBe(initialTop)
    await userEvent.click(within(sheet).getByRole("button", { name: "Done" }))
  },
}

export const NonModal: Story = {
  render: () => (
    <Sheet modal={false} disablePointerDismissal>
      <SheetTrigger render={<Button />}>Show status</SheetTrigger>
      <SheetContent side="top" showOverlay={false}>
        <SheetHeader>
          <SheetTitle>Sync status</SheetTitle>
        </SheetHeader>
      </SheetContent>
      <Button className="fixed start-4 bottom-4">Outside action</Button>
    </Sheet>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show status" }))
    const sheet = await screen.findByRole("dialog", { name: "Sync status" })
    await waitFor(() => expect(sheet.getBoundingClientRect().top).toBe(0))
    await expect(
      document.querySelector('[data-slot="sheet-overlay"]')
    ).toBeNull()
    await userEvent.click(
      canvas.getByRole("button", { name: "Outside action" })
    )
    await expect(sheet).toBeInTheDocument()
    await userEvent.click(within(sheet).getByRole("button", { name: "Close" }))
    await waitFor(() => expect(sheet).not.toBeInTheDocument())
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
    <Sheet>
      <SheetTrigger render={<Button />}>เปิดรายละเอียด</SheetTrigger>
      <SheetContent side="bottom" size="sm" closeLabel="ปิด">
        <SheetHeader>
          <SheetTitle>รายละเอียด</SheetTitle>
          <SheetDescription>ข้อมูลพื้นที่ทำงาน</SheetDescription>
        </SheetHeader>
      </SheetContent>
    </Sheet>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "เปิดรายละเอียด" }))
    const sheet = await screen.findByRole("dialog", { name: "รายละเอียด" })
    await waitFor(() =>
      expect(sheet.getBoundingClientRect().bottom).toBe(window.innerHeight)
    )
    const html = document.documentElement
    const theme = getComputedStyle(html)
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(sheet).borderTopWidth).toBe(
      theme.getPropertyValue("--surface-border-width").trim()
    )
    await expect(getComputedStyle(sheet).backgroundColor).toBe(
      theme.getPropertyValue("--popover").trim()
    )
    await expect(getComputedStyle(sheet).boxShadow).not.toBe("none")
    await userEvent.click(within(sheet).getByRole("button", { name: "ปิด" }))
    await waitFor(() => expect(sheet).not.toBeInTheDocument())
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}

const openChange = fn()

export const Controlled: Story = {
  beforeEach: () => openChange.mockClear(),
  render: function ControlledExample() {
    const [open, setOpen] = useState(false)
    return (
      <Sheet
        open={open}
        onOpenChange={(next, details) => {
          openChange(next, details.reason)
          setOpen(next)
        }}
      >
        <SheetTrigger render={<Button />}>Open filters</SheetTrigger>
        <SheetContent keepMounted closeLabel="Close filters">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <SheetBody>Only open invoices</SheetBody>
        </SheetContent>
      </Sheet>
    )
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Open filters" })
    await expect(trigger).toHaveAttribute("data-slot", "sheet-trigger")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    // Kept in the page while closed.
    const body = screen.getByText("Only open invoices")
    await expect(body).not.toBeVisible()

    await userEvent.click(trigger)
    await expect(openChange).toHaveBeenLastCalledWith(true, "trigger-press")
    const sheet = await screen.findByRole("dialog", { name: "Filters" })
    await expect(sheet).toHaveAttribute("data-slot", "sheet-content")
    await expect(sheet).toHaveAttribute("data-side", "right")
    await expect(sheet).toHaveAttribute("data-size", "default")
    await expect(sheet).toHaveAttribute("data-close-button")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await waitFor(() =>
      expect(sheet.getBoundingClientRect().right).toBe(window.innerWidth)
    )

    await userEvent.click(
      document.querySelector<HTMLElement>("[data-slot=sheet-overlay]")!
    )
    await expect(openChange).toHaveBeenLastCalledWith(false, "outside-press")
    await waitFor(() => expect(body).not.toBeVisible())

    await userEvent.click(trigger)
    await userEvent.click(
      await screen.findByRole("button", { name: "Close filters" })
    )
    await expect(openChange).toHaveBeenLastCalledWith(false, "close-press")
    await waitFor(() => expect(body).not.toBeVisible())
    await expect(openChange).toHaveBeenCalledTimes(4)
  },
}
