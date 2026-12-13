import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import type * as React from "react"
import { expect, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@athene-x/ui/components/dropdown-menu"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@athene-x/ui/components/input-group"
import { Kbd, KbdGroup } from "@athene-x/ui/components/kbd"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@athene-x/ui/components/tooltip"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import { expectSameSnapshot, referencePlay, snapshot } from "../internal/story"

// Every story here is dark: upstream's cap fails color-contrast in the light
// theme (4.34:1, KbdLight's axe exception in src/examples) and passes in the
// dark one. So there is no light Matrix, and no override of upstream's rules.
const meta = {
  title: "Components/Kbd",
  component: Kbd,
  args: { children: "Esc" },
  globals: { theme: "dark" },
} satisfies Meta<typeof Kbd>

export default meta
type Story = StoryObj<typeof meta>

const size = (element: Element) => {
  const { width, height } = element.getBoundingClientRect()
  return [width, height]
}

const ArrowUp = () => (
  <IconPlaceholder
    lucide="ChevronUpIcon"
    tabler="IconChevronUp"
    hugeicons="ArrowUp01Icon"
    phosphor="CaretUpIcon"
    remixicon="RiArrowUpSLine"
    aria-hidden="true"
  />
)

// Legacy's `sm` is upstream's cap (no prop) and legacy's `default` is `lg`.
export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-2">
      <Kbd {...args} size="lg" />
      <Kbd>Enter</Kbd>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const key = canvas.getByText("Esc")
    await expect(key.tagName).toBe("KBD")
    await expect(key).not.toHaveAttribute("tabindex")
    await expect(key).not.toHaveAttribute("data-size")
    await expect(key).not.toHaveAttribute("size")
    await expect(key.getBoundingClientRect().height).toBe(24)
    await expect(canvas.getByText("Enter").getBoundingClientRect().height).toBe(
      20
    )
  }),
}

export const SingleKey: Story = {
  args: { children: "K" },
  render: (args) => (
    <p className="text-sm">
      Press <Kbd {...args} size="lg" /> to search, or <Kbd>/</Kbd> in menus.
    </p>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const key = canvas.getByText("K")
    // A single glyph still gets a square keycap, not a sliver.
    await expect(size(key)).toEqual([24, 24])
    await expect(size(canvas.getByText("/"))).toEqual([20, 20])
    const style = getComputedStyle(key)
    await expect(style.fontSize).toBe("12px")
    await expect(style.display).toBe("inline-flex")
  }),
}

export const Shortcut: Story = {
  render: () => (
    <p>
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <Kbd>
          <ArrowUp />
          <span className="sr-only">Up Arrow</span>
        </Kbd>
        <Kbd>Enter</Kbd>
      </KbdGroup>
    </p>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const group = canvasElement.querySelector("[data-slot=kbd-group]")!
    await expect(group.tagName).toBe("KBD")
    await expect(group).toContainElement(
      canvas.getByText("Up Arrow").closest("[data-slot=kbd]") as HTMLElement
    )
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const group = canvasElement.querySelector("[data-slot=kbd-group]")!
    const keys = [...group.querySelectorAll("[data-slot=kbd]")]
    const separators = canvas.getAllByText("+")
    await expect(keys).toHaveLength(3)
    await expect(separators).toHaveLength(2)
    for (const separator of separators) {
      await expect(separator.tagName).toBe("SPAN")
    }
    // Everything sits on one row: the group is no taller than a keycap.
    await expect(group.getBoundingClientRect().height).toBe(20)
    await expect(
      new Set(keys.map((key) => Math.round(key.getBoundingClientRect().top)))
        .size
    ).toBe(1)
    await expect(group).toHaveAccessibleName("Ctrl Shift P")
  }),
}

export const Icons: Story = {
  render: () => (
    <KbdGroup>
      <Kbd>
        <ArrowUp />
        <span className="sr-only">Up Arrow</span>
      </Kbd>
      <Kbd size="lg">
        <IconPlaceholder
          lucide="ChevronLeftIcon"
          tabler="IconChevronLeft"
          hugeicons="ArrowLeft01Icon"
          phosphor="CaretLeftIcon"
          remixicon="RiArrowLeftSLine"
          aria-hidden="true"
          className="size-4"
        />
        <span className="sr-only">Left Arrow</span>
      </Kbd>
    </KbdGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const up = canvas.getByText("Up Arrow").closest("[data-slot=kbd]")!
    const left = canvas.getByText("Left Arrow").closest("[data-slot=kbd]")!
    await expect(size(up.querySelector("svg")!)).toEqual([12, 12])
    // A size class on the icon wins over the cap's.
    await expect(size(left.querySelector("svg")!)).toEqual([16, 16])
    await expect(up.getBoundingClientRect().height).toBe(20)
    await expect(left.getBoundingClientRect().height).toBe(24)
    await expect(up).toHaveTextContent("Up Arrow")
  }),
}

export const LongLabels: Story = {
  render: () => (
    <div className="grid w-28 justify-items-start gap-2 text-sm">
      <Kbd>Print Screen</Kbd>
      <Kbd lang="th">แป้นเว้นวรรค</Kbd>
      <Kbd size="lg">Page Down</Kbd>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const print = canvas.getByText("Print Screen")
    const space = canvas.getByText("แป้นเว้นวรรค")
    const pageDown = canvas.getByText("Page Down")
    for (const key of [print, space, pageDown]) {
      await expect(key.getBoundingClientRect().width).toBeGreaterThan(24)
      await expect(key.getBoundingClientRect().width).toBeLessThanOrEqual(112)
    }
    // Long names grow the keycap on one line rather than stacking words.
    await expect(print.getBoundingClientRect().height).toBe(20)
    await expect(space.getBoundingClientRect().height).toBe(20)
    await expect(pageDown.getBoundingClientRect().height).toBe(24)
  }),
}

export const Translated: Story = {
  render: () => (
    <p lang="th" className="text-sm">
      กด{" "}
      <KbdGroup aria-label="Ctrl และ ลูกศรขึ้น">
        <Kbd>Ctrl</Kbd>
        <Kbd>
          <ArrowUp />
          <span className="sr-only">ลูกศรขึ้น</span>
        </Kbd>
      </KbdGroup>{" "}
      เพื่อเลื่อนขึ้น หรือ <Kbd>ฟ</Kbd> เพื่อค้นหา
    </p>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const group = canvasElement.querySelector("[data-slot=kbd-group]")!
    await expect(group).toHaveAccessibleName("Ctrl และ ลูกศรขึ้น")
    const label = canvas.getByText("ลูกศรขึ้น")
    await expect(label).toHaveClass("sr-only")
    await expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(1)
    await expect(canvas.getByText("ฟ").getBoundingClientRect().width).toBe(20)
  }),
}

export const ShortcutList: Story = {
  render: () => (
    <dl className="grid w-64 grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 text-sm">
      <dt>Search</dt>
      <dd>
        <KbdGroup render={<span />}>
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </dd>
      <dt>Save</dt>
      <dd>
        <KbdGroup render={<span />}>
          <Kbd>Ctrl</Kbd>
          <Kbd>S</Kbd>
        </KbdGroup>
      </dd>
    </dl>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const groups = [...canvasElement.querySelectorAll("[data-slot=kbd-group]")]
    await expect(groups).toHaveLength(2)
    for (const group of groups) {
      await expect(group.tagName).toBe("SPAN")
      await expect(group).toHaveClass("inline-flex")
    }
    const search = canvas.getByText("Search").getBoundingClientRect()
    const key = canvas.getByText("K")
    await expect(key.tagName).toBe("KBD")
    const box = key.getBoundingClientRect()
    await expect(
      Math.abs(box.top + box.height / 2 - (search.top + search.height / 2))
    ).toBeLessThan(2)
  }),
}

// The render element's own props win over the part's, and classes merge.
export const Render: Story = {
  render: () => (
    <KbdGroup
      title="from the part"
      className="gap-2"
      render={<span id="group" title="from render" />}
    >
      <Kbd
        size="lg"
        title="from the part"
        render={<kbd id="key" title="from render" className="rounded-full" />}
      >
        Tab
      </Kbd>
    </KbdGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const key = canvas.getByText("Tab")
    const group = key.parentElement!
    await expect(group.tagName).toBe("SPAN")
    await expect(group).toHaveAttribute("id", "group")
    await expect(group).toHaveAttribute("title", "from render")
    await expect(group).toHaveAttribute("data-slot", "kbd-group")
    await expect(group).toHaveClass("gap-2", "inline-flex")
    await expect(key).toHaveAttribute("id", "key")
    await expect(key).toHaveAttribute("title", "from render")
    await expect(key).toHaveAttribute("data-slot", "kbd")
    await expect(key).toHaveClass("rounded-full", "select-none")
    await expect(key.getBoundingClientRect().height).toBe(24)
    await expect(key).not.toHaveAttribute("render")
  }),
}

// `lg` sizes are the same right to left.
export const RightToLeft: Story = {
  render: () => (
    <div dir="rtl">
      <KbdGroup>
        <Kbd size="lg">K</Kbd>
        <Kbd>N</Kbd>
      </KbdGroup>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const large = canvas.getByText("K")
    const plain = canvas.getByText("N")
    await expect(size(large)).toEqual([24, 24])
    await expect(size(plain)).toEqual([20, 20])
    await expect(large.getBoundingClientRect().left).toBeGreaterThan(
      plain.getBoundingClientRect().left
    )
  }),
}

// An `lg` cap keeps upstream's colours inside a tooltip.
export const InTooltip: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline" />}>
          Search
        </TooltipTrigger>
        <TooltipContent>
          Find a conversation <Kbd size="lg">/</Kbd> <Kbd>K</Kbd>
        </TooltipContent>
      </Tooltip>
      <Kbd size="lg">outside</Kbd>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Search" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    const hint = await screen.findByText("Find a conversation")
    const large = within(hint).getByText("/")
    await expect(large.tagName).toBe("KBD")
    // Poll until the open transition (scale 0.95) has finished.
    await waitFor(() => expect(large.getBoundingClientRect().height).toBe(24))
    await expect(large.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      hint.getBoundingClientRect().bottom
    )
    const background = (element: Element) =>
      getComputedStyle(element).backgroundColor
    await expect(background(large)).toBe(
      background(within(hint).getByText("K"))
    )
    await expect(background(large)).not.toBe(
      background(canvas.getByText("outside"))
    )
    // The tooltip is a hint only, so the shortcut must not become the name.
    await expect(trigger).toHaveAccessibleName("Search")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(hint).not.toBeInTheDocument())
  }),
}

export const MenuShortcut: Story = {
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
              <Kbd>Ctrl</Kbd>
              <Kbd>N</Kbd>
            </KbdGroup>
          </DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem>
          Save
          <DropdownMenuShortcut aria-hidden="true">
            <KbdGroup>
              <Kbd>Ctrl</Kbd>
              <Kbd>S</Kbd>
            </KbdGroup>
          </DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
}

const matrix: Story = {
  render: () => (
    <div className="grid justify-items-start gap-2">
      {([undefined, "lg"] as const).map((capSize) => (
        <div key={capSize ?? "default"} className="flex items-center gap-2">
          <Kbd size={capSize}>K</Kbd>
          <Kbd size={capSize}>Enter</Kbd>
          <Kbd size={capSize}>
            <ArrowUp />
            <span className="sr-only">Up Arrow</span>
          </Kbd>
          <KbdGroup render={<span />}>
            <Kbd size={capSize}>Ctrl</Kbd>
            <Kbd size={capSize} render={<span />}>
              S
            </Kbd>
          </KbdGroup>
          <InputGroup className="w-40">
            <InputGroupInput aria-label="Search" />
            <InputGroupAddon align="inline-end">
              <Kbd size={capSize}>K</Kbd>
            </InputGroupAddon>
          </InputGroup>
        </div>
      ))}
    </div>
  ),
}

export const MatrixDark = matrix

// upstream-replica: kbd Kbd KbdGroup
function UpstreamKbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "cn-kbd pointer-events-none inline-flex items-center justify-center select-none",
        className
      )}
      {...props}
    />
  )
}

function UpstreamKbdGroup({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <kbd
      data-slot="kbd-group"
      className={cn("cn-kbd-group inline-flex items-center", className)}
      {...props}
    />
  )
}
// end upstream-replica

/** With upstream's props only, the DOM and look are upstream's. */
export const KbdMatchesUpstream: Story = {
  render: () => (
    <div className="grid justify-items-start gap-4">
      {(
        [
          ["ours", Kbd, KbdGroup],
          ["theirs", UpstreamKbd, UpstreamKbdGroup],
        ] as const
      ).map(([id, Key, Group]) => (
        <div key={id} data-testid={id} className="relative grid w-64 gap-2">
          <Key>K</Key>
          <Group>
            <Key>Ctrl</Key>
            <Key>
              <ArrowUp />
              <span className="sr-only">Up Arrow</span>
            </Key>
          </Group>
          <InputGroup>
            <InputGroupInput aria-label={`Search ${id}`} />
            <InputGroupAddon align="inline-end">
              <Key>K</Key>
            </InputGroupAddon>
          </InputGroup>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    const names = (root: HTMLElement) =>
      [...root.querySelectorAll("kbd")].map(
        (part) => new Set(part.getAttributeNames())
      )
    await expect(names(ours)).toEqual(names(theirs))
  },
}

/**
 * In every style, `lg` is one spacing unit higher and wider than upstream's
 * cap, no prop is upstream's, and the caller's classes beat `lg`.
 */
export const KbdSizeInEveryStyle: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <UpstreamKbd data-testid="replica">K</UpstreamKbd>
      <Kbd data-testid="default">K</Kbd>
      <Kbd data-testid="named" size="default">
        K
      </Kbd>
      <Kbd data-testid="lg" size="lg">
        K
      </Kbd>
      <Kbd data-testid="caller" size="lg" className="h-8 min-w-8">
        K
      </Kbd>
    </div>
  ),
  play: async ({ canvas }) => {
    const cap = (id: string) => {
      const style = getComputedStyle(canvas.getByTestId(id))
      return [parseFloat(style.height), parseFloat(style.minWidth)]
    }
    const [height, minWidth] = cap("replica") as [number, number]
    await expect(cap("default")).toEqual([height, minWidth])
    await expect(cap("named")).toEqual([height, minWidth])
    await expect(cap("lg")).toEqual([height + 4, minWidth + 4])
    await expect(cap("caller")).toEqual([32, 32])
  },
}
