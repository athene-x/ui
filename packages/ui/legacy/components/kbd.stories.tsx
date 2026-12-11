import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconArrowLeft, IconArrowUp, IconCommand } from "@tabler/icons-react"
import { expect, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@athene-x/ui/components/dropdown-menu"
import { Kbd, KbdGroup } from "@athene-x/ui/components/kbd"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@athene-x/ui/components/tooltip"

const meta = {
  title: "Components/Kbd",
  component: Kbd,
  args: { children: "Esc" },
} satisfies Meta<typeof Kbd>

export default meta
type Story = StoryObj<typeof meta>

export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-2">
      <Kbd {...args} />
      <Kbd size="sm">Enter</Kbd>
    </div>
  ),
  play: async ({ canvas }) => {
    const key = canvas.getByText("Esc")
    await expect(key.tagName).toBe("KBD")
    await expect(key).not.toHaveAttribute("tabindex")
    await expect(key.getBoundingClientRect().height).toBe(24)
    await expect(canvas.getByText("Enter").getBoundingClientRect().height).toBe(
      20
    )
  },
}

export const SingleKey: Story = {
  args: { children: "K" },
  render: (args) => (
    <p className="text-sm">
      Press <Kbd {...args} /> to search, or <Kbd size="sm">/</Kbd> in menus.
    </p>
  ),
  play: async ({ canvas }) => {
    const key = canvas.getByText("K")
    const small = canvas.getByText("/")
    // A single glyph still gets a square keycap, not a sliver.
    await expect(key.getBoundingClientRect()).toMatchObject({
      width: 24,
      height: 24,
    })
    await expect(small.getBoundingClientRect()).toMatchObject({
      width: 20,
      height: 20,
    })
    const style = getComputedStyle(key)
    await expect(style.fontSize).toBe("12px")
    await expect(style.verticalAlign).toBe("middle")
    await expect(style.fontFamily).toMatch(/mono/i)
    await expect(style.display).toBe("inline-flex")
  },
}

export const Shortcut: Story = {
  render: () => (
    <p className="w-24">
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <Kbd>
          <IconArrowUp aria-hidden="true" />
          <span className="sr-only">Up Arrow</span>
        </Kbd>
        <Kbd>Enter</Kbd>
      </KbdGroup>
    </p>
  ),
  play: async ({ canvas, canvasElement }) => {
    const group = canvasElement.querySelector("[data-slot=kbd-group]")!
    const ctrl = canvas.getByText("Ctrl")
    const arrow = canvas.getByText("Up Arrow")
    const enter = canvas.getByText("Enter")
    await expect(group.tagName).toBe("KBD")
    await expect(group).toContainElement(arrow.closest("kbd")!)
    await expect(enter.getBoundingClientRect().top).toBeGreaterThan(
      ctrl.getBoundingClientRect().top
    )
  },
}

export const Combination: Story = {
  render: () => (
    <KbdGroup aria-label="Ctrl Shift P" className="text-sm">
      <Kbd>Ctrl</Kbd>
      <span aria-hidden="true">+</span>
      <Kbd>Shift</Kbd>
      <span aria-hidden="true">+</span>
      <Kbd>P</Kbd>
    </KbdGroup>
  ),
  play: async ({ canvas, canvasElement }) => {
    const group = canvasElement.querySelector("[data-slot=kbd-group]")!
    const keys = [...group.querySelectorAll("[data-slot=kbd]")]
    const separators = canvas.getAllByText("+")
    await expect(keys).toHaveLength(3)
    await expect(separators).toHaveLength(2)
    for (const separator of separators) {
      await expect(separator.tagName).toBe("SPAN")
    }
    // Everything sits on one row: the group is no taller than a keycap.
    await expect(group.getBoundingClientRect().height).toBe(24)
    await expect(
      new Set(keys.map((key) => Math.round(key.getBoundingClientRect().top)))
        .size
    ).toBe(1)
    await expect(group).toHaveAccessibleName("Ctrl Shift P")
  },
}

export const Icons: Story = {
  render: () => (
    <KbdGroup>
      <Kbd>
        <IconCommand aria-hidden="true" />
        <span className="sr-only">Command</span>
      </Kbd>
      <Kbd>
        <IconArrowLeft aria-hidden="true" className="size-4" />
        <span className="sr-only">Left Arrow</span>
      </Kbd>
    </KbdGroup>
  ),
  play: async ({ canvas }) => {
    const command = canvas.getByText("Command").closest("kbd")!
    const arrow = canvas.getByText("Left Arrow").closest("kbd")!
    await expect(
      command.querySelector("svg")!.getBoundingClientRect().width
    ).toBe(12)
    await expect(
      arrow.querySelector("svg")!.getBoundingClientRect().width
    ).toBe(16)
    await expect(command.getBoundingClientRect().height).toBe(24)
    await expect(command).toHaveTextContent("Command")
  },
}

export const LongLabels: Story = {
  render: () => (
    <div className="grid w-28 gap-2 text-sm">
      <Kbd>Print Screen</Kbd>
      <Kbd lang="th">แป้นเว้นวรรค</Kbd>
      <Kbd size="sm">Page Down</Kbd>
    </div>
  ),
  play: async ({ canvas }) => {
    const print = canvas.getByText("Print Screen")
    const space = canvas.getByText("แป้นเว้นวรรค")
    const pageDown = canvas.getByText("Page Down")
    for (const key of [print, space, pageDown]) {
      await expect(key.getBoundingClientRect().width).toBeGreaterThan(24)
      await expect(key.getBoundingClientRect().width).toBeLessThanOrEqual(112)
    }
    // Long names grow the keycap on one line rather than stacking words.
    await expect(print.getBoundingClientRect().height).toBe(24)
    await expect(space.getBoundingClientRect().height).toBe(24)
    await expect(pageDown.getBoundingClientRect().height).toBe(20)
  },
}

export const Translated: Story = {
  render: () => (
    <p lang="th" className="text-sm">
      กด{" "}
      <KbdGroup aria-label="Ctrl และ ลูกศรขึ้น">
        <Kbd>Ctrl</Kbd>
        <Kbd>
          <IconArrowUp aria-hidden="true" />
          <span className="sr-only">ลูกศรขึ้น</span>
        </Kbd>
      </KbdGroup>{" "}
      เพื่อเลื่อนขึ้น หรือ <Kbd>ฟ</Kbd> เพื่อค้นหา
    </p>
  ),
  play: async ({ canvas, canvasElement }) => {
    const group = canvasElement.querySelector("[data-slot=kbd-group]")!
    await expect(group).toHaveAccessibleName("Ctrl และ ลูกศรขึ้น")
    const label = canvas.getByText("ลูกศรขึ้น")
    await expect(label).toHaveClass("sr-only")
    await expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(1)
    await expect(canvas.getByText("ฟ").getBoundingClientRect().width).toBe(24)
  },
}

export const ShortcutList: Story = {
  render: () => (
    <dl className="grid w-64 grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 text-sm">
      <dt>Search</dt>
      <dd>
        <KbdGroup render={<span />}>
          <Kbd size="sm">Ctrl</Kbd>
          <Kbd size="sm">K</Kbd>
        </KbdGroup>
      </dd>
      <dt>Save</dt>
      <dd>
        <KbdGroup render={<span />}>
          <Kbd size="sm">Ctrl</Kbd>
          <Kbd size="sm">S</Kbd>
        </KbdGroup>
      </dd>
    </dl>
  ),
  play: async ({ canvas, canvasElement }) => {
    const groups = [...canvasElement.querySelectorAll("[data-slot=kbd-group]")]
    await expect(groups).toHaveLength(2)
    for (const group of groups) {
      await expect(group.tagName).toBe("SPAN")
      await expect(group).toHaveClass("inline-flex")
    }
    const search = canvas.getByText("Search")
    const key = canvas.getByText("K")
    await expect(key.tagName).toBe("KBD")
    await expect(
      Math.abs(
        key.getBoundingClientRect().top +
          key.getBoundingClientRect().height / 2 -
          (search.getBoundingClientRect().top +
            search.getBoundingClientRect().height / 2)
      )
    ).toBeLessThan(2)
  },
}

export const InTooltip: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" />}>
        Search
      </TooltipTrigger>
      <TooltipContent>
        Find a conversation <Kbd size="sm">/</Kbd>
      </TooltipContent>
    </Tooltip>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Search" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    const hint = await screen.findByText("Find a conversation")
    const key = within(hint).getByText("/")
    await expect(key.tagName).toBe("KBD")
    // Poll until the open transition (scale 0.95) has finished.
    await waitFor(() => expect(key.getBoundingClientRect().height).toBe(20))
    await expect(key.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      hint.getBoundingClientRect().bottom
    )
    // The tooltip is a hint only, so the shortcut must not become the name.
    await expect(trigger).toHaveAccessibleName("Search")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(hint).not.toBeInTheDocument())
  },
}

export const MenuShortcut: Story = {
  parameters: {
    a11y: {
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        File
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuItem>
          New file
          <DropdownMenuShortcut aria-hidden="true">
            <KbdGroup>
              <Kbd size="sm">Ctrl</Kbd>
              <Kbd size="sm">N</Kbd>
            </KbdGroup>
          </DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem>
          Save
          <DropdownMenuShortcut aria-hidden="true">
            <KbdGroup>
              <Kbd size="sm">Ctrl</Kbd>
              <Kbd size="sm">S</Kbd>
            </KbdGroup>
          </DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  play: async ({ canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole("button", { name: "File" })).toHaveFocus()
    await userEvent.keyboard("{ArrowDown}")
    const item = await screen.findByRole("menuitem", { name: "New file" })
    await waitFor(() => expect(item).toHaveFocus())
    const keys = [...item.querySelectorAll("[data-slot=kbd]")]
    await expect(keys).toHaveLength(2)
    // Poll until the menu's open transition (scale 0.95) has finished.
    for (const key of keys) {
      await waitFor(() => expect(key.getBoundingClientRect().height).toBe(20))
    }
    const itemRect = item.getBoundingClientRect()
    const lastKey = keys[1]!.getBoundingClientRect()
    await expect(itemRect.right - lastKey.right).toBeLessThan(16)
    await expect(itemRect.height).toBeGreaterThanOrEqual(lastKey.height)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(item).not.toBeInTheDocument())
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  args: { children: "Page Down", render: <kbd className="rounded-lg" /> },
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="bg-background p-2">
          <Kbd {...args} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const keys = canvas.getAllByText("Page Down")
    await expect(
      keys.map((key) => getComputedStyle(key).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    await expect(
      new Set(keys.map((key) => getComputedStyle(key).backgroundColor)).size
    ).toBe(3)
    await expect(keys[0]).toHaveClass("rounded-lg")
  },
}

export const LightThemes: Story = {
  ...Themed,
  globals: { theme: "light" },
  play: async ({ canvas }) => {
    await expect(document.documentElement).not.toHaveClass("dark")
    const keys = canvas.getAllByText("Page Down")
    await expect(keys.map((key) => getComputedStyle(key).fontWeight)).toEqual([
      "700",
      "600",
      "500",
    ])
    for (const key of keys) {
      await expect(getComputedStyle(key).color).not.toBe(
        getComputedStyle(key).backgroundColor
      )
    }
  },
}
