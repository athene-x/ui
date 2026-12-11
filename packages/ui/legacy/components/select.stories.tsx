import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@athene-x/ui/components/select"

const meta = {
  title: "Components/Select",
  component: Select,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to route keyboard focus around the portal.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof Select>

export default meta
type Story = StoryObj<typeof meta>

const statuses = { active: "Active", paused: "Paused", closed: "Closed" }

export const KeyboardAndForm: Story = {
  render: () => (
    <form aria-label="Customer search" className="w-48">
      <Select items={statuses} name="status" required>
        <SelectTrigger aria-label="Status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Current</SelectLabel>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="paused" disabled>
              Paused
            </SelectItem>
          </SelectGroup>
          <SelectSeparator />
          <SelectGroup>
            <SelectLabel>Archived</SelectLabel>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </form>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "Status" })
    const form = canvas.getByRole<HTMLFormElement>("form")
    await expect(trigger).toHaveTextContent("Select an option")
    await expect(trigger).toHaveAttribute("aria-required", "true")
    await expect(getComputedStyle(trigger).height).toBe("36px")
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{ArrowDown}")
    const list = await screen.findByRole("listbox")
    await waitFor(() =>
      expect(
        within(list).getByRole("group", { name: "Archived" })
      ).toBeVisible()
    )
    await expect(list).toHaveAccessibleName("Options")
    await expect(
      within(list).getByRole("option", { name: "Paused" })
    ).toHaveAttribute("aria-disabled", "true")
    await userEvent.keyboard("c{Enter}")
    await waitFor(() => expect(trigger).toHaveFocus())
    await expect(trigger).toHaveTextContent("Closed")
    await expect(new FormData(form).get("status")).toBe("closed")
    await userEvent.keyboard("{ArrowDown}")
    await expect(
      await screen.findByRole("option", { name: "Closed" })
    ).toHaveAttribute("aria-selected", "true")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
    await expect(trigger).toHaveFocus()
  },
}

export const CompactAndUnavailable: Story = {
  render: () => (
    <div className="flex w-36 flex-col gap-2">
      <Select disabled>
        <SelectTrigger size="sm" aria-label="Unavailable">
          <SelectValue placeholder="ไม่พร้อมใช้งาน" />
        </SelectTrigger>
      </Select>
      <Select>
        <SelectTrigger size="lg" aria-label="Empty">
          <SelectValue placeholder="เลือก" />
        </SelectTrigger>
        <SelectContent emptyLabel="ไม่มีตัวเลือก" />
      </Select>
    </div>
  ),
  play: async ({ canvas }) => {
    const unavailable = canvas.getByRole("combobox", { name: "Unavailable" })
    await expect(unavailable).toBeDisabled()
    await expect(getComputedStyle(unavailable).height).toBe("32px")
    const empty = canvas.getByRole("combobox", { name: "Empty" })
    await expect(getComputedStyle(empty).height).toBe("40px")
    await userEvent.tab()
    await expect(empty).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(
      await screen.findByRole("option", { name: "ไม่มีตัวเลือก" })
    ).toHaveAttribute("aria-disabled", "true")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  },
}

const workspaces = Array.from({ length: 30 }, (_, index) => ({
  value: String(index + 1),
  label: `Workspace ${index + 1}`,
}))
const lastWorkspace = "LongWorkspaceNameWithoutWordBreaks"
workspaces[29]!.label = lastWorkspace

export const MultipleAndScrollable: Story = {
  render: () => (
    <div className="w-36">
      <Select items={workspaces} multiple defaultValue={["1"]}>
        <SelectTrigger aria-label="Workspaces">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="w-36">
          {workspaces.map(({ label, value }) => (
            <SelectItem value={value} key={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "Workspaces" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{ArrowDown}")
    const list = await screen.findByRole("listbox")
    await expect(list).toHaveAttribute("aria-multiselectable", "true")
    await expect(
      within(list).getByRole("option", { name: /^Workspace 1$/ })
    ).toHaveAttribute("aria-selected", "true")
    await waitFor(() =>
      expect(
        within(list).getByRole("option", { name: /^Workspace 1$/ })
      ).toHaveFocus()
    )
    await userEvent.keyboard("{End}")
    const last = within(list).getByRole("option", { name: lastWorkspace })
    await expect(last).toHaveAttribute("data-highlighted")
    await userEvent.keyboard("{Enter}")
    await expect(last).toHaveAttribute("aria-selected", "true")
    await waitFor(() => expect(list.scrollTop).toBeGreaterThan(0))
    await expect(list.scrollWidth).toBe(list.clientWidth)
    await expect(trigger).toHaveTextContent(lastWorkspace)
    await userEvent.keyboard("{Escape}")
  },
}

const valueChange = fn()

export const ControlledAndInvalid: Story = {
  beforeEach: () => valueChange.mockClear(),
  render: function Example() {
    const [status, setStatus] = useState<string | null>("active")
    return (
      <div className="grid w-48 gap-2">
        <Select
          items={statuses}
          value={status}
          onValueChange={(next) => {
            valueChange(next)
            setStatus(next)
          }}
        >
          <SelectTrigger
            aria-label="Status"
            aria-invalid={status === "closed" || undefined}
          >
            <SelectValue placeholder="No status" />
          </SelectTrigger>
          <SelectContent listLabel="Statuses">
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={() => setStatus(null)}>
          Clear status
        </Button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "Status" })
    await expect(trigger).toHaveAttribute("data-slot", "select-trigger")
    await expect(trigger).toHaveAttribute("data-size", "default")
    await expect(trigger).toHaveTextContent("Active")
    const validBorder = getComputedStyle(trigger).borderTopColor

    await userEvent.click(trigger)
    const list = await screen.findByRole("listbox", { name: "Statuses" })
    const closed = within(list).getByRole("option", { name: "Closed" })
    await expect(closed).toHaveAttribute("data-slot", "select-item")
    await userEvent.click(closed)
    await expect(valueChange).toHaveBeenCalledOnce()
    await expect(valueChange).toHaveBeenLastCalledWith("closed")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
    await expect(trigger).toHaveTextContent("Closed")
    await expect(trigger).toBeInvalid()
    await userEvent.click(canvas.getByRole("button", { name: "Clear status" }))
    await waitFor(() =>
      expect(getComputedStyle(trigger).borderTopColor).toBe(validBorder)
    )

    // Clearing from outside shows the placeholder without calling back.
    await expect(trigger).toHaveTextContent("No status")
    await expect(trigger).not.toHaveAttribute("aria-invalid")
    await expect(
      trigger.querySelector('[data-slot="select-value"]')
    ).toHaveAttribute("data-placeholder")
    await expect(valueChange).toHaveBeenCalledOnce()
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
    <div className="w-48">
      <Select items={statuses} defaultValue="active">
        <SelectTrigger aria-label="Status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="active">Active</SelectItem>
          <SelectItem value="closed">Closed</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "Status" })
    await userEvent.click(trigger)
    const list = await screen.findByRole("listbox")
    const popup = list.closest<HTMLElement>('[data-slot="select-content"]')!
    await Promise.allSettled(
      popup.getAnimations().map((animation) => animation.finished)
    )
    const html = document.documentElement
    const theme = getComputedStyle(html)
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(trigger).borderTopWidth).toBe(
      theme.getPropertyValue("--control-border-width").trim()
    )
    await expect(getComputedStyle(popup).backgroundColor).toBe(
      theme.getPropertyValue("--popover").trim()
    )
    await expect(getComputedStyle(popup).boxShadow).not.toBe("none")
    await userEvent.click(within(list).getByRole("option", { name: "Closed" }))
    await expect(trigger).toHaveTextContent("Closed")
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
