import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  IconDots,
  IconPlus,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import {
  expect,
  fireEvent,
  fn,
  screen,
  spyOn,
  userEvent,
  waitFor,
  within,
} from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@athene-x/ui/components/dialog"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@athene-x/ui/components/sheet"
import {
  SIDEBAR_COOKIE_NAME,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar as useOurSidebar,
} from "@athene-x/ui/components/sidebar"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@athene-x/ui/components/tooltip"
import { useIsMobile } from "@athene-x/ui/hooks/use-mobile"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectClosed,
  expectSameSnapshot,
  inDark,
  parkPointer,
  referencePlay,
  releasePointer,
  snapshot,
  wait,
} from "../internal/story"

const meta = {
  title: "Components/Sidebar",
  component: SidebarProvider,
  // shadcn's provider writes its cookie on every toggle: leave none behind.
  beforeEach: () => () => {
    document.cookie = `${SIDEBAR_COOKIE_NAME}=; path=/; max-age=0`
  },
} satisfies Meta<typeof SidebarProvider>
export default meta
type Story = StoryObj<typeof meta>

/**
 * The sidebar's panel is `position: fixed`. A transform makes this box its
 * containing block, so the panel stays inside the story and two copies can
 * sit side by side.
 */
function Frame(props: React.ComponentProps<"div">) {
  return (
    <div
      data-testid="frame"
      className="relative h-80 transform-gpu"
      {...props}
    />
  )
}

/** `useIsMobile` reads `window.innerWidth`; this makes it a phone's. */
function phoneViewport() {
  const own = Object.getOwnPropertyDescriptor(window, "innerWidth")
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    get: () => 400,
  })
  return () => {
    if (own) Object.defineProperty(window, "innerWidth", own)
    else Reflect.deleteProperty(window, "innerWidth")
  }
}

const viewport = { set: (_mobile: boolean) => {} }

/** A viewport that a story can switch between phone and desktop. */
function switchableViewport() {
  const own = Object.getOwnPropertyDescriptor(window, "innerWidth")
  let mobile = false
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    get: () => (mobile ? 400 : 1200),
  })
  const matchMedia = window.matchMedia.bind(window)
  const list = new EventTarget() as MediaQueryList
  const mocked = spyOn(window, "matchMedia").mockImplementation((query) =>
    query === "(max-width: 767px)" ? list : matchMedia(query)
  )
  viewport.set = (next) => {
    mobile = next
    list.dispatchEvent(new Event("change"))
  }
  return () => {
    mocked.mockRestore()
    if (own) Object.defineProperty(window, "innerWidth", own)
    else Reflect.deleteProperty(window, "innerWidth")
  }
}

const visibleTooltip = () =>
  [
    ...document.querySelectorAll<HTMLElement>("[data-slot=tooltip-content]"),
  ].find((tooltip) => tooltip.checkVisibility())

const labels = {
  expandLabel: "Open navigation",
  collapseLabel: "Close navigation",
}

function Workspace({
  shortcut,
  sidebarLabel = "Workspace",
  trigger,
  ...sidebar
}: {
  shortcut?: string | false
  trigger?: React.ComponentProps<typeof SidebarTrigger>
} & Partial<React.ComponentProps<typeof Sidebar>>) {
  return (
    <Frame>
      <SidebarProvider
        cookieName={false}
        keyboardShortcut={shortcut}
        className="min-h-0"
      >
        <Sidebar sidebarLabel={sidebarLabel} collapsible="icon" {...sidebar}>
          <SidebarHeader>
            <SidebarInput aria-label="Find workspace page" />
          </SidebarHeader>
          <SidebarSeparator decorative />
          <SidebarContent>
            <nav aria-label={`${sidebarLabel} pages`}>
              <SidebarGroup>
                <SidebarGroupLabel>Workspace pages</SidebarGroupLabel>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      render={<a href="#customers" />}
                      tooltip="Customers"
                      isActive
                    >
                      <IconUsers aria-hidden="true" />
                      <span>Customers</span>
                    </SidebarMenuButton>
                    <SidebarMenuBadge>3</SidebarMenuBadge>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      render={<a href="#notifications" />}
                      tooltip="Notification settings"
                    >
                      <IconSettings aria-hidden="true" />
                      <span>CustomerNotificationPreferencesWithoutSpaces</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroup>
            </nav>
          </SidebarContent>
          <SidebarFooter>Acme Admin</SidebarFooter>
        </Sidebar>
        <SidebarInset className="p-4">
          <SidebarTrigger {...labels} {...trigger} />
        </SidebarInset>
      </SidebarProvider>
    </Frame>
  )
}

export const KeyboardCollapse: Story = {
  render: () => <Workspace />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const sidebar = canvas.getByRole("complementary", { name: "Workspace" })
    const root = sidebar.closest("[data-slot=sidebar]")!
    const long = within(sidebar).getByRole("link", { name: /WithoutSpaces/ })
    const trigger = canvas.getByRole("button", { name: "Close navigation" })
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(trigger).toHaveAttribute("aria-controls", sidebar.id)
    // Without keyboardShortcut nothing announces shadcn's Ctrl+B.
    await expect(trigger).not.toHaveAttribute("aria-keyshortcuts")
    await expect(long.scrollWidth).toBeLessThanOrEqual(long.clientWidth)
    await userEvent.click(trigger)
    await expect(trigger).toHaveAccessibleName("Open navigation")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(root).toHaveAttribute("data-collapsible", "icon")
    await expect(
      within(sidebar).getByRole("link", { name: "Customers" })
    ).toBeVisible()
    // shadcn's shortcut, unchanged: Control or Command with "b".
    await userEvent.keyboard("{Control>}b{/Control}")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(trigger).toHaveAccessibleName("Close navigation")
  }),
}

export const UppercaseShortcut: Story = {
  render: () => <Workspace shortcut="B" />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Close navigation" })
    await expect(trigger).toHaveAttribute(
      "aria-keyshortcuts",
      "Meta+B Control+B"
    )
    await userEvent.keyboard("{Control>}b{/Control}")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await userEvent.keyboard("{Control>}B{/Control}")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
  }),
}

export const ControlledOffcanvas: Story = {
  render: function Example() {
    const [open, setOpen] = React.useState(false)
    return (
      <Frame>
        <SidebarProvider
          open={open}
          onOpenChange={setOpen}
          cookieName={false}
          keyboardShortcut={false}
          dir="rtl"
          className="min-h-0"
        >
          <Sidebar
            collapsible="offcanvas"
            side="right"
            variant="inset"
            sidebarLabel="التنقل"
          >
            <SidebarContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton render={<a href="#settings" />}>
                    الإعدادات
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarContent>
          </Sidebar>
          <SidebarInset className="p-4">
            <SidebarTrigger
              expandLabel="فتح التنقل"
              collapseLabel="إغلاق التنقل"
            />
          </SidebarInset>
        </SidebarProvider>
      </Frame>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const panel = canvas.getByRole("complementary", { name: "التنقل" })
    const frame = canvas.getByTestId("frame")
    const trigger = canvas.getByRole("button", { name: "فتح التنقل" })
    const inner = panel.querySelector("[data-slot=sidebar-inner]")!
    await expect(inner).toHaveAttribute("inert")
    await expect(trigger).not.toHaveAttribute("aria-keyshortcuts")
    // keyboardShortcut={false} turns shadcn's Ctrl+B off.
    await userEvent.keyboard("{Control>}b{/Control}")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await userEvent.click(trigger)
    await expect(inner).not.toHaveAttribute("inert")
    await expect(trigger).toHaveAccessibleName("إغلاق التنقل")
    await expect(getComputedStyle(panel).direction).toBe("rtl")
    await waitFor(() =>
      expect(Math.round(panel.getBoundingClientRect().right)).toBe(
        Math.round(frame.getBoundingClientRect().right)
      )
    )
    await expect(
      within(panel).getByRole("link", { name: "الإعدادات" })
    ).toBeVisible()
  }),
}

function UpdaterToggle() {
  const { setOpen } = useOurSidebar()
  return (
    <button type="button" onClick={() => setOpen((open) => !open)}>
      Flip
    </button>
  )
}

export const UpdaterSetOpen: Story = {
  render: () => (
    <Frame>
      <SidebarProvider cookieName={false} className="min-h-0">
        <Sidebar collapsible="offcanvas">
          <SidebarContent />
        </Sidebar>
        <SidebarInset className="p-4">
          <UpdaterToggle />
        </SidebarInset>
      </SidebarProvider>
    </Frame>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const root = canvasElement.querySelector("[data-slot=sidebar]")!
    const flip = canvas.getByRole("button", { name: "Flip" })
    await expect(root).toHaveAttribute("data-state", "expanded")
    await userEvent.click(flip)
    await expect(root).toHaveAttribute("data-state", "collapsed")
    await userEvent.click(flip)
    await expect(root).toHaveAttribute("data-state", "expanded")
  }),
}

export const Mobile: Story = {
  beforeEach: phoneViewport,
  render: () => <Workspace closeLabel="Close navigation" />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Open navigation" })
    await expect(canvas.queryByRole("complementary")).toBeNull()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await userEvent.click(trigger)
    const mobile = await screen.findByRole("dialog", { name: "Workspace" })
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(trigger).toHaveAttribute("aria-controls", mobile.id)
    // The sheet fades in from opacity 0.
    await waitFor(() =>
      expect(
        within(mobile).getByRole("link", { name: "Customers" })
      ).toBeVisible()
    )
    const overlay = document.querySelector<HTMLElement>(
      '[data-slot="sheet-overlay"]'
    )!
    await waitFor(() => expect(overlay).toBeVisible())
    // closeLabel shows the sheet's X, which shadcn's sidebar hides.
    const close = within(mobile).getByRole("button", {
      name: "Close navigation",
    })
    await expect(close).toBeVisible()
    await userEvent.click(close)
    await expectClosed()
    await expect(trigger).toHaveFocus()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  }),
}

export const DialogInWorkspace: Story = {
  render: () => (
    <SidebarProvider className="min-h-0">
      <SidebarInset>
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Rename customer</DialogTitle>
          </DialogContent>
        </Dialog>
      </SidebarInset>
    </SidebarProvider>
  ),
  play: referencePlay<Story["play"]>(async () => {
    await screen.findByRole("dialog", { name: "Rename customer" })
    const overlay = document.querySelector<HTMLElement>(
      '[data-slot="dialog-overlay"]'
    )
    await expect(overlay).toBeInTheDocument()
    await Promise.all(
      overlay!.getAnimations().map((animation) => animation.finished)
    )
    await expect(overlay).toBeVisible()
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  }),
}

function Shell({
  provider,
  sidebar,
  trigger,
  rail,
}: {
  provider?: Partial<React.ComponentProps<typeof SidebarProvider>>
  sidebar?: Partial<React.ComponentProps<typeof Sidebar>>
  trigger?: React.ComponentProps<typeof SidebarTrigger>
  rail?: React.ComponentProps<typeof SidebarRail>
}) {
  return (
    <Frame>
      <SidebarProvider cookieName={false} className="min-h-0" {...provider}>
        <Sidebar sidebarLabel="Workspace" collapsible="icon" {...sidebar}>
          <SidebarHeader>
            <SidebarInput aria-label="Find page" />
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Pages</SidebarGroupLabel>
              <SidebarGroupAction aria-label="Add page">
                <IconPlus aria-hidden="true" />
              </SidebarGroupAction>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      tooltip={{ children: "Team settings", side: "bottom" }}
                    >
                      <IconSettings aria-hidden="true" />
                      <span>Settings</span>
                    </SidebarMenuButton>
                    <SidebarMenuAction
                      aria-label="More for Settings"
                      showOnHover
                    >
                      <IconDots aria-hidden="true" />
                    </SidebarMenuAction>
                    <SidebarMenuSub>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton href="#billing" isActive>
                          Billing
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton href="#members" size="sm">
                          Members
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </SidebarMenuSub>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSkeleton showIcon />
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarRail {...rail} />
        </Sidebar>
        <SidebarInset className="p-4">
          <SidebarTrigger {...labels} {...trigger} />
        </SidebarInset>
      </SidebarProvider>
    </Frame>
  )
}

export const MenuParts: Story = {
  render: () => <Shell />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const sidebar = canvas.getByRole("complementary", { name: "Workspace" })
    const settings = within(sidebar).getByRole("button", { name: "Settings" })
    await expect(settings).toHaveAttribute("data-slot", "sidebar-menu-button")
    const billing = within(sidebar).getByRole("link", { name: "Billing" })
    await expect(billing).toHaveAttribute("data-active")
    await expect(billing).toHaveAttribute("data-size", "md")
    const members = within(sidebar).getByRole("link", { name: "Members" })
    await expect(members).not.toHaveAttribute("data-active")
    await expect(members).toHaveAttribute("data-size", "sm")
    const skeleton = sidebar.querySelector("[data-slot=sidebar-menu-skeleton]")!
    await expect(
      skeleton.querySelectorAll("[data-slot=skeleton]")
    ).toHaveLength(2)
    const add = within(sidebar).getByRole("button", { name: "Add page" })
    const more = within(sidebar).getByRole("button", {
      name: "More for Settings",
    })
    await expect(add).toBeVisible()

    // Expanded, the label is on screen, so the tooltip stays away.
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.tab()
    await expect(settings).toHaveFocus()
    await expect(visibleTooltip()).toBeUndefined()
    await userEvent.tab()
    await expect(more).toHaveFocus()

    await userEvent.click(
      canvas.getByRole("button", { name: "Close navigation" })
    )
    await waitFor(() => expect(within(sidebar).queryByRole("link")).toBeNull())
    await expect(add).not.toBeVisible()
    await expect(more).not.toBeVisible()
    await waitFor(() =>
      expect(within(sidebar).getByText("Pages")).not.toBeVisible()
    )
    const collapsed = within(sidebar).getByRole("button", { name: "Settings" })
    await userEvent.hover(collapsed)
    await waitFor(() =>
      expect(visibleTooltip()).toHaveTextContent("Team settings")
    )
    await expect(visibleTooltip()).toHaveAttribute("data-side", "bottom")
    await userEvent.unhover(collapsed)
    await waitFor(() => expect(visibleTooltip()).toBeUndefined())
  }),
}

export const Rail: Story = {
  render: () => <Shell rail={{ railLabel: "Resize navigation" }} />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const sidebar = canvas.getByRole("complementary", { name: "Workspace" })
    const root = sidebar.closest("[data-slot=sidebar]")!
    const rail = within(sidebar).getByRole("button", {
      name: "Resize navigation",
    })
    await expect(rail).toHaveAttribute("data-slot", "sidebar-rail")
    await expect(rail).toHaveAttribute("title", "Resize navigation")
    // A pointer shortcut only: the trigger is the keyboard way in.
    await expect(rail).toHaveAttribute("tabindex", "-1")
    await userEvent.click(rail)
    await expect(root).toHaveAttribute("data-state", "collapsed")
    await expect(root).toHaveAttribute("data-collapsible", "icon")
    await expect(
      canvas.getByRole("button", { name: "Open navigation" })
    ).toHaveAttribute("aria-expanded", "false")
    await userEvent.click(rail)
    await expect(root).toHaveAttribute("data-state", "expanded")
    await expect(root).toHaveAttribute("data-collapsible", "")
  }),
}

/** shadcn's props only: the panel and trigger of the a11y fixes. */
function PlainSidebar({
  rail = <SidebarRail />,
  ...props
}: React.ComponentProps<typeof Sidebar> & { rail?: React.ReactNode }) {
  return (
    <Frame>
      <SidebarProvider className="min-h-0">
        <Sidebar {...props}>
          <SidebarContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton>Settings</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarContent>
          {rail}
        </Sidebar>
        <SidebarInset className="p-4">
          <SidebarTrigger />
        </SidebarInset>
      </SidebarProvider>
    </Frame>
  )
}

export const RailReopensOffcanvas: Story = {
  render: () => <PlainSidebar />,
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    await railReopensOffcanvas(canvas, canvasElement)
  }),
}

function WrappedRail() {
  return <SidebarRail />
}

/** A rail inside a component and a fragment still leaves the inert panel. */
export const WrappedRailReopensOffcanvas: Story = {
  render: () => (
    <PlainSidebar
      rail={
        <>
          <WrappedRail />
        </>
      }
    />
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    await railReopensOffcanvas(canvas, canvasElement)
  }),
}

async function railReopensOffcanvas(
  canvas: ReturnType<typeof within>,
  canvasElement: HTMLElement
) {
  // Upstream's props only: the rail is shadcn's, at the end of the panel.
  const root = canvasElement.querySelector("[data-slot=sidebar]")!
  const panel = canvasElement.querySelector<HTMLElement>(
    "[data-slot=sidebar-container]"
  )!
  const inner = canvasElement.querySelector("[data-slot=sidebar-inner]")!
  const rail = canvasElement.querySelector<HTMLElement>(
    "[data-slot=sidebar-rail]"
  )!
  const settings = canvas.getByRole("button", { name: "Settings" })
  await expect(rail).toHaveAccessibleName("Toggle Sidebar")
  await expect(inner).not.toHaveAttribute("inert")
  await userEvent.click(rail)
  await expect(root).toHaveAttribute("data-collapsible", "offcanvas")
  // a11y fix: the panel off screen leaves the tab order and the
  // accessibility tree.
  await expect(inner).toHaveAttribute("inert")
  settings.focus()
  await expect(settings).not.toHaveFocus()
  // The rail stays outside it: it is how a pointer brings the panel back.
  await expect(rail.closest("[inert]")).toBeNull()
  const frame = canvas.getByTestId("frame").getBoundingClientRect()
  await waitFor(() =>
    expect(panel.getBoundingClientRect().right).toBeLessThanOrEqual(
      frame.left + 1
    )
  )
  const { left, top, width, height } = rail.getBoundingClientRect()
  await expect(
    document.elementFromPoint(left + width * 0.75, top + height / 2)
  ).toBe(rail)
  await userEvent.click(rail)
  await expect(root).toHaveAttribute("data-state", "expanded")
  await expect(inner).not.toHaveAttribute("inert")
}

export const TriggerControlsSidebar: Story = {
  render: () => <PlainSidebar collapsible="icon" />,
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>(
      "[data-slot=sidebar-trigger]"
    )!
    const panel = canvasElement.querySelector<HTMLElement>(
      "[data-slot=sidebar-container]"
    )!
    await expect(trigger).toHaveAccessibleName("Toggle Sidebar")
    // a11y fix: the trigger says what it opens and whether it is open.
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(panel.id).not.toBe("")
    await expect(trigger).toHaveAttribute("aria-controls", panel.id)
    await userEvent.click(trigger)
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await userEvent.click(trigger)
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
  }),
}

export const TriggerFollowsSidebarId: Story = {
  render: () => <PlainSidebar id="main-navigation" />,
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    const panel = canvasElement.querySelector("[data-slot=sidebar-container]")
    await expect(panel).toHaveAttribute("id", "main-navigation")
    await expect(
      canvasElement.querySelector("[data-slot=sidebar-trigger]")
    ).toHaveAttribute("aria-controls", "main-navigation")
  }),
}

export const MobileTriggerControlsSheet: Story = {
  beforeEach: phoneViewport,
  render: () => <PlainSidebar />,
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>(
      "[data-slot=sidebar-trigger]"
    )!
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await userEvent.click(trigger)
    const sheet = await screen.findByRole("dialog", { name: "Sidebar" })
    // a11y fix, on a phone: the trigger points at the sheet while it is open.
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(trigger).toHaveAttribute("aria-controls", sheet.id)
    await expect(sheet).toHaveAttribute("data-mobile", "true")
    // Without closeLabel the X stays hidden, as in shadcn.
    await expect(
      within(sheet).queryByRole("button", { name: "Close" })
    ).toBeNull()
    await userEvent.keyboard("{Escape}")
    await expectClosed()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  }),
}

const openChange = fn()

export const ShortcutGuards: Story = {
  beforeEach: () => openChange.mockClear(),
  render: function Example() {
    const [open, setOpen] = React.useState(true)
    return (
      <Shell
        provider={{
          open,
          onOpenChange: (next) => {
            openChange(next)
            setOpen(next)
          },
          keyboardShortcut: "b",
        }}
      />
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Close navigation" })
    await expect(trigger).toHaveAttribute(
      "aria-keyshortcuts",
      "Meta+B Control+B"
    )
    await expect(trigger).toHaveAttribute(
      "aria-controls",
      canvas.getByRole("complementary").id
    )
    // Typing in a field keeps the browser's own Ctrl+B.
    await userEvent.click(canvas.getByRole("textbox", { name: "Find page" }))
    await userEvent.keyboard("{Control>}b{/Control}")
    await expect(openChange).not.toHaveBeenCalled()

    trigger.focus()
    await userEvent.keyboard("{Control>}{Shift>}b{/Shift}{/Control}")
    await userEvent.keyboard("{Control>}{Alt>}b{/Alt}{/Control}")
    await userEvent.keyboard("b")
    // A held key repeats keydown; only the first press counts.
    fireEvent.keyDown(trigger, { key: "b", ctrlKey: true, repeat: true })
    await expect(openChange).not.toHaveBeenCalled()

    await userEvent.keyboard("{Meta>}b{/Meta}")
    await expect(openChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveAccessibleName("Open navigation")
    await userEvent.click(trigger)
    await expect(openChange).toHaveBeenLastCalledWith(true)
    await expect(openChange).toHaveBeenCalledTimes(2)
    // cookieName={false}: nothing is stored.
    await expect(document.cookie).not.toContain(`${SIDEBAR_COOKIE_NAME}=`)
  }),
}

const cookieName = "story_sidebar_state"
const storedState = (name: string) =>
  document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${name}=`))
    ?.split("=")[1]

export const RemembersState: Story = {
  beforeEach: () => () => {
    document.cookie = `${cookieName}=; path=/; max-age=0`
  },
  render: () => <Shell provider={{ cookieName, defaultOpen: false }} />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(SIDEBAR_COOKIE_NAME).toBe("sidebar_state")
    const sidebar = canvas.getByRole("complementary", { name: "Workspace" })
    await expect(sidebar.closest("[data-slot=sidebar]")).toHaveAttribute(
      "data-state",
      "collapsed"
    )
    // Nothing is stored until the state changes.
    await expect(storedState(cookieName)).toBeUndefined()
    await userEvent.click(
      canvas.getByRole("button", { name: "Open navigation" })
    )
    await waitFor(() => expect(storedState(cookieName)).toBe("true"))
    await userEvent.click(
      canvas.getByRole("button", { name: "Close navigation" })
    )
    await waitFor(() => expect(storedState(cookieName)).toBe("false"))
    await expect(storedState(SIDEBAR_COOKIE_NAME)).toBeUndefined()
  }),
}

export const Noncollapsible: Story = {
  beforeEach: phoneViewport,
  render: () => <Shell sidebar={{ collapsible: "none", id: "pages" }} />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    // Stays in the page on a phone instead of moving into a sheet.
    const sidebar = canvas.getByRole("complementary", { name: "Workspace" })
    await expect(sidebar).toBeVisible()
    await expect(sidebar).toHaveAttribute("data-slot", "sidebar")
    await expect(sidebar).toHaveAttribute("id", "pages")
    // The trigger toggles nothing here, so it claims no panel.
    const trigger = canvas.getByRole("button", { name: "Open navigation" })
    await expect(trigger).not.toHaveAttribute("aria-expanded")
    await expect(trigger).not.toHaveAttribute("aria-controls")
    await expect(sidebar).not.toHaveAttribute("data-collapsible")
    await expect(sidebar).not.toHaveAttribute("data-mobile")
    await expect(
      within(sidebar).getByRole("link", { name: "Billing" })
    ).toBeVisible()
    await expect(screen.queryByRole("dialog")).toBeNull()
  }),
}

export const ViewportChanges: Story = {
  beforeEach: switchableViewport,
  render: () => <Workspace />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.getByRole("complementary")).toBeVisible()
    // The hook follows the media query's change event, not a resize poll.
    viewport.set(true)
    await waitFor(() => expect(canvas.queryByRole("complementary")).toBeNull())
    await expect(
      canvas.getByRole("button", { name: "Open navigation" })
    ).toHaveAttribute("aria-expanded", "false")
    viewport.set(false)
    await waitFor(() => expect(canvas.getByRole("complementary")).toBeVisible())
  }),
}

function SidebarState() {
  const { sidebarId, mobileWidth, keyboardShortcut } = useOurSidebar()
  return (
    <output data-testid="state">
      {JSON.stringify({ sidebarId, mobileWidth, keyboardShortcut })}
    </output>
  )
}

function Sized() {
  return (
    <Frame>
      <SidebarProvider
        width="20rem"
        iconWidth="4rem"
        mobileWidth="22rem"
        keyboardShortcut="k"
        cookieName={false}
        className="min-h-0"
      >
        <Sidebar collapsible="icon" sidebarLabel="Workspace">
          <SidebarContent />
        </Sidebar>
        <SidebarInset className="p-4">
          <SidebarTrigger {...labels} />
          <SidebarState />
        </SidebarInset>
      </SidebarProvider>
    </Frame>
  )
}

export const Widths: Story = {
  render: () => <Sized />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const panel = canvas.getByRole("complementary", { name: "Workspace" })
    await waitFor(() => expect(panel.getBoundingClientRect().width).toBe(320))
    await expect(JSON.parse(canvas.getByTestId("state").textContent!)).toEqual({
      sidebarId: panel.id,
      mobileWidth: "22rem",
      keyboardShortcut: "k",
    })
    await userEvent.click(
      canvas.getByRole("button", { name: "Close navigation" })
    )
    await waitFor(() => expect(panel.getBoundingClientRect().width).toBe(64))
  }),
}

export const MobileWidth: Story = {
  beforeEach: phoneViewport,
  render: () => <Sized />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Open navigation" })
    )
    const sheet = await screen.findByRole("dialog", { name: "Workspace" })
    await expect(sheet.getBoundingClientRect().width).toBe(352)
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  }),
}

export const InsetRender: Story = {
  render: () => (
    <SidebarProvider cookieName={false} className="min-h-0">
      <SidebarInset
        className="p-4"
        render={<section aria-label="Customers" className="gap-2" />}
      >
        Customer list
      </SidebarInset>
    </SidebarProvider>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const region = canvas.getByRole("region", { name: "Customers" })
    await expect(region.tagName).toBe("SECTION")
    await expect(region).toHaveAttribute("data-slot", "sidebar-inset")
    await expect(region).toHaveClass("flex-1", "p-4", "gap-2")
    await expect(canvas.queryByRole("main")).toBeNull()
  }),
}

/**
 * shadcn's sidebar, collapsed by its own trigger: compared with ours in
 * `SidebarMatchesUpstream`. The inset is a `<div>` in both, as two `<main>`
 * landmarks on one page fail axe; `SidebarInset` is compared on its own.
 */
function Compared({
  Provider,
  Side,
  Trigger,
  RailPart,
  MenuButton,
  collapsible,
  ...frame
}: {
  Provider: typeof SidebarProvider | typeof UpstreamSidebarProvider
  Side: typeof Sidebar | typeof UpstreamSidebar
  Trigger: typeof SidebarTrigger | typeof UpstreamSidebarTrigger
  RailPart: typeof SidebarRail | typeof UpstreamSidebarRail
  MenuButton: typeof SidebarMenuButton | typeof UpstreamSidebarMenuButton
  collapsible: "offcanvas" | "icon"
} & React.ComponentProps<"div">) {
  return (
    <Frame {...frame}>
      <Provider className="min-h-0">
        <Side collapsible={collapsible}>
          <SidebarHeader>Acme</SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Pages</SidebarGroupLabel>
              <SidebarMenu>
                <SidebarMenuItem>
                  <MenuButton tooltip="Settings" isActive>
                    <IconSettings aria-hidden="true" />
                    <span>Settings</span>
                  </MenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <RailPart />
        </Side>
        <div className="flex-1 p-4">
          <Trigger />
        </div>
      </Provider>
    </Frame>
  )
}

const A11Y_FIX_ATTRIBUTES = new Set(["aria-expanded", "aria-controls", "inert"])

/**
 * Each element's attributes, without those of the two a11y fixes: the
 * trigger's `aria-expanded` and `aria-controls`, the panel's `id` it points
 * at, `inert` on the panel off screen, and the `aria-expanded:` classes
 * (upstream's variants paint an expanded trigger as pressed; the fix drops
 * them, and the snapshots check the look). Generated ids differ between two copies, so each id
 * becomes its place in the tree, where it is set and wherever it is
 * referenced. `data-testid` is the story's.
 */
function attributesIn(root: HTMLElement, controlled?: string | null) {
  const elements = [root, ...root.querySelectorAll("*")]
  const ids = new Map<string, string>()
  for (const element of elements) {
    if (element.id && element.id !== controlled) {
      ids.set(element.id, `#${ids.size}`)
    }
  }
  // One object per element, so the order of its attributes does not count.
  return elements.map((element) =>
    Object.fromEntries(
      [...element.attributes]
        .filter(
          ({ name, value }) =>
            !A11Y_FIX_ATTRIBUTES.has(name) &&
            name !== "data-testid" &&
            !(name === "id" && value === controlled)
        )
        .map(({ name, value }) => [
          name,
          value
            .split(" ")
            .filter(
              (token) => !(name === "class" && token.includes("aria-expanded:"))
            )
            .map((token) => ids.get(token) ?? token)
            .join(" "),
        ])
    )
  )
}

/** The trigger's computed look with the real pointer over it. */
async function hoveredLook(trigger: HTMLElement) {
  await parkPointer(trigger)
  // Upstream's button eases its colours; let the transition end.
  await wait(400)
  return snapshot(trigger)
}

/**
 * A snapshot without `interactivity`, the property through which the
 * browser applies `inert`: the a11y fix's only effect on computed styles.
 */
function lookOf(root: HTMLElement) {
  return snapshot(root).map(({ values, ...part }) => {
    const { interactivity: _, ...rest } = values
    return { ...part, values: rest }
  })
}

async function expectSameSidebar(ours: HTMLElement, theirs: HTMLElement) {
  // The last trigger clicked keeps focus and its ring.
  ;(document.activeElement as HTMLElement | null)?.blur()
  await waitFor(async () => expectSameSnapshot(lookOf(ours), lookOf(theirs)))
  const controlled = ours
    .querySelector("[data-slot=sidebar-trigger]")!
    .getAttribute("aria-controls")
  await expect(attributesIn(ours, controlled)).toEqual(attributesIn(theirs))
}

/** The markup a React element renders to, rendered off the page. */
function markupOf(element: React.ReactElement) {
  const container = document.createElement("div")
  const root = createRoot(container)
  flushSync(() => root.render(element))
  const html = container.innerHTML
  root.unmount()
  return html
}

export const SidebarMatchesUpstream: Story = {
  render: () => (
    <div className="grid gap-4">
      {(["offcanvas", "icon"] as const).map((collapsible) => (
        <div key={collapsible} className="grid grid-cols-2 gap-4">
          <Compared
            data-testid={`ours-${collapsible}`}
            Provider={SidebarProvider}
            Side={Sidebar}
            Trigger={SidebarTrigger}
            RailPart={SidebarRail}
            MenuButton={SidebarMenuButton}
            collapsible={collapsible}
          />
          <Compared
            data-testid={`theirs-${collapsible}`}
            Provider={UpstreamSidebarProvider}
            Side={UpstreamSidebar}
            Trigger={UpstreamSidebarTrigger}
            RailPart={UpstreamSidebarRail}
            MenuButton={UpstreamSidebarMenuButton}
            collapsible={collapsible}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const collapsible of ["offcanvas", "icon"]) {
      const ours = canvas.getByTestId(`ours-${collapsible}`)
      const theirs = canvas.getByTestId(`theirs-${collapsible}`)
      const triggers = [ours, theirs].map((side) =>
        side.querySelector<HTMLElement>("[data-slot=sidebar-trigger]")!
      )
      await expectSameSidebar(ours, theirs)
      await expectSameSnapshot(
        await hoveredLook(triggers[0]!),
        await hoveredLook(triggers[1]!)
      )
      await releasePointer()
      await expect(triggers[0]).toHaveAttribute("aria-expanded", "true")
      await expect(triggers[1]).not.toHaveAttribute("aria-expanded")
      for (const trigger of triggers) await userEvent.click(trigger)
      await expect(ours.querySelector("[data-slot=sidebar]")).toHaveAttribute(
        "data-collapsible",
        collapsible
      )
      await expectSameSidebar(ours, theirs)
      await expectSameSnapshot(
        await hoveredLook(triggers[0]!),
        await hoveredLook(triggers[1]!)
      )
      await releasePointer()
      await expect(
        ours.querySelector("[data-slot=sidebar-inner]")!.hasAttribute("inert")
      ).toBe(collapsible === "offcanvas")
      await expect(
        theirs.querySelector("[data-slot=sidebar-inner]")
      ).not.toHaveAttribute("inert")
    }
    // shadcn's SidebarInset needs no provider: compare the markup.
    await expect(
      markupOf(<SidebarInset className="p-4">Body</SidebarInset>)
    ).toBe(
      markupOf(
        <UpstreamSidebarInset className="p-4">Body</UpstreamSidebarInset>
      )
    )
  },
}

export const SidebarMatchesUpstreamDark = inDark(SidebarMatchesUpstream)

const callerLooks: {
  name: string
  props: Partial<React.ComponentProps<typeof SidebarTrigger>>
}[] = [
  {
    name: "caller classes",
    props: { className: "bg-primary text-primary-foreground hover:bg-accent" },
  },
  // Button's own default variant, as in shadcn.
  { name: "variant undefined", props: { variant: undefined } },
  { name: "outline", props: { variant: "outline" } },
  { name: "secondary", props: { variant: "secondary" } },
]

/**
 * Expanded, the trigger looks as shadcn's does, which sets no
 * `aria-expanded`: a caller's classes and every variant keep their own
 * colours, at rest and under the pointer.
 */
export const TriggerKeepsItsLookExpanded: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-4">
      {callerLooks.flatMap(({ name, props }) =>
        (
          [
            [SidebarProvider, Sidebar, SidebarTrigger, "ours"],
            [
              UpstreamSidebarProvider,
              UpstreamSidebar,
              UpstreamSidebarTrigger,
              "theirs",
            ],
          ] as const
        ).map(([Provider, Side, Trigger, id]) => (
          <Frame
            key={`${name}-${id}`}
            data-testid={`${name}-${id}`}
            className="relative h-24 transform-gpu"
          >
            <Provider className="min-h-0">
              <Side collapsible="icon">
                <SidebarContent />
              </Side>
              <div className="flex-1 p-4">
                <Trigger {...props} />
              </div>
            </Provider>
          </Frame>
        ))
      )}
    </div>
  ),
  play: async ({ canvas }) => {
    const colours = (trigger: HTMLElement) => {
      const { backgroundColor, color } = getComputedStyle(trigger)
      return { backgroundColor, color }
    }
    for (const { name } of callerLooks) {
      const [ours, theirs] = ["ours", "theirs"].map((id) =>
        canvas
          .getByTestId(`${name}-${id}`)
          .querySelector<HTMLElement>("[data-slot=sidebar-trigger]")!
      )
      await expect(ours).toHaveAttribute("aria-expanded", "true")
      await waitFor(() => expect(colours(ours!)).toEqual(colours(theirs!)))
      if (name === "caller classes") {
        await expect(colours(ours!).backgroundColor).not.toBe(
          "rgba(0, 0, 0, 0)"
        )
      }
      await parkPointer(ours!)
      await wait(400)
      const hovered = colours(ours!)
      await parkPointer(theirs!)
      await wait(400)
      await expect(hovered).toEqual(colours(theirs!))
      await releasePointer()
    }
  },
}

/**
 * Upstream renders no `id`: one collapsible sidebar, the first, owns the
 * provider's, and `aria-controls` names it. A `none` sidebar never does.
 */
export const TwoSidebars: Story = {
  render: function Example() {
    const [left, setLeft] = React.useState(true)
    const [right, setRight] = React.useState(true)
    return (
      <Frame>
        <SidebarProvider className="min-h-0">
          {left && (
            <Sidebar collapsible="icon">
              <SidebarContent />
            </Sidebar>
          )}
          <div className="flex-1 p-4">
            <SidebarTrigger />
            <button type="button" onClick={() => setRight(false)}>
              Remove right
            </button>
            <button type="button" onClick={() => setRight(true)}>
              Add right
            </button>
            <button type="button" onClick={() => setLeft(false)}>
              Remove left
            </button>
            <Sidebar collapsible="none" id="static-panel" className="h-20">
              <SidebarContent />
            </Sidebar>
          </div>
          {right && (
            <Sidebar side="right" collapsible="icon">
              <SidebarContent />
            </Sidebar>
          )}
        </SidebarProvider>
      </Frame>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>(
      "[data-slot=sidebar-trigger]"
    )!
    const [left, right] = canvasElement.querySelectorAll<HTMLElement>(
      "[data-slot=sidebar-container]"
    )
    await waitFor(() => expect(left!.id).not.toBe(""))
    await expect(trigger).toHaveAttribute("aria-controls", left!.id)
    await expect(right).not.toHaveAttribute("id")
    await expect(
      canvasElement.querySelectorAll(`[id="${left!.id}"]`)
    ).toHaveLength(1)
    // Leaving, a sidebar that does not own the id leaves it alone.
    await userEvent.click(canvas.getByRole("button", { name: "Remove right" }))
    await expect(
      canvasElement.querySelectorAll("[data-slot=sidebar-container]")
    ).toHaveLength(1)
    await expect(trigger).toHaveAttribute("aria-controls", left!.id)
    await expect(left).toHaveAttribute(
      "id",
      trigger.getAttribute("aria-controls")!
    )
    // The owner leaving lets the sidebar that remains claim the id.
    await userEvent.click(canvas.getByRole("button", { name: "Add right" }))
    await userEvent.click(canvas.getByRole("button", { name: "Remove left" }))
    await waitFor(async () => {
      const remaining = canvasElement.querySelectorAll<HTMLElement>(
        "[data-slot=sidebar-container]"
      )
      await expect(remaining).toHaveLength(1)
      await expect(remaining[0]).toHaveAttribute("data-side", "right")
      await expect(remaining[0]!.id).not.toBe("")
      await expect(trigger).toHaveAttribute("aria-controls", remaining[0]!.id)
    })
  }),
}

/** The open sheet on a phone, ours and then shadcn's. */
export const MobileMatchesUpstream: Story = {
  beforeEach: phoneViewport,
  render: () => (
    <div className="grid gap-4">
      {(
        [
          [SidebarProvider, Sidebar, SidebarTrigger, "ours"],
          [
            UpstreamSidebarProvider,
            UpstreamSidebar,
            UpstreamSidebarTrigger,
            "theirs",
          ],
        ] as const
      ).map(([Provider, Side, Trigger, id]) => (
        <div key={id} data-testid={id}>
          <Provider className="min-h-0">
            <Side>
              <SidebarHeader>Acme</SidebarHeader>
              <SidebarContent>
                <a href="#customers">Customers</a>
              </SidebarContent>
            </Side>
            <Trigger />
          </Provider>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const openSheet = async (id: string) => {
      await userEvent.click(
        within(canvas.getByTestId(id)).getByRole("button", {
          name: "Toggle Sidebar",
        })
      )
      const sheet = await screen.findByRole("dialog", { name: "Sidebar" })
      await waitFor(() =>
        expect(sheet).not.toHaveAttribute("data-starting-style")
      )
      await Promise.all(
        sheet
          .getAnimations({ subtree: true })
          .map((animation) => animation.finished)
      )
      await waitFor(() => expect(getComputedStyle(sheet).opacity).toBe("1"))
      const look = { shot: snapshot(sheet), attributes: attributesIn(sheet) }
      await userEvent.keyboard("{Escape}")
      await expectClosed()
      return look
    }
    const ours = await openSheet("ours")
    const theirs = await openSheet("theirs")
    await expectSameSnapshot(ours.shot, theirs.shot)
    await expect(ours.attributes).toEqual(theirs.attributes)
  },
}

/** Ours and shadcn's providers both listen; the same keys leave them alike. */
export const ShortcutMatchesUpstream: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-4">
      {(
        [
          [SidebarProvider, Sidebar, "ours"],
          [UpstreamSidebarProvider, UpstreamSidebar, "theirs"],
        ] as const
      ).map(([Provider, Side, id]) => (
        <Frame key={id} data-testid={id}>
          <Provider className="min-h-0">
            <Side>
              <SidebarContent />
            </Side>
            <div className="flex-1 p-4">
              <input aria-label={`Note in ${id}`} />
            </div>
          </Provider>
        </Frame>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const states = () =>
      ["ours", "theirs"].map((id) =>
        canvas
          .getByTestId(id)
          .querySelector("[data-slot=sidebar]")!
          .getAttribute("data-state")
      )
    const steps = [
      () => userEvent.keyboard("{Control>}b{/Control}"),
      () => userEvent.keyboard("{Meta>}b{/Meta}"),
      async () => {
        await userEvent.click(canvas.getByRole("textbox", { name: /ours/ }))
        await userEvent.keyboard("{Control>}b{/Control}")
      },
      () => userEvent.keyboard("{Control>}{Shift>}b{/Shift}{/Control}"),
      () => userEvent.keyboard("{Control>}B{/Control}"),
      () => userEvent.keyboard("{Control>}{Alt>}b{/Alt}{/Control}"),
      async () => {
        fireEvent.keyDown(document.activeElement!, {
          key: "b",
          ctrlKey: true,
          repeat: true,
        })
      },
      () => userEvent.keyboard("b"),
    ]
    const seen = new Set<string | null>()
    for (const step of steps) {
      await step()
      const [ours, theirs] = states()
      await expect(ours).toBe(theirs)
      seen.add(ours!)
    }
    await expect(seen).toEqual(new Set(["expanded", "collapsed"]))
  }),
}

function MatrixFrame({
  label,
  children,
  ...provider
}: {
  label: string
  children?: React.ReactNode
} & Partial<React.ComponentProps<typeof SidebarProvider>>) {
  return (
    <Frame>
      <SidebarProvider cookieName={false} className="min-h-0" {...provider}>
        {children}
        <SidebarInset
          className="p-4"
          render={<section aria-label={`${label} content`} />}
        >
          <SidebarTrigger
            expandLabel={`Open ${label}`}
            collapseLabel={`Close ${label}`}
          />
        </SidebarInset>
      </SidebarProvider>
    </Frame>
  )
}

export const Matrix: Story = {
  render: () => (
    <div className="grid grid-cols-3 gap-4">
      <MatrixFrame label="Wide" width="18rem">
        <Sidebar sidebarLabel="Wide" collapsible="icon">
          <SidebarContent />
          <SidebarRail railLabel="Resize wide" />
        </Sidebar>
      </MatrixFrame>
      <MatrixFrame label="Icons" iconWidth="4rem" defaultOpen={false}>
        <Sidebar sidebarLabel="Icons" collapsible="icon" variant="floating">
          <SidebarContent />
        </Sidebar>
      </MatrixFrame>
      <MatrixFrame label="Hidden" defaultOpen={false}>
        <Sidebar sidebarLabel="Hidden">
          <SidebarContent />
          <SidebarRail railLabel="Show hidden" />
        </Sidebar>
      </MatrixFrame>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

type UpstreamSidebarContextProps = {
  state: "expanded" | "collapsed"
  open: boolean
  setOpen: (open: boolean) => void
  openMobile: boolean
  setOpenMobile: (open: boolean) => void
  isMobile: boolean
  toggleSidebar: () => void
}

// upstream-replica: sidebar SIDEBAR_COOKIE_NAME SIDEBAR_COOKIE_MAX_AGE SIDEBAR_WIDTH SIDEBAR_WIDTH_MOBILE SIDEBAR_WIDTH_ICON SIDEBAR_KEYBOARD_SHORTCUT SidebarContext useSidebar SidebarProvider Sidebar SidebarTrigger SidebarRail SidebarInset sidebarMenuButtonVariants SidebarMenuButton
const UpstreamSIDEBAR_COOKIE_NAME = "sidebar_state"

const UpstreamSIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7

const UpstreamSIDEBAR_WIDTH = "16rem"

const UpstreamSIDEBAR_WIDTH_MOBILE = "18rem"

const UpstreamSIDEBAR_WIDTH_ICON = "3rem"

const UpstreamSIDEBAR_KEYBOARD_SHORTCUT = "b"

const UpstreamSidebarContext =
  React.createContext<UpstreamSidebarContextProps | null>(null)

function useSidebar() {
  const context = React.useContext(UpstreamSidebarContext)
  if (!context) {
    throw new Error("useSidebar must be used within a UpstreamSidebarProvider.")
  }

  return context
}

function UpstreamSidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange: setOpenProp,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const isMobile = useIsMobile()
  const [openMobile, setOpenMobile] = React.useState(false)

  // This is the internal state of the sidebar.
  // We use openProp and setOpenProp for control from outside the component.
  const [_open, _setOpen] = React.useState(defaultOpen)
  const open = openProp ?? _open
  const setOpen = React.useCallback(
    (value: boolean | ((value: boolean) => boolean)) => {
      const openState = typeof value === "function" ? value(open) : value
      if (setOpenProp) {
        setOpenProp(openState)
      } else {
        _setOpen(openState)
      }

      // This sets the cookie to keep the sidebar state.
      document.cookie = `${UpstreamSIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${UpstreamSIDEBAR_COOKIE_MAX_AGE}`
    },
    [setOpenProp, open]
  )

  // Helper to toggle the sidebar.
  const toggleSidebar = React.useCallback(() => {
    return isMobile ? setOpenMobile((open) => !open) : setOpen((open) => !open)
  }, [isMobile, setOpen, setOpenMobile])

  // Adds a keyboard shortcut to toggle the sidebar.
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === UpstreamSIDEBAR_KEYBOARD_SHORTCUT &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault()
        toggleSidebar()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [toggleSidebar])

  // We add a state so that we can do data-state="expanded" or "collapsed".
  // This makes it easier to style the sidebar with Tailwind classes.
  const state = open ? "expanded" : "collapsed"

  const contextValue = React.useMemo<UpstreamSidebarContextProps>(
    () => ({
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
    }),
    [state, open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar]
  )

  return (
    <UpstreamSidebarContext.Provider value={contextValue}>
      <div
        data-slot="sidebar-wrapper"
        style={
          {
            "--sidebar-width": UpstreamSIDEBAR_WIDTH,
            "--sidebar-width-icon": UpstreamSIDEBAR_WIDTH_ICON,
            ...style,
          } as React.CSSProperties
        }
        className={cn(
          "group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar",
          className
        )}
        {...props}
      >
        {children}
      </div>
    </UpstreamSidebarContext.Provider>
  )
}

function UpstreamSidebar({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  className,
  children,
  dir,
  ...props
}: React.ComponentProps<"div"> & {
  side?: "left" | "right"
  variant?: "sidebar" | "floating" | "inset"
  collapsible?: "offcanvas" | "icon" | "none"
}) {
  const { isMobile, state, openMobile, setOpenMobile } = useSidebar()

  if (collapsible === "none") {
    return (
      <div
        data-slot="sidebar"
        className={cn(
          "flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground",
          className
        )}
        {...props}
      >
        {children}
      </div>
    )
  }

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile} {...props}>
        <SheetContent
          dir={dir}
          data-sidebar="sidebar"
          data-slot="sidebar"
          data-mobile="true"
          className="w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground [&>button]:hidden"
          style={
            {
              "--sidebar-width": UpstreamSIDEBAR_WIDTH_MOBILE,
            } as React.CSSProperties
          }
          side={side}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Sidebar</SheetTitle>
            <SheetDescription>Displays the mobile sidebar.</SheetDescription>
          </SheetHeader>
          <div className="flex h-full w-full flex-col">{children}</div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <div
      className="group peer hidden text-sidebar-foreground md:block"
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-variant={variant}
      data-side={side}
      data-slot="sidebar"
    >
      {/* This is what handles the sidebar gap on desktop */}
      <div
        data-slot="sidebar-gap"
        className={cn(
          "cn-sidebar-gap relative w-(--sidebar-width) bg-transparent",
          "group-data-[collapsible=offcanvas]:w-0",
          "group-data-[side=right]:rotate-180",
          variant === "floating" || variant === "inset"
            ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)"
        )}
      />
      <div
        data-slot="sidebar-container"
        data-side={side}
        className={cn(
          "fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-linear data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)] data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)] md:flex",
          // Adjust the padding for floating and inset variants.
          variant === "floating" || variant === "inset"
            ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-r group-data-[side=right]:border-l",
          className
        )}
        {...props}
      >
        <div
          data-sidebar="sidebar"
          data-slot="sidebar-inner"
          className="cn-sidebar-inner flex size-full flex-col"
        >
          {children}
        </div>
      </div>
    </div>
  )
}

function UpstreamSidebarTrigger({
  className,
  onClick,
  ...props
}: React.ComponentProps<typeof Button>) {
  const { toggleSidebar } = useSidebar()

  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon-sm"
      className={cn("cn-sidebar-trigger", className)}
      onClick={(event) => {
        onClick?.(event)
        toggleSidebar()
      }}
      {...props}
    >
      <IconPlaceholder
        lucide="PanelLeftIcon"
        tabler="IconLayoutSidebar"
        hugeicons="SidebarLeftIcon"
        phosphor="SidebarIcon"
        remixicon="RiSideBarLine"
        className="cn-rtl-flip"
      />
      <span className="sr-only">Toggle Sidebar</span>
    </Button>
  )
}

function UpstreamSidebarRail({
  className,
  ...props
}: React.ComponentProps<"button">) {
  const { toggleSidebar } = useSidebar()

  return (
    <button
      data-sidebar="rail"
      data-slot="sidebar-rail"
      aria-label="Toggle Sidebar"
      tabIndex={-1}
      onClick={toggleSidebar}
      title="Toggle Sidebar"
      className={cn(
        "cn-sidebar-rail absolute inset-y-0 z-20 hidden w-4 transition-all ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2",
        "in-data-[side=left]:cursor-w-resize in-data-[side=right]:cursor-e-resize",
        "[[data-side=left][data-state=collapsed]_&]:cursor-e-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize",
        "group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full hover:group-data-[collapsible=offcanvas]:bg-sidebar",
        "[[data-side=left][data-collapsible=offcanvas]_&]:-right-2",
        "[[data-side=right][data-collapsible=offcanvas]_&]:-left-2",
        className
      )}
      {...props}
    />
  )
}

function UpstreamSidebarInset({
  className,
  ...props
}: React.ComponentProps<"main">) {
  return (
    <main
      data-slot="sidebar-inset"
      className={cn(
        "cn-sidebar-inset relative flex w-full flex-1 flex-col",
        className
      )}
      {...props}
    />
  )
}

const upstreamSidebarMenuButtonVariants = cva(
  "cn-sidebar-menu-button peer/menu-button group/menu-button flex w-full items-center overflow-hidden outline-hidden disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&>span:last-child]:truncate",
  {
    variants: {
      variant: {
        default: "cn-sidebar-menu-button-variant-default",
        outline: "cn-sidebar-menu-button-variant-outline",
      },
      size: {
        default: "cn-sidebar-menu-button-size-default",
        sm: "cn-sidebar-menu-button-size-sm",
        lg: "cn-sidebar-menu-button-size-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function UpstreamSidebarMenuButton({
  render,
  isActive = false,
  variant = "default",
  size = "default",
  tooltip,
  className,
  ...props
}: useRender.ComponentProps<"button"> &
  React.ComponentProps<"button"> & {
    isActive?: boolean
    tooltip?: string | React.ComponentProps<typeof TooltipContent>
  } & VariantProps<typeof upstreamSidebarMenuButtonVariants>) {
  const { isMobile, state } = useSidebar()
  const comp = useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          upstreamSidebarMenuButtonVariants({ variant, size }),
          className
        ),
      },
      props
    ),
    render: !tooltip ? render : <TooltipTrigger render={render} />,
    state: {
      slot: "sidebar-menu-button",
      sidebar: "menu-button",
      size,
      active: isActive,
    },
  })

  if (!tooltip) {
    return comp
  }

  if (typeof tooltip === "string") {
    tooltip = {
      children: tooltip,
    }
  }

  return (
    <Tooltip>
      {comp}
      <TooltipContent
        side="right"
        align="center"
        hidden={state !== "collapsed" || isMobile}
        {...tooltip}
      />
    </Tooltip>
  )
}
// end upstream-replica
