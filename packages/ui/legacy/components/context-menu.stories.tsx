import type { Meta, StoryObj } from "@storybook/react-vite"
import { useRef, useState } from "react"
import { expect, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@athene-x/ui/components/context-menu"

const meta = {
  title: "Components/Context Menu",
  component: ContextMenu,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to route keyboard focus around the portal.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof ContextMenu>

export default meta
type Story = StoryObj<typeof meta>

const targetClassName =
  "flex min-h-24 items-center justify-center rounded-md border-(length:--surface-border-width) border-border p-4 text-sm"

export const PointerAndFallback: Story = {
  render: function Example() {
    const [pinned, setPinned] = useState(false)
    const button = useRef<HTMLButtonElement>(null)
    function togglePin() {
      setPinned((value) => !value)
    }

    return (
      <div className="flex w-56 flex-col gap-3">
        <ContextMenu>
          <ContextMenuTrigger className={targetClassName}>
            Customer profile
          </ContextMenuTrigger>
          <ContextMenuContent aria-label="Profile actions" finalFocus={button}>
            <ContextMenuGroup>
              <ContextMenuLabel>Profile</ContextMenuLabel>
              <ContextMenuCheckboxItem
                checked={pinned}
                onCheckedChange={setPinned}
              >
                Pin profile
              </ContextMenuCheckboxItem>
            </ContextMenuGroup>
            <ContextMenuSeparator />
            <ContextMenuItem disabled>Archive</ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
        <Button ref={button} onClick={togglePin} aria-pressed={pinned}>
          Pin profile
        </Button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const anchor = canvas.getByText("Customer profile")
    const button = canvas.getByRole("button", { name: "Pin profile" })
    await userEvent.click(anchor)
    await expect(screen.queryByRole("menu")).toBeNull()
    const { left, top } = anchor.getBoundingClientRect()
    await userEvent.pointer({
      keys: "[MouseRight]",
      target: anchor,
      coords: { clientX: left + 20, clientY: top + 24 },
    })
    const menu = await screen.findByRole("menu", { name: "Profile actions" })
    const pin = within(menu).getByRole("menuitemcheckbox", {
      name: "Pin profile",
    })
    await waitFor(() => expect(menu).toBeVisible())
    await expect(menu.parentElement!.getBoundingClientRect().left).toBeCloseTo(
      left + 22,
      0
    )
    await expect(getComputedStyle(pin).minHeight).toBe("36px")
    await expect(
      within(menu).getByRole("menuitem", { name: "Archive" })
    ).toHaveAttribute("aria-disabled", "true")
    await userEvent.click(pin)
    await expect(pin).toHaveAttribute("aria-checked", "true")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(menu).not.toBeInTheDocument())
    await expect(button).toHaveFocus()
    await expect(button).toHaveAttribute("aria-pressed", "true")
    await userEvent.keyboard("{Enter}")
    await expect(button).toHaveAttribute("aria-pressed", "false")
  },
}

export const Disabled: Story = {
  render: () => (
    <ContextMenu disabled>
      <ContextMenuTrigger className={targetClassName}>
        Archived profile
      </ContextMenuTrigger>
      <ContextMenuContent aria-label="Profile actions">
        <ContextMenuItem>Restore</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
  play: async ({ canvas }) => {
    const target = canvas.getByText("Archived profile")
    await userEvent.pointer({ keys: "[MouseRight]", target })
    await expect(screen.queryByRole("menu")).toBeNull()
    await expect(getComputedStyle(target).minHeight).toBe("96px")
  },
}

export const ChoiceItemsKeyboard: Story = {
  render: function Example() {
    const [density, setDensity] = useState("comfortable")
    return (
      <ContextMenu>
        <ContextMenuTrigger className={targetClassName}>
          Table density: {density}
        </ContextMenuTrigger>
        <ContextMenuContent aria-label="Table options">
          <ContextMenuRadioGroup
            aria-label="Density"
            value={density}
            onValueChange={setDensity}
          >
            <ContextMenuRadioItem value="comfortable">
              Comfortable
            </ContextMenuRadioItem>
            <ContextMenuRadioItem value="compact">Compact</ContextMenuRadioItem>
          </ContextMenuRadioGroup>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive">
            Delete table
            <ContextMenuShortcut aria-hidden="true">Del</ContextMenuShortcut>
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    )
  },
  play: async ({ canvas }) => {
    const target = canvas.getByText(/^Table density/)
    await expect(target).toHaveAttribute("data-slot", "context-menu-trigger")
    const { left, top } = target.getBoundingClientRect()
    await userEvent.pointer({
      keys: "[MouseRight]",
      target,
      coords: { clientX: left + 20, clientY: top + 24 },
    })
    const menu = await screen.findByRole("menu", { name: "Table options" })
    await expect(menu).toHaveAttribute("data-slot", "context-menu-content")
    const comfortable = within(menu).getByRole("menuitemradio", {
      name: "Comfortable",
    })
    const compact = within(menu).getByRole("menuitemradio", { name: "Compact" })
    await expect(comfortable).toHaveAttribute("aria-checked", "true")
    await waitFor(() => expect(menu).toHaveFocus())
    await userEvent.keyboard("{ArrowDown}{ArrowDown}")
    await waitFor(() => expect(compact).toHaveFocus())
    await userEvent.keyboard("{Enter}")
    await expect(compact).toHaveAttribute("aria-checked", "true")
    await expect(comfortable).toHaveAttribute("aria-checked", "false")
    await expect(target).toHaveTextContent("Table density: compact")
    await userEvent.keyboard("{End}")
    const remove = within(menu).getByRole("menuitem", { name: "Delete table" })
    await expect(remove).toHaveFocus()
    await expect(remove).toHaveAttribute("data-variant", "destructive")
    await userEvent.keyboard("{Enter}")
    await waitFor(() => expect(menu).not.toBeInTheDocument())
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
    <ContextMenu>
      <ContextMenuTrigger className={targetClassName}>
        พื้นที่ทำงาน
      </ContextMenuTrigger>
      <ContextMenuContent aria-label="การทำงาน" size="sm" className="w-40">
        <ContextMenuSub>
          <ContextMenuSubTrigger>ส่งออก</ContextMenuSubTrigger>
          <ContextMenuSubContent aria-label="รูปแบบไฟล์">
            <ContextMenuItem>CSV</ContextMenuItem>
          </ContextMenuSubContent>
        </ContextMenuSub>
        <ContextMenuItem>
          CustomerNotificationPreferencesWithoutSpaces
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
  play: async ({ canvas }) => {
    const target = canvas.getByText("พื้นที่ทำงาน")
    const { left, top } = target.getBoundingClientRect()
    await userEvent.pointer({
      keys: "[MouseRight]",
      target,
      coords: { clientX: left + 20, clientY: top + 24 },
    })
    const menu = await screen.findByRole("menu", { name: "การทำงาน" })
    const trigger = within(menu).getByRole("menuitem", { name: "ส่งออก" })
    await waitFor(() => expect(menu.getBoundingClientRect().width).toBe(160))
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(menu).borderTopWidth).toBe(
      getComputedStyle(html).getPropertyValue("--surface-border-width").trim()
    )
    await expect(getComputedStyle(menu).boxShadow).not.toBe("none")
    await expect(getComputedStyle(trigger).minHeight).toBe("32px")
    await expect(menu.scrollWidth).toBe(menu.clientWidth)
    await userEvent.hover(trigger)
    await screen.findByRole("menuitem", { name: "CSV" })
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
