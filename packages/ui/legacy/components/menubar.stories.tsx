import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, screen, userEvent, waitFor, within } from "storybook/test"

import { Direction } from "@athene-x/ui/components/direction"
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from "@athene-x/ui/components/menubar"

const meta = {
  title: "Components/Menubar",
  component: Menubar,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to route keyboard focus around the portal.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof Menubar>

export default meta
type Story = StoryObj<typeof meta>

export const Keyboard: Story = {
  render: function Example() {
    const [result, setResult] = useState("")
    return (
      <div className="grid gap-2">
        <Menubar aria-label="Editor">
          <MenubarMenu>
            <MenubarTrigger>File</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onClick={() => setResult("Saved")}>Save</MenubarItem>
              <MenubarItem disabled>Upload</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger>Edit</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onClick={() => setResult("Undone")}>
                Undo
              </MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
        <output>{result}</output>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("menubar", { name: "Editor" })
    const file = within(bar).getByRole("menuitem", { name: "File" })
    const edit = within(bar).getByRole("menuitem", { name: "Edit" })
    await userEvent.tab()
    await expect(file).toHaveFocus()
    await expect(getComputedStyle(file).minHeight).toBe("36px")
    await userEvent.keyboard("{ArrowRight}")
    await expect(edit).toHaveFocus()
    await userEvent.keyboard("{ArrowDown}")
    const undo = await screen.findByRole("menuitem", { name: "Undo" })
    await waitFor(() => expect(undo).toHaveFocus())
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByRole("status")).toHaveTextContent("Undone")
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())
    await waitFor(() => expect(edit).toHaveFocus())
    await userEvent.keyboard("{ArrowLeft}{ArrowDown}")
    const upload = await screen.findByRole("menuitem", { name: "Upload" })
    await expect(upload).toHaveAttribute("aria-disabled", "true")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(file).toHaveFocus())
  },
}

export const VerticalChoices: Story = {
  render: () => (
    <Menubar
      aria-label="ตัวเลือก"
      size="sm"
      orientation="vertical"
      className="w-32"
    >
      <MenubarMenu>
        <MenubarTrigger>มุมมอง</MenubarTrigger>
        <MenubarContent side="inline-end">
          <MenubarCheckboxItem>แสดงรายละเอียด</MenubarCheckboxItem>
          <MenubarSeparator />
          <MenubarRadioGroup defaultValue="list" aria-label="Layout">
            <MenubarRadioItem value="list">List</MenubarRadioItem>
            <MenubarRadioItem value="grid">Grid</MenubarRadioItem>
          </MenubarRadioGroup>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger disabled>แชร์</MenubarTrigger>
        <MenubarContent side="inline-end">
          <MenubarItem>Email</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("menubar", { name: "ตัวเลือก" })
    const trigger = within(bar).getByRole("menuitem", { name: "มุมมอง" })
    await expect(getComputedStyle(bar).flexDirection).toBe("column")
    await expect(getComputedStyle(trigger).minHeight).toBe("32px")
    await userEvent.click(trigger)
    const menu = await screen.findByRole("menu")
    const checkbox = within(menu).getByRole("menuitemcheckbox")
    await userEvent.click(checkbox)
    await expect(checkbox).toHaveAttribute("aria-checked", "true")
    await userEvent.click(
      within(menu).getByRole("menuitemradio", { name: "Grid" })
    )
    await expect(
      within(menu).getByRole("menuitemradio", { name: "Grid" })
    ).toHaveAttribute("aria-checked", "true")
  },
}

export const SubmenuAndDisabledTrigger: Story = {
  render: function Example() {
    const [result, setResult] = useState("")
    return (
      <div className="grid gap-2">
        <Menubar aria-label="Document">
          <MenubarMenu>
            <MenubarTrigger>File</MenubarTrigger>
            <MenubarContent>
              <MenubarGroup>
                <MenubarLabel>Send</MenubarLabel>
                <MenubarSub>
                  <MenubarSubTrigger>Share</MenubarSubTrigger>
                  <MenubarSubContent>
                    <MenubarItem onClick={() => setResult("Link emailed")}>
                      Email link
                    </MenubarItem>
                  </MenubarSubContent>
                </MenubarSub>
              </MenubarGroup>
              <MenubarItem>
                Print
                <MenubarShortcut>Ctrl+P</MenubarShortcut>
              </MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger disabled>History</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>Restore</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger>Help</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>Documentation</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
        <output>{result}</output>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("menubar", { name: "Document" })
    const file = within(bar).getByRole("menuitem", { name: "File" })
    const history = within(bar).getByRole("menuitem", { name: "History" })
    const help = within(bar).getByRole("menuitem", { name: "Help" })
    await expect(bar).toHaveAttribute("data-slot", "menubar")
    await expect(bar).toHaveAttribute("data-size", "default")
    await expect(file).toHaveAttribute("data-slot", "menubar-trigger")

    await expect(history).toHaveAttribute("aria-disabled", "true")
    await userEvent.click(history, { pointerEventsCheck: 0 })
    await expect(screen.queryByRole("menu")).toBeNull()

    await userEvent.click(file)
    const menu = await screen.findByRole("menu")
    await expect(menu).toHaveAttribute("data-slot", "menubar-content")
    await expect(file).toHaveAttribute("aria-expanded", "true")
    await waitFor(() =>
      expect(within(menu).getByRole("group", { name: "Send" })).toBeVisible()
    )
    await expect(
      within(menu).getByRole("menuitem", { name: /Print/ })
    ).toHaveTextContent("Ctrl+P")

    const share = within(menu).getByRole("menuitem", { name: "Share" })
    await userEvent.keyboard("{ArrowDown}")
    await waitFor(() => expect(share).toHaveFocus())
    await userEvent.keyboard("{ArrowRight}")
    const email = await screen.findByRole("menuitem", { name: "Email link" })
    await waitFor(() => expect(email).toHaveFocus())
    // Base UI drops aria-expanded while the submenu is open, so VoiceOver
    // announces the first item instead of the state change.
    await expect(share).toHaveAttribute("aria-haspopup", "menu")
    await userEvent.keyboard("{ArrowLeft}")
    await waitFor(() => expect(share).toHaveFocus())
    await userEvent.keyboard("{ArrowRight}")
    await waitFor(async () =>
      expect(
        await screen.findByRole("menuitem", { name: "Email link" })
      ).toHaveFocus()
    )
    await userEvent.keyboard("{Enter}")
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent("Link emailed")
    )
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())

    // With a menu open, pointing at another trigger switches menus.
    await userEvent.click(file)
    await screen.findByRole("menuitem", { name: "Share" })
    await userEvent.hover(help)
    const documentation = await screen.findByRole("menuitem", {
      name: "Documentation",
    })
    await waitFor(() => expect(documentation).toBeVisible())
    await waitFor(() =>
      expect(screen.queryByRole("menuitem", { name: "Share" })).toBeNull()
    )
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())
  },
}

export const RightToLeft: Story = {
  render: () => (
    <Direction direction="rtl">
      <Menubar aria-label="محرر">
        <MenubarMenu>
          <MenubarTrigger>ملف</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>حفظ</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>تحرير</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>تراجع</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
    </Direction>
  ),
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("menubar", { name: "محرر" })
    const file = within(bar).getByRole("menuitem", { name: "ملف" })
    const edit = within(bar).getByRole("menuitem", { name: "تحرير" })
    await expect(file.getBoundingClientRect().left).toBeGreaterThan(
      edit.getBoundingClientRect().left
    )
    await userEvent.tab()
    await expect(file).toHaveFocus()
    // Arrow keys follow the reading direction.
    await userEvent.keyboard("{ArrowLeft}")
    await expect(edit).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(file).toHaveFocus()
    await userEvent.keyboard("{ArrowDown}")
    const save = await screen.findByRole("menuitem", { name: "حفظ" })
    await waitFor(() => expect(save).toHaveFocus())
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(file).toHaveFocus())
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
    <Menubar aria-label="Workspace actions">
      <MenubarMenu>
        <MenubarTrigger>Workspace</MenubarTrigger>
        <MenubarContent className="w-40">
          <MenubarItem>
            CustomerNotificationPreferencesWithoutSpaces
          </MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
  play: async ({ canvas }) => {
    const bar = canvas.getByRole("menubar", { name: "Workspace actions" })
    await userEvent.click(within(bar).getByRole("menuitem"))
    const menu = await screen.findByRole("menu")
    await waitFor(() => expect(menu.getBoundingClientRect().width).toBe(160))
    const html = document.documentElement
    const theme = getComputedStyle(html)
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(bar).borderTopWidth).toBe(
      theme.getPropertyValue("--control-border-width").trim()
    )
    await expect(getComputedStyle(menu).boxShadow).not.toBe("none")
    await expect(menu.scrollWidth).toBe(menu.clientWidth)
    await userEvent.keyboard("{Escape}")
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
