import { Menu as MenuPrimitive } from "@base-ui/react/menu"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconTrash } from "@tabler/icons-react"
import { cn } from "cn"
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

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
  wait,
} from "../internal/story"

const meta = {
  title: "Components/Dropdown Menu",
  component: DropdownMenu,
} satisfies Meta<typeof DropdownMenu>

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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Customer actions" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{ArrowDown}")
    const menu = await screen.findByRole("menu", { name: "Customer actions" })
    await expect(menu).toHaveAttribute("data-slot", "dropdown-menu-content")
    await expect(menu).not.toHaveAttribute("data-spacing")
    const open = within(menu).getByRole("menuitem", { name: "Open profile" })
    await waitFor(() => expect(open).toHaveFocus())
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
    await expectNoMenu()
  }),
}

export const ChoiceItems: Story = {
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        Display options
      </DropdownMenuTrigger>
      <DropdownMenuContent spacing="sm" className="w-48">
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Display options" })
    )
    const menu = await screen.findByRole("menu")
    await expect(menu).toHaveAttribute("data-spacing", "sm")
    const checkbox = within(menu).getByRole("menuitemcheckbox")
    await expect(checkbox.querySelector("svg")).toBeNull()
    await userEvent.click(checkbox)
    await expect(checkbox).toHaveAttribute("aria-checked", "true")
    await expect(checkbox.querySelector("svg")).toBeInTheDocument()
    const company = within(menu).getByRole("menuitemradio", {
      name: "Sort by company",
    })
    await userEvent.click(company)
    await expect(company).toHaveAttribute("aria-checked", "true")
    await expect(
      within(menu).getByRole("menuitemradio", { name: "Sort by name" })
    ).toHaveAttribute("aria-checked", "false")
    await userEvent.keyboard("{Escape}")
    await expectNoMenu()
  }),
}

export const SubmenuRtl: Story = {
  render: () => (
    <DirectionProvider direction="rtl">
      <div dir="rtl" className="flex justify-start">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>
            مشاركة
          </DropdownMenuTrigger>
          <DropdownMenuContent dir="rtl" className="w-40">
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
    await userEvent.keyboard("{Escape}")
    await expectNoMenu()
  }),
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
      <DropdownMenuContent className="w-48">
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "View" })
    await expect(trigger).toHaveAttribute("aria-haspopup", "menu")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await userEvent.click(trigger)
    const menu = await screen.findByRole("menu", { name: "View" })
    await expect(handlers.onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    // Upstream's disabled row takes no pointer; click it all the same.
    await userEvent.click(
      within(menu).getByRole("menuitem", { name: "Archive" }),
      { pointerEventsCheck: 0 }
    )
    await expect(handlers.onArchive).not.toHaveBeenCalled()
    // A closing menu stays in the document while it animates out, so the
    // checks that it stayed open read its state instead.
    await expect(menu).toHaveAttribute("data-open")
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
    await wait(100)
    await expect(menu).toHaveAttribute("data-open")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(menu).not.toBeInTheDocument())
    await expect(handlers.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
  }),
}

function PassThroughExample() {
  const [target, setTarget] = useState<HTMLDivElement | null>(null)
  return (
    <div className="h-60">
      <DropdownMenu open>
        <DropdownMenuTrigger render={<Button variant="outline" />}>
          Go
        </DropdownMenuTrigger>
        {target && (
          <DropdownMenuContent
            data-testid="passed"
            align="center"
            className="w-72"
            container={target}
            collisionPadding={40}
          >
            <DropdownMenuItem>Details</DropdownMenuItem>
          </DropdownMenuContent>
        )}
      </DropdownMenu>
      <div ref={setTarget} data-testid="target" />
    </div>
  )
}

// The props we pass on to Base UI's Portal and Positioner.
export const PassThrough: Story = {
  render: () => <PassThroughExample />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const popup = await findPopup("passed")
    await expect(canvas.getByTestId("target")).toContainElement(popup)
    // Centred on the trigger, the popup would cross the edge; it stops at the
    // padding instead.
    await waitFor(() =>
      expect(popup.parentElement!.getBoundingClientRect().left).toBeCloseTo(
        40,
        0
      )
    )
  }),
}

const menuHandle = MenuPrimitive.createHandle<{ name: string }>()

// The type of the payload reaches the root's render function: `payload.name`
// does not typecheck unless `DropdownMenu` and `DropdownMenuTrigger` pass it
// on.
export const Payload: Story = {
  render: () => (
    <div className="flex h-60 items-start justify-center">
      <DropdownMenuTrigger
        handle={menuHandle}
        payload={{ name: "Mia" }}
        render={<Button variant="outline" />}
      >
        Who
      </DropdownMenuTrigger>
      <DropdownMenu handle={menuHandle}>
        {({ payload }) => (
          <DropdownMenuContent className="w-40">
            <DropdownMenuItem>Member: {payload?.name}</DropdownMenuItem>
          </DropdownMenuContent>
        )}
      </DropdownMenu>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Who" }))
    const menu = await screen.findByRole("menu")
    await within(menu).findByRole("menuitem", { name: "Member: Mia" })
    await waitFor(() =>
      expect(menu).toContainElement(document.activeElement as HTMLElement)
    )
    await userEvent.keyboard("{Escape}")
    await expectNoMenu()
  }),
}

// Upstream's DropdownMenuContent and DropdownMenuSubContent, copied from its
// dropdown-menu.tsx (scripts/replicas.test.ts keeps the copy equal), to
// compare with.
// upstream-replica: dropdown-menu DropdownMenuContent DropdownMenuSubContent
function UpstreamDropdownMenuContent({
  align = "start",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  className,
  ...props
}: MenuPrimitive.Popup.Props &
  Pick<
    MenuPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        className="isolate z-50 outline-none"
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          className={cn(
            "cn-dropdown-menu-content cn-dropdown-menu-content-logical cn-menu-target cn-menu-translucent z-50 max-h-(--available-height) w-(--anchor-width) origin-(--transform-origin) overflow-x-hidden overflow-y-auto outline-none data-closed:overflow-hidden",
            className
          )}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  )
}

function UpstreamDropdownMenuSubContent({
  align = "start",
  alignOffset = -3,
  side = "right",
  sideOffset = 0,
  className,
  ...props
}: React.ComponentProps<typeof UpstreamDropdownMenuContent>) {
  return (
    <UpstreamDropdownMenuContent
      data-slot="dropdown-menu-sub-content"
      className={cn(
        "cn-dropdown-menu-sub-content cn-menu-target cn-menu-translucent w-auto",
        className
      )}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  )
}
// end upstream-replica

type Spacing = "default" | "sm"

/** The four kinds of row `spacing` reaches, and a label. */
function Rows({ itemClassName }: { itemClassName?: string }) {
  return (
    <>
      <DropdownMenuGroup>
        <DropdownMenuLabel>Rows</DropdownMenuLabel>
        <DropdownMenuItem className={itemClassName}>
          Profile
          <DropdownMenuShortcut>P</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuCheckboxItem checked>Toolbar</DropdownMenuCheckboxItem>
      <DropdownMenuRadioGroup value="name" aria-label="Sort order">
        <DropdownMenuRadioItem value="name">By name</DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </>
  )
}

/** One open menu with every kind of row and an open submenu. */
function OpenMenu({
  id,
  spacing,
  upstream = false,
  className,
  itemClassName,
  still = false,
}: {
  id: string
  spacing?: Spacing
  upstream?: boolean
  className?: string
  itemClassName?: string
  /** No zoom on the menu, so that the submenu measures a row at rest. */
  still?: boolean
}) {
  const Content = upstream ? UpstreamDropdownMenuContent : DropdownMenuContent
  const SubContent = upstream
    ? UpstreamDropdownMenuSubContent
    : DropdownMenuSubContent
  const ours = spacing && { spacing }
  return (
    <DropdownMenu open>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        {/* The same text for every copy: the menu is as wide as it. */}
        Open
      </DropdownMenuTrigger>
      <Content
        data-testid={id}
        {...ours}
        className={cn(
          "w-56",
          still && "animate-none! transition-none!",
          className
        )}
        finalFocus={false}
      >
        <Rows itemClassName={itemClassName} />
        <DropdownMenuSub open>
          <DropdownMenuSubTrigger>More</DropdownMenuSubTrigger>
          <SubContent data-testid={`${id}-sub`} {...ours}>
            <DropdownMenuItem>Export</DropdownMenuItem>
          </SubContent>
        </DropdownMenuSub>
      </Content>
    </DropdownMenu>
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
      <OpenMenu
        key={String(upstream)}
        id={upstream ? "upstream" : "ours"}
        upstream={upstream}
        still
      />
    </div>
  )
}

// Runs in every style: with upstream's props only, the same attributes, and
// the same computed style and box for the open menu, its open submenu and
// every part in them.
// The menu does not zoom in (`still`): a submenu measured against a moving row
// gets different numbers from run to run.
export const DropdownMenuMatchesUpstream: Story = {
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

/** Computed `padding-top` and `min-height` of the first row of each kind. */
async function rows(testId: string) {
  const popup = await findPopup(testId)
  return KINDS.map((kind) => {
    const row = popup.querySelector(`[data-slot=dropdown-menu-${kind}]`)!
    const style = getComputedStyle(row)
    return [style.paddingTop, style.minHeight]
  })
}

/** One step under a row's padding (plan M2c, decision C1). */
const PADDING_BELOW: Record<string, string> = {
  "8px": "6px",
  "6px": "4px",
  "4px": "2px",
}

export const DropdownMenuSpacingInEveryStyle: Story = {
  render: () => (
    <div className="grid h-[48rem] grid-cols-2 items-start gap-4">
      <OpenMenu id="replica" upstream />
      <OpenMenu id="default" />
      <OpenMenu id="sm" spacing="sm" />
      <OpenMenu
        id="caller"
        spacing="sm"
        className="**:data-[slot=dropdown-menu-item]:py-3"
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
    const subRow = async (id: string) => {
      const popup = await findPopup(`${id}-sub`)
      const row = popup.querySelector("[data-slot=dropdown-menu-item]")!
      const style = getComputedStyle(row)
      return [style.paddingTop, style.minHeight]
    }
    await expect(await subRow("default")).toEqual(upstream[0])
    await expect(await subRow("sm")).toEqual(sm[0])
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

export const MatrixOpen: Story = {
  render: () => (
    <div className="grid h-96 grid-cols-2 items-start gap-4">
      {(["default", "sm"] as const).map((spacing) => (
        <OpenMenu key={spacing} id={spacing} spacing={spacing} />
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
