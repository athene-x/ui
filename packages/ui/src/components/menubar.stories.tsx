import { Menu as MenuPrimitive } from "@base-ui/react/menu"
import { Menubar as MenubarPrimitive } from "@base-ui/react/menubar"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import { useState } from "react"
import { expect, screen, userEvent, waitFor, within } from "storybook/test"

import { DirectionProvider } from "@athene-x/ui/components/direction"
import { DropdownMenuTrigger } from "@athene-x/ui/components/dropdown-menu"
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

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
  wait,
} from "../internal/story"

const meta = {
  title: "Components/Menubar",
  component: Menubar,
} satisfies Meta<typeof Menubar>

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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bar = canvas.getByRole("menubar", { name: "Editor" })
    const file = within(bar).getByRole("menuitem", { name: "File" })
    const edit = within(bar).getByRole("menuitem", { name: "Edit" })
    await userEvent.tab()
    await expect(file).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(edit).toHaveFocus()
    await userEvent.keyboard("{ArrowDown}")
    const undo = await screen.findByRole("menuitem", { name: "Undo" })
    await waitFor(() => expect(undo).toHaveFocus())
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByRole("status")).toHaveTextContent("Undone")
    await expectNoMenu()
    await waitFor(() => expect(edit).toHaveFocus())
    await userEvent.keyboard("{ArrowLeft}{ArrowDown}")
    const upload = await screen.findByRole("menuitem", { name: "Upload" })
    await expect(upload).toHaveAttribute("aria-disabled", "true")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(file).toHaveFocus())
    await expectNoMenu()
  }),
}

// Upstream sets no vertical classes on the bar: the caller's do that.
export const VerticalChoices: Story = {
  render: () => (
    <Menubar
      aria-label="ตัวเลือก"
      orientation="vertical"
      className="h-auto w-32 flex-col items-stretch"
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
        <MenubarTrigger>แชร์</MenubarTrigger>
        <MenubarContent side="inline-end">
          <MenubarItem>Email</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bar = canvas.getByRole("menubar", { name: "ตัวเลือก" })
    await expect(bar).toHaveAttribute("aria-orientation", "vertical")
    const trigger = within(bar).getByRole("menuitem", { name: "มุมมอง" })
    const share = within(bar).getByRole("menuitem", { name: "แชร์" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{ArrowDown}")
    await waitFor(() => expect(share).toHaveFocus())
    await userEvent.click(trigger)
    const menu = await screen.findByRole("menu")
    const checkbox = within(menu).getByRole("menuitemcheckbox")
    await userEvent.click(checkbox)
    await expect(checkbox).toHaveAttribute("aria-checked", "true")
    const grid = within(menu).getByRole("menuitemradio", { name: "Grid" })
    await userEvent.click(grid)
    await expect(grid).toHaveAttribute("aria-checked", "true")
    await userEvent.keyboard("{Escape}")
    await expectNoMenu()
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bar = canvas.getByRole("menubar", { name: "Document" })
    const file = within(bar).getByRole("menuitem", { name: "File" })
    const history = within(bar).getByRole("menuitem", { name: "History" })
    const help = within(bar).getByRole("menuitem", { name: "Help" })
    await expect(bar).toHaveAttribute("data-slot", "menubar")
    await expect(bar).not.toHaveAttribute("data-size")
    await expect(bar).not.toHaveAttribute("data-spacing")
    await expect(file).toHaveAttribute("data-slot", "menubar-trigger")

    await expect(history).toHaveAttribute("aria-disabled", "true")
    await userEvent.click(history, { pointerEventsCheck: 0 })
    // The same click on File, below, opens its menu at once.
    await wait(100)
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
    await expectNoMenu()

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
    await expectNoMenu()
  }),
}

export const RightToLeft: Story = {
  render: () => (
    <DirectionProvider direction="rtl">
      <div dir="rtl" className="flex">
        <Menubar aria-label="محرر">
          <MenubarMenu>
            <MenubarTrigger>ملف</MenubarTrigger>
            <MenubarContent dir="rtl">
              <MenubarItem>حفظ</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger>تحرير</MenubarTrigger>
            <MenubarContent dir="rtl">
              <MenubarItem>تراجع</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
      </div>
    </DirectionProvider>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
    await expectNoMenu()
  }),
}

const menuHandle = MenuPrimitive.createHandle<{ name: string }>()

// The type of the payload reaches the menu's render function: `payload.name`
// does not typecheck unless `MenubarMenu` and `MenubarTrigger` pass it on.
export const Payload: Story = {
  render: () => (
    <Menubar aria-label="Team" className="w-40">
      <MenubarTrigger handle={menuHandle} payload={{ name: "Mia" }}>
        Who
      </MenubarTrigger>
      <MenubarMenu handle={menuHandle}>
        {({ payload }) => (
          <MenubarContent>
            <MenubarItem>Member: {payload?.name}</MenubarItem>
          </MenubarContent>
        )}
      </MenubarMenu>
    </Menubar>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("menuitem", { name: "Who" }))
    const menu = await screen.findByRole("menu")
    await within(menu).findByRole("menuitem", { name: "Member: Mia" })
    await waitFor(() =>
      expect(menu).toContainElement(document.activeElement as HTMLElement)
    )
    await userEvent.keyboard("{Escape}")
    await expectNoMenu()
  }),
}

// Upstream's Menubar, MenubarTrigger, MenubarContent and MenubarSubContent,
// copied from its menubar.tsx, and the dropdown-menu contents they render
// (scripts/replicas.test.ts keeps the copies equal), to compare with.
// upstream-replica: menubar Menubar MenubarTrigger MenubarContent MenubarSubContent
function UpstreamMenubar({ className, ...props }: MenubarPrimitive.Props) {
  return (
    <MenubarPrimitive
      data-slot="menubar"
      className={cn("cn-menubar flex items-center", className)}
      {...props}
    />
  )
}

function UpstreamMenubarTrigger({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuTrigger>) {
  return (
    <DropdownMenuTrigger
      data-slot="menubar-trigger"
      className={cn(
        "cn-menubar-trigger flex items-center outline-hidden select-none",
        className
      )}
      {...props}
    />
  )
}

function UpstreamMenubarContent({
  className,
  align = "start",
  alignOffset = -4,
  sideOffset = 8,
  ...props
}: React.ComponentProps<typeof UpstreamDropdownMenuContent>) {
  return (
    <UpstreamDropdownMenuContent
      data-slot="menubar-content"
      align={align}
      alignOffset={alignOffset}
      sideOffset={sideOffset}
      className={cn(
        "cn-menubar-content cn-menubar-content-logical cn-menu-target cn-menu-translucent",
        className
      )}
      {...props}
    />
  )
}

function UpstreamMenubarSubContent({
  className,
  ...props
}: React.ComponentProps<typeof UpstreamDropdownMenuSubContent>) {
  return (
    <UpstreamDropdownMenuSubContent
      data-slot="menubar-sub-content"
      className={cn(
        "cn-menubar-sub-content cn-menu-target cn-menu-translucent",
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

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

/** One bar with an open menu that has every kind of row and a submenu. */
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
  const Bar = upstream ? UpstreamMenubar : Menubar
  const Trigger = upstream ? UpstreamMenubarTrigger : MenubarTrigger
  const Content = upstream ? UpstreamMenubarContent : MenubarContent
  const SubContent = upstream ? UpstreamMenubarSubContent : MenubarSubContent
  const ours = spacing && { spacing }
  return (
    <Bar aria-label={id} data-testid={`${id}-bar`} className="w-40">
      <MenubarMenu open>
        {/* The same text for every copy, so the copies measure the same. */}
        <Trigger>Open</Trigger>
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
          <MenubarGroup>
            <MenubarLabel>Rows</MenubarLabel>
            <MenubarItem className={itemClassName}>
              Profile
              <MenubarShortcut>P</MenubarShortcut>
            </MenubarItem>
          </MenubarGroup>
          <MenubarSeparator />
          <MenubarCheckboxItem checked>Toolbar</MenubarCheckboxItem>
          <MenubarRadioGroup value="name" aria-label="Sort order">
            <MenubarRadioItem value="name">By name</MenubarRadioItem>
          </MenubarRadioGroup>
          <MenubarSub open>
            <MenubarSubTrigger>More</MenubarSubTrigger>
            <SubContent data-testid={`${id}-sub`} {...ours}>
              <MenubarItem>Export</MenubarItem>
            </SubContent>
          </MenubarSub>
        </Content>
      </MenubarMenu>
    </Bar>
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
// the same computed style and box for the bar, its open menu, the open submenu
// and every part in them.
// The menu does not zoom in (`still`): a submenu measured against a moving row
// gets different numbers from run to run.
export const MenubarMatchesUpstream: Story = {
  render: () => <OursAndUpstream />,
  play: async ({ canvas }) => {
    const read = async (id: string) => {
      const elements: HTMLElement[] = []
      for (const testId of [`${id}-bar`, id, `${id}-sub`]) {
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
  const row = popup.querySelector(`[data-slot=menubar-${kind}]`)!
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

// MenubarContent takes `spacing` from DropdownMenuContent; this shows that the
// rule reaches the rows under their menubar-* slots.
export const MenubarSpacingInEveryStyle: Story = {
  render: () => (
    <div className="grid h-[48rem] grid-cols-2 items-start gap-4">
      <OpenMenu id="replica" upstream />
      <OpenMenu id="default" />
      <OpenMenu id="sm" spacing="sm" />
      <OpenMenu
        id="caller"
        spacing="sm"
        className="**:data-[slot=menubar-item]:py-3"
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
    await expect(screen.getByTestId("default")).not.toHaveAttribute(
      "data-spacing"
    )
    await expect(screen.getByTestId("sm")).toHaveAttribute("data-spacing", "sm")
  },
}

const SIZES = ["replica", "default", "lg", "caller", "trigger"] as const

export const MenubarSizeInEveryStyle: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      {SIZES.map((id) => {
        const Bar = id === "replica" ? UpstreamMenubar : Menubar
        return (
          <Bar
            key={id}
            aria-label={id}
            {...(id !== "replica" && id !== "default" && { size: "lg" })}
            className={id === "caller" ? "h-14" : undefined}
          >
            <MenubarMenu>
              <MenubarTrigger className={id === "trigger" ? "py-4" : undefined}>
                File
              </MenubarTrigger>
              <MenubarContent>
                <MenubarItem>Save</MenubarItem>
              </MenubarContent>
            </MenubarMenu>
          </Bar>
        )
      })}
    </div>
  ),
  play: async ({ canvas }) => {
    const heights = (id: string) => {
      const bar = canvas.getByRole("menubar", { name: id })
      return [bar, within(bar).getByRole("menuitem")].map(
        (element) => element.getBoundingClientRect().height
      )
    }
    const [bar, trigger] = heights("replica")
    await expect(heights("default")).toEqual([bar, trigger])
    // One spacing step (4px) higher, the trigger with it (decision C2).
    const [lgBar, lgTrigger] = heights("lg")
    await expect(lgBar).toBeCloseTo(bar! + 4, 1)
    await expect(lgTrigger).toBeCloseTo(trigger! + 4, 1)
    await expect(heights("caller")[0]).toBe(56)
    // The rule is more specific than a class on a trigger, so the trigger's
    // loses.
    await expect(heights("trigger")).toEqual([lgBar, lgTrigger])
    const lg = canvas.getByRole("menubar", { name: "lg" })
    await expect(lg).not.toHaveAttribute("data-size")
    await expect(lg).not.toHaveAttribute("data-spacing")
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      {(["default", "lg"] as const).map((size) => (
        <Menubar key={size} size={size} aria-label={size}>
          <MenubarMenu>
            <MenubarTrigger>File {size}</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>Save</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger disabled>History</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>Restore</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
      ))}
    </div>
  ),
}

export const MatrixDark: Story = inDark(Matrix)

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
