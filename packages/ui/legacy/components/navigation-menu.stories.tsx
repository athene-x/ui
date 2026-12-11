import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPositioner,
  NavigationMenuTrigger,
} from "@athene-x/ui/components/navigation-menu"

const meta = {
  title: "Components/Navigation Menu",
  component: NavigationMenu,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to route keyboard focus around the portal.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof NavigationMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Keyboard: Story = {
  render: () => (
    <NavigationMenu aria-label="Workspace">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Customers</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="#customers" active>
              Customer list
            </NavigationMenuLink>
            <NavigationMenuLink render={<a href="#new">Add customer</a>} />
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger disabled>Reports</NavigationMenuTrigger>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#settings">Settings</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Customers" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await expect(getComputedStyle(trigger).minHeight).toBe("36px")
    await expect(
      canvas.getByRole("button", { name: "Reports" })
    ).toHaveAttribute("aria-disabled", "true")
    await userEvent.keyboard("{ArrowDown}")
    const popup = await screen.findByRole("navigation", {
      name: "Navigation links",
    })
    const current = within(popup).getByRole("link", { name: "Customer list" })
    await userEvent.tab()
    await expect(current).toHaveFocus()
    await expect(current).toHaveAttribute("aria-current", "page")
    await userEvent.tab()
    await expect(
      within(popup).getByRole("link", { name: "Add customer" })
    ).toHaveFocus()
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(popup).not.toBeInTheDocument())
    await expect(trigger).toHaveFocus()
  },
}

export const Pointer: Story = {
  render: () => (
    <NavigationMenu aria-label="Workspace" delay={0}>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Contacts</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="#contacts">
              Contact directory
            </NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Reports</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="#reports">
              Quarterly reports
            </NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  ),
  play: async ({ canvas }) => {
    const contacts = canvas.getByRole("button", { name: "Contacts" })
    const reports = canvas.getByRole("button", { name: "Reports" })
    await userEvent.hover(contacts)
    const first = await screen.findByRole("link", { name: "Contact directory" })
    await expect(contacts).toHaveAttribute("aria-expanded", "true")
    await userEvent.unhover(contacts)
    await waitFor(() => expect(first).not.toBeInTheDocument())
    await userEvent.hover(reports)
    const second = await screen.findByRole("link", {
      name: "Quarterly reports",
    })
    await expect(reports).toHaveAttribute("aria-expanded", "true")
    const popup = second.closest<HTMLElement>(
      '[data-slot="navigation-menu-popup"]'
    )!
    await waitFor(() =>
      expect(popup.getBoundingClientRect().width).toBeGreaterThan(160)
    )
    await expect(getComputedStyle(second).fontSize).toBe("14px")
  },
}

const valueChange = fn()
// Following a link would navigate the test page.
const stayOnPage = (event: { preventDefault: () => void }) =>
  event.preventDefault()

export const LinkClickAndValueChange: Story = {
  beforeEach: () => valueChange.mockClear(),
  render: () => (
    <NavigationMenu
      aria-label="Product"
      onValueChange={(value) => valueChange(value)}
    >
      <NavigationMenuList>
        <NavigationMenuItem value="plans">
          <NavigationMenuTrigger>Plans</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink
              href="#compare"
              closeOnClick={false}
              onClick={stayOnPage}
            >
              Compare plans
            </NavigationMenuLink>
            <NavigationMenuLink href="#pricing" onClick={stayOnPage}>
              Pricing
            </NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Plans" })
    await expect(trigger).toHaveAttribute(
      "data-slot",
      "navigation-menu-trigger"
    )
    await expect(
      trigger.querySelector('[data-slot="navigation-menu-indicator"]')
    ).toHaveAttribute("aria-hidden", "true")
    await userEvent.click(trigger)
    const popup = await screen.findByRole("navigation", {
      name: "Navigation links",
    })
    await expect(valueChange).toHaveBeenLastCalledWith("plans")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")

    const compare = within(popup).getByRole("link", { name: "Compare plans" })
    await expect(compare).toHaveAttribute("data-slot", "navigation-menu-link")
    await expect(compare).not.toHaveAttribute("aria-current")
    await waitFor(() => expect(popup).toBeVisible())
    await userEvent.click(compare)
    await expect(popup).toBeVisible()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")

    await userEvent.click(within(popup).getByRole("link", { name: "Pricing" }))
    await waitFor(() => expect(popup).not.toBeInTheDocument())
    await expect(valueChange).toHaveBeenLastCalledWith(null)
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  },
}

export const CustomPositioner: Story = {
  render: () => (
    <NavigationMenu aria-label="Account" positioner={false}>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Account</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="#profile">Profile</NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
      <NavigationMenuPositioner popupLabel="Account links" sideOffset={16} />
    </NavigationMenu>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Account" })
    await userEvent.click(trigger)
    const popup = await screen.findByRole("navigation", {
      name: "Account links",
    })
    // Only the positioner passed as a child renders.
    await expect(
      document.querySelectorAll('[data-slot="navigation-menu-positioner"]')
    ).toHaveLength(1)
    await expect(
      screen.queryByRole("navigation", { name: "Navigation links" })
    ).toBeNull()
    const positioner = popup.closest<HTMLElement>(
      '[data-slot="navigation-menu-positioner"]'
    )!
    await waitFor(() =>
      expect(
        positioner.getBoundingClientRect().top -
          trigger.getBoundingClientRect().bottom
      ).toBeCloseTo(16, 0)
    )
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(popup).not.toBeInTheDocument())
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
    <NavigationMenu
      className="w-28"
      aria-label="พื้นที่ทำงาน"
      orientation="vertical"
      positioner={{ popupLabel: "ลิงก์การนำทาง" }}
    >
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>การตั้งค่า</NavigationMenuTrigger>
          <NavigationMenuContent className="w-40 min-w-0">
            <NavigationMenuLink href="#preferences">
              CustomerNotificationPreferencesWithoutSpaces
            </NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "การตั้งค่า" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    const popup = await screen.findByRole("navigation", { name: "ลิงก์การนำทาง" })
    const link = within(popup).getByRole("link")
    await userEvent.tab()
    await expect(link).toHaveFocus()
    const content = link.parentElement!
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(popup).borderTopWidth).toBe(
      getComputedStyle(html).getPropertyValue("--surface-border-width").trim()
    )
    await expect(getComputedStyle(popup).boxShadow).not.toBe("none")
    const positioner = popup.closest<HTMLElement>(
      "[data-slot=navigation-menu-positioner]"
    )!
    await expect(positioner).toHaveAttribute("data-side", "inline-end")
    await expect(getComputedStyle(positioner, "::before").width).toBe("8px")
    await expect(content.offsetWidth).toBe(160)
    await expect(content.scrollWidth).toBe(content.clientWidth)
    await userEvent.keyboard("{Escape}")
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
