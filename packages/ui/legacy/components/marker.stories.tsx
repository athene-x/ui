import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconCalendar } from "@tabler/icons-react"
import { expect, userEvent } from "storybook/test"

import {
  Marker,
  MarkerContent,
  MarkerIcon,
} from "@athene-x/ui/components/marker"

const meta = { title: "Components/Marker", component: Marker } satisfies Meta<
  typeof Marker
>
export default meta
type Story = StoryObj<typeof meta>

export const Timeline: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      <Marker>
        <MarkerIcon>
          <IconCalendar />
        </MarkerIcon>
        <MarkerContent render={<time dateTime="2026-11-30" />}>
          November 30, 2026
        </MarkerContent>
      </Marker>
      <Marker size="sm" variant="separator">
        <MarkerContent>
          CustomerNotificationPreferencesWithoutSpaces
        </MarkerContent>
      </Marker>
      <Marker variant="border">
        <MarkerContent>
          <a href="#older">View older messages</a>
        </MarkerContent>
      </Marker>
    </div>
  ),
  play: async ({ canvas }) => {
    const day = canvas.getByText("November 30, 2026")
    const marker = day.closest('[data-slot="marker"]')!
    const icon = marker.querySelector('[data-slot="marker-icon"]')
    await expect(day).toHaveAttribute("datetime", "2026-11-30")
    await expect(icon).toHaveAttribute("aria-hidden", "true")
    await expect(getComputedStyle(marker).minHeight).toBe("36px")
    const long = canvas.getByText(/WithoutSpaces/)
    const separator = long.closest('[data-slot="marker"]')!
    await expect(long.scrollWidth).toBeLessThanOrEqual(long.clientWidth)
    await expect(getComputedStyle(separator).minHeight).toBe("32px")
    await expect(getComputedStyle(separator, "::before").height).toBe("1px")
    await userEvent.tab()
    const link = canvas.getByRole("link", { name: "View older messages" })
    await expect(link).toHaveFocus()
    await expect(getComputedStyle(link).outlineWidth).toBe("2px")
  },
}

export const AsLink: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      <Marker
        variant="separator"
        size="sm"
        render={
          // oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/control-has-associated-label
          <a href="#older" className="text-foreground" data-size="link" />
        }
      >
        <MarkerContent>Load older messages</MarkerContent>
      </Marker>
      <Marker>
        <MarkerContent className="font-medium">Today</MarkerContent>
      </Marker>
    </div>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Load older messages" })
    await expect(link).toHaveAttribute("data-slot", "marker")
    await expect(link).toHaveAttribute("data-variant", "separator")
    // The render element's own props win, and class names merge.
    await expect(link).toHaveAttribute("data-size", "link")
    await expect(link).toHaveClass("text-foreground", "min-h-8")
    await userEvent.tab()
    await expect(link).toHaveFocus()
    await expect(getComputedStyle(link).outlineWidth).toBe("2px")

    const today = canvas.getByText("Today")
    const marker = today.closest('[data-slot="marker"]')!
    await expect(today).toHaveAttribute("data-slot", "marker-content")
    await expect(today).toHaveClass("font-medium")
    await expect(marker.tagName).toBe("DIV")
    await expect(marker).toHaveAttribute("data-variant", "default")
    await expect(marker).toHaveAttribute("data-size", "default")
    await expect(getComputedStyle(marker, "::before").content).toBe("none")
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
    <Marker dir="rtl" variant="border">
      <MarkerIcon>
        <IconCalendar />
      </MarkerIcon>
      <MarkerContent>رسائل اليوم</MarkerContent>
    </Marker>
  ),
  play: async ({ canvas }) => {
    const label = canvas.getByText("رسائل اليوم")
    const marker = label.closest('[data-slot="marker"]')!
    const icon = marker.querySelector('[data-slot="marker-icon"]')!
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(marker).borderBottomWidth).toBe(
      getComputedStyle(html).getPropertyValue("--surface-border-width").trim()
    )
    await expect(icon.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      label.getBoundingClientRect().right
    )
  },
}
export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
