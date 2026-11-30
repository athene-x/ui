import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconSettings, IconUsers } from "@tabler/icons-react"
import { useState } from "react"
import type * as React from "react"
import {
  expect,
  screen,
  spyOn,
  userEvent,
  waitFor,
  within,
} from "storybook/test"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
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

export const Mobile: Story = {
  beforeEach: () => {
    const matchMedia = window.matchMedia.bind(window)
    const mocked = spyOn(window, "matchMedia").mockImplementation((query) => {
      const result = matchMedia(query)
      if (query === "(width < 48rem)")
        Object.defineProperty(result, "matches", { value: true })
      return result
    })
    return () => mocked.mockRestore()
  },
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
    await userEvent.click(
      within(mobile).getByRole("button", { name: "Close navigation" })
    )
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await expect(
      canvas.getByRole("button", { name: "Open navigation" })
    ).toHaveFocus()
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
  },
}
export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
