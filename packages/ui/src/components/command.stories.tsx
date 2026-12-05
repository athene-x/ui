import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandLoading,
  CommandSeparator,
  CommandShortcut,
} from "@athene-x/ui/components/command"

const meta = {
  title: "Components/Command",
  component: Command,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to route keyboard focus around the portal.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof Command>

export default meta
type Story = StoryObj<typeof meta>

export const Inline: Story = {
  render: function Example() {
    const [result, setResult] = useState("")
    return (
      <div className="grid w-56 gap-2">
        <Command size="sm" label="Search workspace actions">
          <CommandInput placeholder="Type a command" />
          <CommandList>
            <CommandEmpty />
            <CommandGroup heading="Workspace">
              <CommandItem
                value="Open dashboard"
                keywords={["home"]}
                onSelect={setResult}
              >
                Open dashboard <CommandShortcut>G D</CommandShortcut>
              </CommandItem>
              <CommandItem disabled>Export workspace</CommandItem>
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Notifications">
              <CommandItem>
                CustomerNotificationPreferencesWithoutSpaces
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
        <output>{result}</output>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("combobox", {
      name: "Search workspace actions",
    })
    const listbox = canvas.getByRole("listbox", { name: "Matching commands" })
    const disabled = within(listbox).getByRole("option", {
      name: "Export workspace",
    })
    await expect(disabled).toHaveAttribute("aria-disabled", "true")
    await expect(getComputedStyle(disabled).minHeight).toBe("32px")
    const long = within(listbox).getByRole("option", { name: /WithoutSpaces/ })
    await expect(long.scrollWidth).toBeLessThanOrEqual(long.clientWidth)
    await userEvent.type(input, "home")
    await expect(within(listbox).getAllByRole("option")).toHaveLength(1)
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByRole("status")).toHaveTextContent("Open dashboard")
    await userEvent.clear(input)
    await userEvent.type(input, "zzzzzz")
    await expect(await canvas.findByText("No commands found")).toBeVisible()
  },
}

export const Loading: Story = {
  render: () => (
    <Command label="ค้นหาคำสั่ง">
      <CommandInput />
      <CommandList label="รายการคำสั่ง" aria-busy="true" />
      <CommandLoading loadingLabel="กำลังโหลดคำสั่ง" progress={40} />
    </Command>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("combobox", { name: "ค้นหาคำสั่ง" })
    await userEvent.type(input, "รายงาน")
    await expect(input).toHaveValue("รายงาน")
    const indicator = canvas.getByRole("progressbar", { name: "กำลังโหลดคำสั่ง" })
    await expect(indicator).toHaveAttribute("aria-valuenow", "40")
    await expect(getComputedStyle(indicator).fontSize).toBe("14px")
  },
}

const select = fn()

export const KeyboardNavigation: Story = {
  beforeEach: () => {
    select.mockClear()
  },
  render: () => (
    <Command label="Search actions" loop className="w-56">
      <CommandInput placeholder="Type a command" />
      <CommandList>
        <CommandItem value="copy" onSelect={select}>
          Copy link
        </CommandItem>
        <CommandItem value="archive" disabled onSelect={select}>
          Archive
        </CommandItem>
        <CommandItem value="delete" onSelect={select}>
          Delete
        </CommandItem>
      </CommandList>
    </Command>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("combobox", { name: "Search actions" })
    const option = (name: string) => canvas.getByRole("option", { name })
    await userEvent.click(input)
    await expect(option("Copy link")).toHaveAttribute("aria-selected", "true")
    // The disabled item is skipped.
    await userEvent.keyboard("{ArrowDown}")
    await expect(option("Delete")).toHaveAttribute("aria-selected", "true")
    await expect(input).toHaveAttribute(
      "aria-activedescendant",
      option("Delete").id
    )
    // `loop` wraps from the last item to the first.
    await userEvent.keyboard("{ArrowDown}")
    await expect(option("Copy link")).toHaveAttribute("aria-selected", "true")
    await userEvent.keyboard("{End}{Enter}")
    await expect(select).toHaveBeenCalledTimes(1)
    await expect(select).toHaveBeenLastCalledWith("delete")
    await userEvent.click(option("Archive"))
    await expect(select).toHaveBeenCalledTimes(1)
    await userEvent.click(option("Copy link"))
    await expect(select).toHaveBeenLastCalledWith("copy")
  },
}

export const ControlledDialog: Story = {
  render: function Example() {
    const [open, setOpen] = useState(false)
    const [picked, setPicked] = useState("")
    return (
      <div className="grid gap-2">
        <Button onClick={() => setOpen(true)}>Search pages</Button>
        <output>{picked}</output>
        <CommandDialog
          open={open}
          onOpenChange={setOpen}
          showCloseButton={false}
        >
          <Command>
            <CommandInput placeholder="Search pages" />
            <CommandList>
              <CommandEmpty>Nothing matches</CommandEmpty>
              <CommandItem
                onSelect={(value) => {
                  setPicked(value)
                  setOpen(false)
                }}
              >
                Reports
              </CommandItem>
            </CommandList>
          </Command>
        </CommandDialog>
      </div>
    )
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Search pages" }))
    const popup = await screen.findByRole("dialog", { name: "Command palette" })
    await expect(popup).toHaveAccessibleDescription(
      "Search for a command and press Enter to run it."
    )
    await expect(within(popup).queryByRole("button")).toBeNull()
    const input = within(popup).getByRole("combobox", {
      name: "Search commands",
    })
    await waitFor(() => expect(input).toHaveFocus())
    await userEvent.type(input, "zzz")
    const empty = await within(popup).findByRole("option", {
      name: "Nothing matches",
    })
    await expect(empty).toHaveAttribute("aria-disabled", "true")
    await userEvent.clear(input)
    await userEvent.type(input, "rep{Enter}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await expect(canvas.getByRole("status")).toHaveTextContent(/^reports$/i)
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
    <CommandDialog
      width="sm"
      titleLabel="ไปที่หน้า"
      descriptionLabel="ค้นหาหน้า"
      closeLabel="ปิด"
      trigger={<Button>Open palette</Button>}
    >
      <Command label="ค้นหาหน้า">
        <CommandInput />
        <CommandList>
          <CommandItem>รายงาน</CommandItem>
          <CommandItem>ลูกค้า</CommandItem>
        </CommandList>
      </Command>
    </CommandDialog>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Open palette" })
    await userEvent.click(trigger)
    const popup = await screen.findByRole("dialog", { name: "ไปที่หน้า" })
    const input = within(popup).getByRole("combobox", { name: "ค้นหาหน้า" })
    const close = within(popup).getByRole("button", { name: "ปิด" })
    await waitFor(() => expect(input).toHaveFocus())
    await userEvent.keyboard("{ArrowDown}")
    await expect(
      within(popup).getByRole("option", { name: "ลูกค้า" })
    ).toHaveAttribute("aria-selected", "true")
    await expect(document.documentElement).toHaveClass("dark")
    await expect(getComputedStyle(popup).boxShadow).not.toBe("none")
    await expect(getComputedStyle(close).height).toBe("32px")
    await Promise.all(
      popup.getAnimations().map((animation) => animation.finished)
    )
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await expect(trigger).toHaveFocus()
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
