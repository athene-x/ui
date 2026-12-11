import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  IconDots,
  IconPlus,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react"
import { useState } from "react"
import type * as React from "react"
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

import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@athene-x/ui/components/dialog"
import {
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
  useSidebar,
} from "@athene-x/ui/components/sidebar"

const meta = {
  title: "Components/Sidebar",
  component: SidebarProvider,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to route keyboard focus around the portal.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof SidebarProvider>
export default meta
type Story = StoryObj<typeof meta>

function Workspace({
  floating,
  shortcut,
  inset,
  sidebarLabel = "Workspace",
  ...sidebar
}: {
  floating?: boolean
  shortcut?: string
  inset?: React.ComponentProps<typeof SidebarInset>
} & Partial<React.ComponentProps<typeof Sidebar>>) {
  return (
    <SidebarProvider
      cookieName={false}
      className="min-h-0"
      keyboardShortcut={shortcut}
    >
      <Sidebar
        sidebarLabel={sidebarLabel}
        collapsible="icon"
        variant={floating ? "floating" : "sidebar"}
        className="h-80"
        {...sidebar}
      >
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
                    render={<a href="#customers" aria-label="Customers" />}
                    tooltip="Customers"
                    isActive
                  >
                    <IconUsers aria-hidden="true" />
                    <span>Customers</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge aria-label="3 customers">
                    3
                  </SidebarMenuBadge>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    render={
                      <a
                        href="#notifications"
                        aria-label="CustomerNotificationPreferencesWithoutSpaces"
                      />
                    }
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
        <SidebarFooter className="group-data-[collapsible=icon]/sidebar:hidden">
          Acme Admin
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="p-4" {...inset}>
        <SidebarTrigger className="self-start" />
      </SidebarInset>
    </SidebarProvider>
  )
}

export const KeyboardCollapse: Story = {
  render: () => <Workspace />,
  play: async ({ canvas }) => {
    const sidebar = canvas.getByRole("complementary", { name: "Workspace" })
    const current = within(sidebar).getByRole("link", { name: "Customers" })
    const long = within(sidebar).getByRole("link", { name: /WithoutSpaces/ })
    const trigger = canvas.getByRole("button", { name: "Close navigation" })
    await expect(current).toHaveAttribute("aria-current", "page")
    await expect(getComputedStyle(sidebar).width).toBe("256px")
    await expect(getComputedStyle(current).minHeight).toBe("36px")
    await expect(long.scrollWidth).toBeLessThanOrEqual(long.clientWidth)
    await userEvent.click(trigger)
    await expect(trigger).toHaveAccessibleName("Open navigation")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await waitFor(() => expect(getComputedStyle(sidebar).width).toBe("56px"))
    await expect(
      within(sidebar).getByRole("link", { name: "Customers" })
    ).toBeVisible()
    await expect(within(sidebar).queryByRole("textbox")).toBeNull()
    await userEvent.keyboard("{Control>}b{/Control}")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(
      within(sidebar).getByRole("textbox", { name: "Find workspace page" })
    ).toBeVisible()
  },
}

export const UppercaseShortcut: Story = {
  render: () => <Workspace shortcut="B" />,
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Close navigation" })
    await expect(trigger).toHaveAttribute(
      "aria-keyshortcuts",
      "Meta+B Control+B"
    )
    await userEvent.keyboard("{Control>}b{/Control}")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await userEvent.keyboard("{Control>}B{/Control}")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
  },
}

export const ControlledOffcanvas: Story = {
  render: function Example() {
    const [open, setOpen] = useState(false)
    return (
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
          className="h-80"
        >
          <SidebarContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  render={<a href="#settings" aria-label="الإعدادات" />}
                >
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
            className="self-start"
          />
        </SidebarInset>
      </SidebarProvider>
    )
  },
  play: async ({ canvas }) => {
    const panel = canvas.getByRole("complementary", { name: "التنقل" })
    const trigger = canvas.getByRole("button", { name: "فتح التنقل" })
    const inner = panel.querySelector("[data-slot=sidebar-inner]")!
    await expect(inner).toHaveAttribute("inert")
    await expect(trigger).not.toHaveAttribute("aria-keyshortcuts")
    await userEvent.click(trigger)
    await expect(inner).not.toHaveAttribute("inert")
    await expect(trigger).toHaveAccessibleName("إغلاق التنقل")
    await waitFor(() => expect(getComputedStyle(panel).width).toBe("256px"))
    await expect(getComputedStyle(panel).direction).toBe("rtl")
    await expect(
      within(panel).getByRole("link", { name: "الإعدادات" })
    ).toBeVisible()
  },
}

function UpdaterToggle() {
  const { setOpen } = useSidebar()
  return (
    <button type="button" onClick={() => setOpen((open) => !open)}>
      Flip
    </button>
  )
}

export const UpdaterSetOpen: Story = {
  render: function Example() {
    return (
      <SidebarProvider
        cookieName={false}
        keyboardShortcut={false}
        className="min-h-0"
      >
        <Sidebar collapsible="offcanvas" className="h-60">
          <SidebarContent />
        </Sidebar>
        <SidebarInset className="p-4">
          <UpdaterToggle />
        </SidebarInset>
      </SidebarProvider>
    )
  },
  play: async ({ canvas }) => {
    const panel = canvas.getByRole("complementary", { name: "Navigation" })
    const flip = canvas.getByRole("button", { name: "Flip" })
    await expect(panel).toHaveAttribute("data-state", "expanded")
    await userEvent.click(flip)
    await expect(panel).toHaveAttribute("data-state", "collapsed")
    await userEvent.click(flip)
    await expect(panel).toHaveAttribute("data-state", "expanded")
  },
}

export const Variants: Story = {
  render: () => (
    <div className="grid gap-4">
      {(["sidebar", "floating", "inset"] as const).map((variant) => (
        <div key={variant} data-testid={variant}>
          <Workspace
            variant={variant}
            sidebarLabel={`${variant} workspace`}
            inset={{ render: <section aria-label={`${variant} content`} /> }}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const parts = (variant: "sidebar" | "floating" | "inset") => {
      const root = canvas.getByTestId(variant)
      const panel = within(root).getByRole("complementary")
      return {
        panel,
        wrapper: panel.parentElement!,
        inner: panel.querySelector("[data-slot=sidebar-inner]")!,
        main: within(root).getByRole("region", { name: `${variant} content` }),
      }
    }
    const border = getComputedStyle(document.documentElement)
      .getPropertyValue("--surface-border-width")
      .trim()

    const plain = parts("sidebar")
    await expect(plain.panel).toHaveAttribute("data-variant", "sidebar")
    await expect(getComputedStyle(plain.inner).borderRightWidth).toBe(border)
    await expect(getComputedStyle(plain.inner).borderRadius).toBe("0px")
    await expect(getComputedStyle(plain.panel).paddingTop).toBe("0px")
    await expect(getComputedStyle(plain.main).marginTop).toBe("0px")

    const floating = parts("floating")
    await expect(getComputedStyle(floating.panel).paddingTop).toBe("8px")
    await expect(getComputedStyle(floating.inner).borderTopWidth).toBe(border)
    const radius = getComputedStyle(floating.inner).borderRadius
    await expect(radius).not.toBe("0px")
    await expect(getComputedStyle(floating.main).marginTop).toBe("0px")

    const inset = parts("inset")
    await expect(getComputedStyle(inset.inner).borderRightWidth).toBe("0px")
    await expect(getComputedStyle(inset.wrapper).backgroundColor).toBe(
      getComputedStyle(plain.inner).backgroundColor
    )
    await expect(getComputedStyle(inset.main).marginTop).toBe("8px")
    await expect(getComputedStyle(inset.main).borderRadius).toBe(radius)
    await expect(getComputedStyle(inset.main).backgroundColor).toBe(
      getComputedStyle(plain.wrapper).backgroundColor
    )
  },
}

function mobileViewport() {
  const matchMedia = window.matchMedia.bind(window)
  const mocked = spyOn(window, "matchMedia").mockImplementation((query) => {
    const result = matchMedia(query)
    if (query === "(width < 48rem)")
      Object.defineProperty(result, "matches", { value: true })
    return result
  })
  return () => mocked.mockRestore()
}

export const Mobile: Story = {
  beforeEach: mobileViewport,
  render: () => <Workspace data-testid="workspace-sidebar" />,
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Open navigation" })
    await expect(canvas.queryByRole("complementary")).toBeNull()
    await expect(trigger).toHaveAttribute("aria-haspopup", "dialog")
    await userEvent.click(trigger)
    const mobile = await screen.findByRole("dialog", { name: "Workspace" })
    await expect(mobile).toHaveAttribute("data-testid", "workspace-sidebar")
    await Promise.all(
      mobile.getAnimations().map((animation) => animation.finished)
    )
    await expect(
      within(mobile).getByRole("link", { name: "Customers" })
    ).toBeVisible()
    await expect(getComputedStyle(mobile).width).toBe("288px")
    const overlay = document.querySelector<HTMLElement>(
      '[data-slot="sheet-overlay"]'
    )!
    await Promise.all(
      overlay.getAnimations().map((animation) => animation.finished)
    )
    await expect(overlay).toBeVisible()
    await userEvent.click(
      within(mobile).getByRole("button", { name: "Close navigation" })
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await expect(
      canvas.getByRole("button", { name: "Open navigation" })
    ).toHaveFocus()
  },
}

export const DialogInWorkspace: Story = {
  render: () => (
    <SidebarProvider>
      <SidebarInset>
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Rename customer</DialogTitle>
          </DialogContent>
        </Dialog>
      </SidebarInset>
    </SidebarProvider>
  ),
  play: async () => {
    await screen.findByRole("dialog", { name: "Rename customer" })
    const overlay = document.querySelector<HTMLElement>(
      '[data-slot="dialog-overlay"]'
    )
    await expect(overlay).toBeInTheDocument()
    await Promise.all(
      overlay!.getAnimations().map((animation) => animation.finished)
    )
    await expect(overlay).toBeVisible()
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
  render: () => <Workspace floating />,
  play: async ({ canvas }) => {
    const panel = canvas.getByRole("complementary")
    const inner = panel.querySelector("[data-slot=sidebar-inner]")!
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(inner).borderTopWidth).toBe(
      getComputedStyle(html).getPropertyValue("--surface-border-width").trim()
    )
    await userEvent.click(
      canvas.getByRole("button", { name: "Close navigation" })
    )
    await waitFor(() => expect(getComputedStyle(panel).width).toBe("72px"))
    await userEvent.hover(
      within(panel).getByRole("link", { name: "Customers" })
    )
    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="tooltip-content"]')
      ).toHaveTextContent("Customers")
    )
    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="tooltip-content"]')
      ).toBeVisible()
    )
  },
}
export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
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
    <SidebarProvider cookieName={false} className="min-h-0" {...provider}>
      <Sidebar
        sidebarLabel="Workspace"
        collapsible="icon"
        className="h-80"
        {...sidebar}
      >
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
                  <SidebarMenuAction aria-label="More for Settings" showOnHover>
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
        <SidebarTrigger className="self-start" {...trigger} />
      </SidebarInset>
    </SidebarProvider>
  )
}

export const MenuParts: Story = {
  render: () => <Shell />,
  play: async ({ canvas }) => {
    const sidebar = canvas.getByRole("complementary", { name: "Workspace" })
    const settings = within(sidebar).getByRole("button", { name: "Settings" })
    await expect(settings).toHaveAttribute("type", "button")
    await expect(settings).toHaveAttribute("data-slot", "sidebar-menu-button")
    await expect(settings).not.toHaveAttribute("aria-current")
    const billing = within(sidebar).getByRole("link", { name: "Billing" })
    await expect(billing).toHaveAttribute("aria-current", "page")
    await expect(billing).toHaveAttribute("data-active")
    const members = within(sidebar).getByRole("link", { name: "Members" })
    await expect(members).not.toHaveAttribute("aria-current")
    await expect(getComputedStyle(members).minHeight).toBe("32px")
    await expect(getComputedStyle(billing).minHeight).toBe("36px")
    const skeleton = sidebar.querySelector("[data-slot=sidebar-menu-skeleton]")!
    await expect(skeleton).toHaveAttribute("aria-hidden", "true")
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
    await expect(
      document.querySelector("[data-slot=tooltip-content]")
    ).toBeNull()
    await userEvent.tab()
    await expect(more).toHaveFocus()
    await waitFor(() => expect(getComputedStyle(more).opacity).toBe("1"))

    await userEvent.click(
      canvas.getByRole("button", { name: "Close navigation" })
    )
    await waitFor(() => expect(getComputedStyle(sidebar).width).toBe("56px"))
    await expect(within(sidebar).queryByRole("link")).toBeNull()
    await expect(add).not.toBeVisible()
    await expect(more).not.toBeVisible()
    await expect(within(sidebar).getByText("Pages")).not.toBeVisible()
    const collapsed = within(sidebar).getByRole("button", { name: "Settings" })
    await userEvent.hover(collapsed)
    await waitFor(() =>
      expect(
        document.querySelector("[data-slot=tooltip-content]")
      ).toHaveTextContent("Team settings")
    )
    await expect(
      document.querySelector("[data-slot=tooltip-content]")
    ).toHaveAttribute("data-side", "bottom")
    await userEvent.unhover(collapsed)
  },
}

const railClick = fn()

export const Rail: Story = {
  beforeEach: () => railClick.mockClear(),
  render: () => (
    <Shell
      rail={{
        railLabel: "Resize navigation",
        onClick: (event) => {
          railClick()
          if (event.altKey) event.preventDefault()
        },
      }}
    />
  ),
  play: async ({ canvas }) => {
    const sidebar = canvas.getByRole("complementary", { name: "Workspace" })
    const rail = within(sidebar).getByRole("button", {
      name: "Resize navigation",
    })
    await expect(rail).toHaveAttribute("data-slot", "sidebar-rail")
    await expect(rail).toHaveAttribute("type", "button")
    // A pointer shortcut only: the trigger is the keyboard way in.
    await expect(rail).toHaveAttribute("tabindex", "-1")
    await expect(getComputedStyle(rail).cursor).toBe("w-resize")
    await expect(getComputedStyle(rail, "::after").width).toBe("2px")
    await userEvent.click(rail)
    await expect(sidebar).toHaveAttribute("data-state", "collapsed")
    await expect(sidebar).toHaveAttribute("data-collapsible", "icon")
    await expect(getComputedStyle(rail).cursor).toBe("e-resize")
    await expect(
      canvas.getByRole("button", { name: "Open navigation" })
    ).toHaveAttribute("aria-expanded", "false")
    await fireEvent.click(rail, { altKey: true })
    await expect(railClick).toHaveBeenCalledTimes(2)
    await expect(sidebar).toHaveAttribute("data-state", "collapsed")
    await userEvent.click(rail)
    await expect(sidebar).toHaveAttribute("data-state", "expanded")
    await expect(sidebar).not.toHaveAttribute("data-collapsible")
  },
}

export const RailReopensOffcanvas: Story = {
  render: () => <Shell sidebar={{ collapsible: "offcanvas" }} rail={{}} />,
  play: async ({ canvas, canvasElement }) => {
    const sidebar = canvas.getByRole("complementary", { name: "Workspace" })
    const rail = canvasElement.querySelector<HTMLElement>(
      "[data-slot=sidebar-rail]"
    )!
    await userEvent.click(rail)
    await expect(sidebar).toHaveAttribute("data-collapsible", "offcanvas")
    const inner = canvasElement.querySelector("[data-slot=sidebar-inner]")!
    await expect(inner).toHaveAttribute("inert")
    await expect(rail.closest("[inert]")).toBeNull()
    await waitFor(() => expect(sidebar.getBoundingClientRect().width).toBe(0))
    const { left, top, height } = rail.getBoundingClientRect()
    await expect(document.elementFromPoint(left + 4, top + height / 2)).toBe(
      rail
    )
    await userEvent.click(rail)
    await expect(sidebar).toHaveAttribute("data-state", "expanded")
  },
}

const openChange = fn()

export const ShortcutGuards: Story = {
  beforeEach: () => openChange.mockClear(),
  render: () => (
    <Shell
      provider={{ onOpenChange: openChange }}
      trigger={{
        onClick: (event) => {
          if (event.altKey) event.preventDefault()
        },
      }}
    />
  ),
  play: async ({ canvas }) => {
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
    await expect(openChange).not.toHaveBeenCalled()
    await fireEvent.click(trigger, { altKey: true })
    await expect(openChange).not.toHaveBeenCalled()

    await userEvent.keyboard("{Meta>}b{/Meta}")
    await expect(openChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveAccessibleName("Open navigation")
    await userEvent.click(trigger)
    await expect(openChange).toHaveBeenLastCalledWith(true)
    await expect(openChange).toHaveBeenCalledTimes(2)
  },
}

const cookieName = "story_sidebar_state"
const storedState = () =>
  document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${cookieName}=`))
    ?.split("=")[1]

export const RemembersState: Story = {
  beforeEach: () => () => {
    document.cookie = `${cookieName}=; path=/; max-age=0`
  },
  render: () => <Shell provider={{ cookieName, defaultOpen: false }} />,
  play: async ({ canvas }) => {
    const sidebar = canvas.getByRole("complementary", { name: "Workspace" })
    await expect(sidebar).toHaveAttribute("data-state", "collapsed")
    // Nothing is stored until the state changes.
    await expect(storedState()).toBeUndefined()
    await userEvent.click(
      canvas.getByRole("button", { name: "Open navigation" })
    )
    await waitFor(() => expect(storedState()).toBe("true"))
    await userEvent.click(
      canvas.getByRole("button", { name: "Close navigation" })
    )
    await waitFor(() => expect(storedState()).toBe("false"))
  },
}

export const Noncollapsible: Story = {
  beforeEach: mobileViewport,
  render: () => <Shell sidebar={{ collapsible: "none" }} />,
  play: async ({ canvas }) => {
    // Stays in the page on a phone instead of moving into a sheet.
    const sidebar = canvas.getByRole("complementary", { name: "Workspace" })
    await expect(sidebar).toBeVisible()
    await expect(sidebar).not.toHaveAttribute("data-collapsible")
    await expect(sidebar).not.toHaveAttribute("data-mobile")
    await expect(getComputedStyle(sidebar).width).toBe("256px")
    await expect(
      within(sidebar).getByRole("link", { name: "Billing" })
    ).toBeVisible()
    await expect(screen.queryByRole("dialog")).toBeNull()
  },
}

function fakeViewport() {
  const matchMedia = window.matchMedia.bind(window)
  const list = new EventTarget() as MediaQueryList & { mobile: boolean }
  list.mobile = false
  Object.defineProperty(list, "matches", { get: () => list.mobile })
  const mocked = spyOn(window, "matchMedia").mockImplementation((query) =>
    query === "(width < 48rem)" ? list : matchMedia(query)
  )
  viewport.set = (mobile) => {
    list.mobile = mobile
    list.dispatchEvent(new Event("change"))
  }
  return () => mocked.mockRestore()
}

const viewport = { set: (_mobile: boolean) => {} }

export const ViewportChanges: Story = {
  beforeEach: fakeViewport,
  render: () => <Workspace />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("complementary")).toBeVisible()
    // The hook follows the media query's change event, not a resize poll.
    viewport.set(true)
    await waitFor(() => expect(canvas.queryByRole("complementary")).toBeNull())
    await expect(
      canvas.getByRole("button", { name: "Open navigation" })
    ).toHaveAttribute("aria-haspopup", "dialog")
    viewport.set(false)
    await waitFor(() => expect(canvas.getByRole("complementary")).toBeVisible())
  },
}
