import { ContextMenu as ContextMenuPrimitive } from "@base-ui/react/context-menu"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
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

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
  wait,
} from "../internal/story"

const meta = {
  title: "Components/Context Menu",
  component: ContextMenu,
} satisfies Meta<typeof ContextMenu>

export default meta
type Story = StoryObj<typeof meta>

/** Waits until every animation and transition in `element` has finished. */
async function settle(element: HTMLElement) {
  await Promise.all(
    element
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished)
  )
}

/**
 * Asserts that no popup of one group covers a popup of the other, so axe sees
 * both. A submenu overlaps its own parent's edge, as upstream places it.
 */
async function expectApart(one: HTMLElement[], other: HTMLElement[]) {
  const covered = one.flatMap((first) => {
    const a = first.getBoundingClientRect()
    return other
      .map((second) => second.getBoundingClientRect())
      .filter(
        (b) =>
          a.left < b.right &&
          b.left < a.right &&
          a.top < b.bottom &&
          b.top < a.bottom
      )
      .map((b) => `${a.x},${a.y} and ${b.x},${b.y}`)
  })
  await expect(covered).toEqual([])
}

async function findPopup(testId: string): Promise<HTMLElement> {
  const popup = await screen.findByTestId(testId)
  await settle(popup)
  return popup
}

async function expectNoMenu() {
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull())
}

/** Right-clicks `target` at the given distance from its top left corner. */
async function rightClick(target: Element, x = 20, y = 24) {
  const { left, top } = target.getBoundingClientRect()
  await userEvent.pointer({
    keys: "[MouseRight]",
    target,
    coords: { clientX: left + x, clientY: top + y },
  })
}

const targetClassName =
  "flex min-h-24 items-center justify-center rounded-md border p-4 text-sm"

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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const anchor = canvas.getByText("Customer profile")
    const button = canvas.getByRole("button", { name: "Pin profile" })
    await userEvent.click(anchor)
    await wait(100)
    await expect(screen.queryByRole("menu")).toBeNull()
    const { left, top } = anchor.getBoundingClientRect()
    await rightClick(anchor)
    const menu = await screen.findByRole("menu", { name: "Profile actions" })
    const pin = within(menu).getByRole("menuitemcheckbox", {
      name: "Pin profile",
    })
    await settle(menu)
    // Upstream's offsets: at the pointer, 4px down (side right, align start).
    const box = menu.parentElement!.getBoundingClientRect()
    await expect(box.left).toBeCloseTo(left + 20, 0)
    await expect(box.top).toBeCloseTo(top + 24 + 4, 0)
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
  }),
}

// The enabled area beside the disabled one shows that a right click opens a
// menu here, so that no menu on the disabled one means something.
export const Disabled: Story = {
  render: () => (
    <div className="flex w-56 flex-col gap-3">
      <ContextMenu disabled>
        <ContextMenuTrigger className={targetClassName}>
          Archived profile
        </ContextMenuTrigger>
        <ContextMenuContent aria-label="Archived actions">
          <ContextMenuItem>Restore</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <ContextMenu>
        <ContextMenuTrigger className={targetClassName}>
          Current profile
        </ContextMenuTrigger>
        <ContextMenuContent aria-label="Current actions">
          <ContextMenuItem>Archive</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await rightClick(canvas.getByText("Archived profile"))
    await wait(100)
    await expect(screen.queryByRole("menu")).toBeNull()
    await rightClick(canvas.getByText("Current profile"))
    await screen.findByRole("menu", { name: "Current actions" })
    await userEvent.keyboard("{Escape}")
    await expectNoMenu()
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const target = canvas.getByText(/^Table density/)
    await expect(target).toHaveAttribute("data-slot", "context-menu-trigger")
    await rightClick(target)
    const menu = await screen.findByRole("menu", { name: "Table options" })
    await expect(menu).toHaveAttribute("data-slot", "context-menu-content")
    await expect(menu).not.toHaveAttribute("data-spacing")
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
  }),
}

function PassThroughExample() {
  const [target, setTarget] = useState<HTMLDivElement | null>(null)
  return (
    <div className="h-72">
      <ContextMenu>
        <ContextMenuTrigger className={targetClassName}>
          Area
        </ContextMenuTrigger>
        {target && (
          <ContextMenuContent
            data-testid="passed"
            aria-label="Passed through"
            className="w-48"
            container={target}
            collisionPadding={40}
          >
            <ContextMenuItem>Details</ContextMenuItem>
          </ContextMenuContent>
        )}
      </ContextMenu>
      <div ref={setTarget} data-testid="target" />
    </div>
  )
}

// The props we pass on to Base UI's Portal and Positioner.
export const PassThrough: Story = {
  render: () => <PassThroughExample />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    // Near the window's left edge, inside the padding.
    await rightClick(canvas.getByText("Area"), 2, 24)
    const popup = await findPopup("passed")
    await expect(canvas.getByTestId("target")).toContainElement(popup)
    await waitFor(() =>
      expect(popup.parentElement!.getBoundingClientRect().left).toBeCloseTo(
        40,
        0
      )
    )
    await userEvent.keyboard("{Escape}")
    await expectNoMenu()
  }),
}

// Upstream's ContextMenuContent and ContextMenuSubContent, copied from its
// context-menu.tsx (scripts/replicas.test.ts keeps the copy equal), to compare
// with.
// upstream-replica: context-menu ContextMenuContent ContextMenuSubContent
function UpstreamContextMenuContent({
  className,
  align = "start",
  alignOffset = 4,
  side = "right",
  sideOffset = 0,
  ...props
}: ContextMenuPrimitive.Popup.Props &
  Pick<
    ContextMenuPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.Positioner
        className="isolate z-50 outline-none"
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
      >
        <ContextMenuPrimitive.Popup
          data-slot="context-menu-content"
          className={cn(
            "cn-context-menu-content cn-context-menu-content-logical cn-menu-target cn-menu-translucent z-50 max-h-(--available-height) origin-(--transform-origin) overflow-x-hidden overflow-y-auto outline-none",
            className
          )}
          {...props}
        />
      </ContextMenuPrimitive.Positioner>
    </ContextMenuPrimitive.Portal>
  )
}

function UpstreamContextMenuSubContent({
  ...props
}: React.ComponentProps<typeof UpstreamContextMenuContent>) {
  return (
    <UpstreamContextMenuContent
      data-slot="context-menu-sub-content"
      className="cn-context-menu-subcontent cn-menu-target cn-menu-translucent"
      side="right"
      {...props}
    />
  )
}
// end upstream-replica

type Spacing = "default" | "sm"

/** One open menu with every kind of row and an open submenu. */
function OpenMenu({
  id,
  spacing,
  upstream = false,
  className,
  itemClassName,
  still = false,
  sideOffset,
}: {
  id: string
  spacing?: Spacing
  upstream?: boolean
  className?: string
  itemClassName?: string
  /** No zoom on the menu, so that the submenu measures a row at rest. */
  still?: boolean
  sideOffset?: number
}) {
  const Content = upstream ? UpstreamContextMenuContent : ContextMenuContent
  const SubContent = upstream
    ? UpstreamContextMenuSubContent
    : ContextMenuSubContent
  const ours = spacing && { spacing }
  return (
    <ContextMenu open>
      <ContextMenuTrigger className="text-sm">Area</ContextMenuTrigger>
      <Content
        data-testid={id}
        aria-label={id}
        {...ours}
        {...(sideOffset !== undefined && { sideOffset })}
        className={cn(
          "w-56",
          still && "animate-none! transition-none!",
          className
        )}
        finalFocus={false}
      >
        <ContextMenuGroup>
          <ContextMenuLabel>Rows</ContextMenuLabel>
          <ContextMenuItem className={itemClassName}>
            Profile
            <ContextMenuShortcut>P</ContextMenuShortcut>
          </ContextMenuItem>
        </ContextMenuGroup>
        <ContextMenuSeparator />
        <ContextMenuCheckboxItem checked>Toolbar</ContextMenuCheckboxItem>
        <ContextMenuRadioGroup value="name" aria-label="Sort order">
          <ContextMenuRadioItem value="name">By name</ContextMenuRadioItem>
        </ContextMenuRadioGroup>
        <ContextMenuSub open>
          <ContextMenuSubTrigger>More</ContextMenuSubTrigger>
          <SubContent data-testid={`${id}-sub`} {...ours}>
            <ContextMenuItem>Export</ContextMenuItem>
          </SubContent>
        </ContextMenuSub>
      </Content>
    </ContextMenu>
  )
}

function OursAndUpstream() {
  const [upstream, setUpstream] = useState(false)
  return (
    <div className="h-96">
      <div hidden>
        <button
          type="button"
          data-testid="show-upstream"
          onClick={() => setUpstream(true)}
        >
          upstream
        </button>
      </div>
      {upstream ? (
        <OpenMenu key="upstream" id="upstream" upstream still />
      ) : (
        <OpenMenu key="ours" id="ours" still />
      )}
    </div>
  )
}

// Runs in every style: with upstream's props only, the same attributes, and
// the same computed style and box for the open menu, its open submenu and
// every part in them.
// The menu does not zoom in (`still`): a submenu measured against a moving row
// gets different numbers from run to run.
export const ContextMenuMatchesUpstream: Story = {
  render: () => <OursAndUpstream />,
  play: async ({ canvas }) => {
    const read = async (id: string) => {
      const elements: HTMLElement[] = []
      for (const testId of [id, `${id}-sub`]) {
        elements.push(await findPopup(testId))
      }
      // The menu takes the focus some time after it opens: wait for it and
      // take it away, so that neither copy is read with a focus ring.
      await waitFor(() =>
        expect(document.activeElement?.closest("[role=menu]")).toBeTruthy()
      )
      ;(document.activeElement as HTMLElement).blur()
      return elements.map((element) => ({
        names: new Set(element.getAttributeNames()),
        style: snapshot(element),
      }))
    }
    const ours = await read("ours")
    canvas.getByTestId("show-upstream").click()
    const upstream = await read("upstream")
    for (const [index, { names, style }] of ours.entries()) {
      await expect(names).toEqual(upstream[index]!.names)
      await expectSameSnapshot(style, upstream[index]!.style)
    }
  },
}

const KINDS = ["item", "checkbox-item", "radio-item", "sub-trigger"]

/** Computed `padding-top` and `min-height` of the first row of a kind. */
async function rowStyle(testId: string, kind: string) {
  const popup = await findPopup(testId)
  const row = popup.querySelector(`[data-slot=context-menu-${kind}]`)!
  const style = getComputedStyle(row)
  return [style.paddingTop, style.minHeight]
}

const rows = (testId: string) =>
  Promise.all(KINDS.map((kind) => rowStyle(testId, kind)))

/** One step under a row's padding (plan M2c, decision C1). */
const PADDING_BELOW: Record<string, string> = {
  "8px": "6px",
  "6px": "4px",
  "4px": "2px",
}

export const ContextMenuSpacingInEveryStyle: Story = {
  render: () => (
    <div className="h-96">
      <OpenMenu id="replica" upstream />
      <OpenMenu id="default" />
      <OpenMenu id="sm" spacing="sm" />
      <OpenMenu
        id="caller"
        spacing="sm"
        className="**:data-[slot=context-menu-item]:py-3"
      />
      <OpenMenu id="row" spacing="sm" itemClassName="py-3" />
    </div>
  ),
  play: async () => {
    const upstream = await rows("replica")
    const sm = upstream.map(([padding, height]) => [
      PADDING_BELOW[padding!],
      height === "28px" ? "24px" : height,
    ])
    await expect(await rows("default")).toEqual(upstream)
    await expect(await rows("sm")).toEqual(sm)
    // The caller's class on the content beats our rule for that kind only.
    await expect(await rows("caller")).toEqual([
      ["12px", sm[0]![1]],
      ...sm.slice(1),
    ])
    // The rule is more specific than a class on a row, so a row's loses.
    await expect(await rows("row")).toEqual(sm)
    // A submenu is its own popup, with its own `spacing`.
    await expect(await rowStyle("default-sub", "item")).toEqual(upstream[0])
    await expect(await rowStyle("sm-sub", "item")).toEqual(sm[0])
    // The content's own padding does not change.
    await expect(getComputedStyle(screen.getByTestId("sm")).padding).toBe(
      getComputedStyle(screen.getByTestId("replica")).padding
    )
    await expect(screen.getByTestId("default")).not.toHaveAttribute(
      "data-spacing"
    )
    await expect(screen.getByTestId("sm")).toHaveAttribute("data-spacing", "sm")
  },
}

// Held open together. No right click has placed them, so both would sit in the
// same corner; `sideOffset` moves the second one aside.
export const MatrixOpen: Story = {
  render: () => (
    <div className="h-96">
      {(["default", "sm"] as const).map((spacing) => (
        <OpenMenu
          key={spacing}
          id={spacing}
          spacing={spacing}
          sideOffset={spacing === "sm" ? 480 : 0}
        />
      ))}
    </div>
  ),
  // Not a reference play: axe checks the open menus in every style, after
  // this has seen them.
  play: async () => {
    const popups: HTMLElement[] = []
    for (const id of ["default", "default-sub", "sm", "sm-sub"]) {
      popups.push(await findPopup(id))
    }
    await waitFor(() => expectApart(popups.slice(0, 2), popups.slice(2)))
  },
}

export const MatrixOpenDark: Story = inDark(MatrixOpen)
