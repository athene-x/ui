import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@athene-x/ui/components/popover"

const meta = {
  title: "Components/Popover",
  component: Popover,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to route keyboard focus around the portal.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof Popover>

export default meta
type Story = StoryObj<typeof meta>

export const KeyboardAndOutsidePress: Story = {
  render: () => (
    <div className="flex gap-3">
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>
          Filters
        </PopoverTrigger>
        <PopoverContent align="start" sideOffset={8}>
          <PopoverHeader>
            <PopoverTitle>Filter customers</PopoverTitle>
            <PopoverDescription>Search by company name.</PopoverDescription>
          </PopoverHeader>
          <div className="grid gap-2">
            <Label htmlFor="company-filter">Company</Label>
            <Input id="company-filter" />
          </div>
          <PopoverClose className="self-start">Done</PopoverClose>
        </PopoverContent>
      </Popover>
      <Button variant="outline">Outside action</Button>
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Filters" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    const panel = await screen.findByRole("dialog", {
      name: "Filter customers",
    })
    await expect(panel).toHaveAccessibleDescription("Search by company name.")
    await waitFor(() =>
      expect(
        within(panel).getByRole("textbox", { name: "Company" })
      ).toHaveFocus()
    )
    await expect(getComputedStyle(panel).paddingLeft).toBe("24px")
    const positioner = panel.parentElement!
    await expect(
      positioner.getBoundingClientRect().top -
        trigger.getBoundingClientRect().bottom
    ).toBeCloseTo(8, 0)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await expect(trigger).toHaveFocus()
    await userEvent.click(trigger)
    await screen.findByRole("dialog")
    await userEvent.click(
      canvas.getByRole("button", { name: "Outside action" })
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  },
}

export const Narrow: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>
        Details
      </PopoverTrigger>
      <PopoverContent
        showCloseButton
        size="sm"
        closeLabel="ปิด"
        className="w-40"
      >
        <PopoverHeader>
          <PopoverTitle>รายละเอียดลูกค้า</PopoverTitle>
          <PopoverDescription>
            CustomerNotificationPreferencesWithoutSpaces
          </PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Details" })
    await userEvent.click(trigger)
    const panel = await screen.findByRole("dialog", { name: "รายละเอียดลูกค้า" })
    await waitFor(() => expect(panel.getBoundingClientRect().width).toBe(160))
    await expect(panel.scrollWidth).toBe(panel.clientWidth)
    await expect(getComputedStyle(panel).paddingLeft).toBe("16px")
    await userEvent.click(within(panel).getByRole("button", { name: "ปิด" }))
    await waitFor(() => expect(panel).not.toBeVisible())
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
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>
        Preview
      </PopoverTrigger>
      <PopoverContent aria-label="Preview" showCloseButton>
        Quiet hours apply to all notifications.
      </PopoverContent>
    </Popover>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Preview" }))
    const panel = await screen.findByRole("dialog", { name: "Preview" })
    await Promise.allSettled(
      panel.getAnimations().map((animation) => animation.finished)
    )
    await expect(document.documentElement).toHaveClass("dark")
    await expect(getComputedStyle(panel).borderTopWidth).toBe(
      getComputedStyle(document.documentElement)
        .getPropertyValue("--surface-border-width")
        .trim()
    )
    await expect(getComputedStyle(panel).boxShadow).not.toBe("none")
    await expect(
      getComputedStyle(panel).getPropertyValue("--popup-shadow").trim()
    ).not.toBe("")
  },
}

export const SoftTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("soft"),
}

export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
