import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconTrash } from "@tabler/icons-react"
import { useState } from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { DirectionProvider } from "@athene-x/ui/components/direction"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@athene-x/ui/components/dropdown-menu"

const meta = {
  title: "Components/Dropdown Menu",
  component: DropdownMenu,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to route keyboard focus around the portal.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof DropdownMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Keyboard: Story = {
  render: function Example() {
    const [result, setResult] = useState("")
    return (
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>
          Customer actions
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            <DropdownMenuLabel>Manage customer</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => setResult("Profile opened")}>
              Open profile
              <DropdownMenuShortcut aria-hidden="true">O</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem disabled>Archive</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setResult("Delete requested")}
          >
            <IconTrash aria-hidden="true" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
        <output>{result}</output>
      </DropdownMenu>
    )
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Customer actions" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{ArrowDown}")
    const menu = await screen.findByRole("menu", { name: "Customer actions" })
    const open = within(menu).getByRole("menuitem", { name: "Open profile" })
    await waitFor(() => expect(open).toHaveFocus())
    await expect(getComputedStyle(open).minHeight).toBe("36px")
    await expect(
      within(menu).getByRole("group", { name: "Manage customer" })
    ).toBeInTheDocument()
    await expect(
      within(menu).getByRole("menuitem", { name: "Archive" })
    ).toHaveAttribute("aria-disabled", "true")
    await userEvent.keyboard("d")
    const remove = within(menu).getByRole("menuitem", { name: "Delete" })
    await expect(remove).toHaveFocus()
    await expect(remove).toHaveAttribute("data-variant", "destructive")
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Delete requested"
    )
    await waitFor(() => expect(menu).not.toBeInTheDocument())
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await screen.findByRole("menu")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())
  },
}

export const ChoiceItems: Story = {
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        Display options
      </DropdownMenuTrigger>
      <DropdownMenuContent size="sm">
        <DropdownMenuCheckboxItem>Show archived</DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup defaultValue="name" aria-label="Sort order">
          <DropdownMenuRadioItem value="name">
            Sort by name
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="company">
            Sort by company
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Display options" })
    )
    const menu = await screen.findByRole("menu")
    const checkbox = within(menu).getByRole("menuitemcheckbox")
    await userEvent.click(checkbox)
    await expect(checkbox).toHaveAttribute("aria-checked", "true")
    await expect(getComputedStyle(checkbox).minHeight).toBe("32px")
    await expect(checkbox.querySelector("svg")).toBeInTheDocument()
    const company = within(menu).getByRole("menuitemradio", {
      name: "Sort by company",
    })
    await userEvent.click(company)
    await expect(company).toHaveAttribute("aria-checked", "true")
    await expect(
      within(menu).getByRole("menuitemradio", { name: "Sort by name" })
    ).toHaveAttribute("aria-checked", "false")
  },
}

export const SubmenuRtl: Story = {
  render: () => (
    <DirectionProvider direction="rtl">
      <div dir="rtl" className="flex justify-start">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>
            مشاركة
          </DropdownMenuTrigger>
          <DropdownMenuContent dir="rtl">
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>إرسال إلى</DropdownMenuSubTrigger>
              <DropdownMenuSubContent dir="rtl">
                <DropdownMenuItem>البريد الإلكتروني</DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </DirectionProvider>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "مشاركة" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{ArrowDown}")
    const subTrigger = await screen.findByRole("menuitem", {
      name: "إرسال إلى",
    })
    await waitFor(() => expect(subTrigger).toHaveFocus())
    await expect(getComputedStyle(subTrigger).direction).toBe("rtl")
    await userEvent.keyboard("{ArrowLeft}")
    const send = await screen.findByRole("menuitem", {
      name: "البريد الإلكتروني",
    })
    await waitFor(() => expect(send).toHaveFocus())
    await expect(subTrigger).toHaveAttribute("aria-haspopup", "menu")
    await expect(subTrigger).toHaveAttribute("data-popup-open")
    await userEvent.keyboard("{ArrowRight}")
    await waitFor(() => expect(send).not.toBeInTheDocument())
    await expect(subTrigger).toHaveFocus()
  },
}

const handlers = {
  onOpenChange: fn(),
  onCheckedChange: fn(),
  onValueChange: fn(),
  onArchive: fn(),
}

export const Callbacks: Story = {
  beforeEach: () => {
    for (const handler of Object.values(handlers)) handler.mockClear()
  },
  render: () => (
    <DropdownMenu onOpenChange={(open) => handlers.onOpenChange(open)}>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        View
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem disabled onClick={handlers.onArchive}>
          Archive
        </DropdownMenuItem>
        <DropdownMenuCheckboxItem
          onCheckedChange={(checked) => handlers.onCheckedChange(checked)}
        >
          Show archived
        </DropdownMenuCheckboxItem>
        <DropdownMenuRadioGroup
          aria-label="Sort order"
          defaultValue="name"
          onValueChange={(value) => handlers.onValueChange(value)}
        >
          <DropdownMenuRadioItem value="name">Name</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="company">Company</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "View" })
    await expect(trigger).toHaveAttribute("aria-haspopup", "menu")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await userEvent.click(trigger)
    const menu = await screen.findByRole("menu", { name: "View" })
    await expect(handlers.onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await userEvent.click(
      within(menu).getByRole("menuitem", { name: "Archive" })
    )
    await expect(handlers.onArchive).not.toHaveBeenCalled()
    await expect(menu).toBeInTheDocument()
    await userEvent.click(
      within(menu).getByRole("menuitemcheckbox", { name: "Show archived" })
    )
    await expect(handlers.onCheckedChange).toHaveBeenCalledTimes(1)
    await expect(handlers.onCheckedChange).toHaveBeenLastCalledWith(true)
    await userEvent.keyboard("{End}")
    const company = within(menu).getByRole("menuitemradio", { name: "Company" })
    await waitFor(() => expect(company).toHaveFocus())
    await userEvent.keyboard("{Enter}")
    await expect(handlers.onValueChange).toHaveBeenCalledTimes(1)
    await expect(handlers.onValueChange).toHaveBeenLastCalledWith("company")
    // Choice items keep the menu open, so several can be changed in one visit.
    await expect(menu).toBeInTheDocument()
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(menu).not.toBeInTheDocument())
    await expect(handlers.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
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
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        Actions
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-40">
        <DropdownMenuItem inset>
          CustomerNotificationPreferencesWithoutSpaces
        </DropdownMenuItem>
      </DropdownMenuContent>
      <Button variant="outline">Outside action</Button>
    </DropdownMenu>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Actions" }))
    const menu = await screen.findByRole("menu")
    await waitFor(() => expect(menu.getBoundingClientRect().width).toBe(160))
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(menu).backgroundColor).toBe(
      getComputedStyle(html).getPropertyValue("--popover").trim()
    )
    await expect(getComputedStyle(menu).boxShadow).not.toBe("none")
    await expect(menu.scrollWidth).toBe(menu.clientWidth)
    await userEvent.click(
      canvas.getByRole("button", { name: "Outside action" })
    )
    await waitFor(() => expect(menu).not.toBeInTheDocument())
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
