import { expect, test } from "vitest"
import { userEvent } from "vitest/browser"

import {
  Sidebar,
  SidebarContent,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@athene-x/ui/components/sidebar"

import { render } from "../internal/test"

// Sidebar is a wrapper: its widths show in sidebar.examples.tsx. This test
// keeps the a11y fix we add that no example can show: the trigger says what
// it opens and whether it is open, a collapsed offcanvas panel leaves the tab
// order, and the rail, kept outside it, still brings it back. Edge cases the
// stories had were cut with the owner's scope (recipe section I).

test("the trigger reports the panel's state, a collapsed offcanvas panel is inert and the rail reopens it", async () => {
  const { canvas } = await render(
    // The transform keeps the fixed panel inside this box.
    <div className="relative h-80 transform-gpu">
      <SidebarProvider cookieName={false} className="min-h-0">
        <Sidebar>
          <SidebarContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton>Settings</SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarContent>
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="p-4">
          <SidebarTrigger />
        </SidebarInset>
      </SidebarProvider>
    </div>
  )
  const root = document.querySelector("[data-slot=sidebar]")!
  const panel = document.querySelector("[data-slot=sidebar-container]")!
  const inner = document.querySelector("[data-slot=sidebar-inner]")!
  const trigger = document.querySelector<HTMLElement>(
    "[data-slot=sidebar-trigger]"
  )!
  const settings = canvas.getByRole("button", { name: "Settings" })
  const rail = document.querySelector<HTMLElement>("[data-slot=sidebar-rail]")!

  await expect(panel.id).not.toBe("")
  await expect(trigger).toHaveAttribute("aria-controls", panel.id)
  await expect(trigger).toHaveAttribute("aria-expanded", "true")
  await expect(inner).not.toHaveAttribute("inert")

  await userEvent.click(trigger)
  await expect(root).toHaveAttribute("data-state", "collapsed")
  await expect(trigger).toHaveAttribute("aria-expanded", "false")
  await expect(inner).toHaveAttribute("inert")
  settings.focus()
  await expect(settings).not.toHaveFocus()
  // The rail is not inside the inert part: a pointer can bring the panel back.
  await expect(rail.closest("[inert]")).toBeNull()

  await userEvent.click(rail)
  await expect(root).toHaveAttribute("data-state", "expanded")
  await expect(trigger).toHaveAttribute("aria-expanded", "true")
  await expect(inner).not.toHaveAttribute("inert")
  // The control for the check above: expanded, the same button takes focus.
  settings.focus()
  await expect(settings).toHaveFocus()
})
