import { NavigationMenu as NavigationMenuPrimitive } from "@base-ui/react/navigation-menu"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import { useState } from "react"
import type * as React from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPositioner,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@athene-x/ui/components/navigation-menu"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Navigation Menu",
  component: NavigationMenu,
} satisfies Meta<typeof NavigationMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Keyboard: Story = {
  render: () => (
    <NavigationMenu
      aria-label="Workspace"
      positioner={{ popupLabel: "Navigation links" }}
    >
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
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Customers" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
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
  }),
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
  play: referencePlay(async ({ canvas }) => {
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
    // No `popupLabel`: the popup is upstream's unnamed landmark.
    const popup = second.closest("nav")!
    await expect(popup).not.toHaveAttribute("aria-label")
    await waitFor(() =>
      expect(popup.getBoundingClientRect().width).toBeGreaterThan(100)
    )
    await userEvent.unhover(reports)
    await waitFor(() => expect(second).not.toBeInTheDocument())
  }),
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
      positioner={{ popupLabel: "Navigation links" }}
      onValueChange={(value) => valueChange(value)}
    >
      <NavigationMenuList>
        <NavigationMenuItem value="plans">
          <NavigationMenuTrigger>Plans</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="#compare" onClick={stayOnPage}>
              Compare plans
            </NavigationMenuLink>
            <NavigationMenuLink
              href="#pricing"
              closeOnClick
              onClick={stayOnPage}
            >
              Pricing
            </NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  ),
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Plans" })
    await expect(trigger).toHaveAttribute(
      "data-slot",
      "navigation-menu-trigger"
    )
    await expect(trigger.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true"
    )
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
  }),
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
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Account" })
    await userEvent.click(trigger)
    const popup = await screen.findByRole("navigation", {
      name: "Account links",
    })
    // Only the positioner passed as a child renders.
    await expect(document.querySelectorAll("body nav")).toHaveLength(2)
    const positioner = popup.parentElement!
    await waitFor(() =>
      expect(
        positioner.getBoundingClientRect().top -
          trigger.getBoundingClientRect().bottom
      ).toBeCloseTo(16, 0)
    )
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(popup).not.toBeInTheDocument())
  }),
}

/**
 * `orientation` is Base UI's: upstream styles nothing for it, so the column and
 * the side are the caller's. `container` takes the portal and
 * `collisionPadding` keeps the popup off the edge.
 */
export const VerticalInContainer: Story = {
  render: function Example() {
    const [container, setContainer] = useState<HTMLDivElement | null>(null)
    return (
      <div className="flex h-64 items-start gap-4">
        <NavigationMenu
          className="items-start"
          aria-label="Settings menu"
          orientation="vertical"
          positioner={{
            side: "inline-end",
            popupLabel: "Settings links",
            container,
            collisionPadding: 24,
          }}
        >
          <NavigationMenuList className="flex-col">
            <NavigationMenuItem>
              <NavigationMenuTrigger>Settings</NavigationMenuTrigger>
              <NavigationMenuContent>
                <NavigationMenuLink href="#preferences">
                  Preferences
                </NavigationMenuLink>
              </NavigationMenuContent>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
        <div ref={setContainer} data-testid="container" />
      </div>
    )
  },
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Settings" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    const popup = await screen.findByRole("navigation", {
      name: "Settings links",
    })
    await expect(canvas.getByTestId("container")).toContainElement(popup)
    const positioner = popup.parentElement!
    await expect(positioner).toHaveAttribute("data-side", "inline-end")
    // The trigger is near the left and top edges: the popup keeps 24px off.
    await waitFor(() =>
      expect(positioner.getBoundingClientRect().top).toBeGreaterThanOrEqual(23)
    )
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(popup).not.toBeInTheDocument())
  }),
}

// Upstream's navigation menu, copied from its navigation-menu.tsx
// (scripts/replicas.test.ts keeps the copy equal), to compare with.
// upstream-replica: navigation-menu NavigationMenu NavigationMenuList NavigationMenuItem navigationMenuTriggerStyle NavigationMenuTrigger NavigationMenuContent NavigationMenuPositioner NavigationMenuLink NavigationMenuIndicator
function UpstreamNavigationMenu({
  align = "start",
  className,
  children,
  ...props
}: NavigationMenuPrimitive.Root.Props &
  Pick<NavigationMenuPrimitive.Positioner.Props, "align">) {
  return (
    <NavigationMenuPrimitive.Root
      data-slot="navigation-menu"
      className={cn(
        "cn-navigation-menu group/navigation-menu relative flex max-w-max flex-1 items-center justify-center",
        className
      )}
      {...props}
    >
      {children}
      <UpstreamNavigationMenuPositioner align={align} />
    </NavigationMenuPrimitive.Root>
  )
}

function UpstreamNavigationMenuList({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof NavigationMenuPrimitive.List>) {
  return (
    <NavigationMenuPrimitive.List
      data-slot="navigation-menu-list"
      className={cn(
        "cn-navigation-menu-list group flex flex-1 list-none items-center justify-center",
        className
      )}
      {...props}
    />
  )
}

function UpstreamNavigationMenuItem({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof NavigationMenuPrimitive.Item>) {
  return (
    <NavigationMenuPrimitive.Item
      data-slot="navigation-menu-item"
      className={cn("cn-navigation-menu-item relative", className)}
      {...props}
    />
  )
}

const upstreamNavigationMenuTriggerStyle = cva(
  "cn-navigation-menu-trigger group/navigation-menu-trigger inline-flex h-9 w-max items-center justify-center outline-none disabled:pointer-events-none"
)

function UpstreamNavigationMenuTrigger({
  className,
  children,
  ...props
}: NavigationMenuPrimitive.Trigger.Props) {
  return (
    <NavigationMenuPrimitive.Trigger
      data-slot="navigation-menu-trigger"
      className={cn(upstreamNavigationMenuTriggerStyle(), "group", className)}
      {...props}
    >
      {children}{" "}
      <IconPlaceholder
        lucide="ChevronDownIcon"
        tabler="IconChevronDown"
        hugeicons="ArrowDown01Icon"
        phosphor="CaretDownIcon"
        remixicon="RiArrowDownSLine"
        className="cn-navigation-menu-trigger-icon"
        aria-hidden="true"
      />
    </NavigationMenuPrimitive.Trigger>
  )
}

function UpstreamNavigationMenuContent({
  className,
  ...props
}: NavigationMenuPrimitive.Content.Props) {
  return (
    <NavigationMenuPrimitive.Content
      data-slot="navigation-menu-content"
      className={cn(
        "cn-navigation-menu-content data-ending-style:data-activation-direction=left:translate-x-[50%] data-ending-style:data-activation-direction=right:translate-x-[-50%] data-starting-style:data-activation-direction=left:translate-x-[-50%] data-starting-style:data-activation-direction=right:translate-x-[50%] h-full w-auto transition-[opacity,transform,translate] duration-[0.35s] data-ending-style:opacity-0 data-starting-style:opacity-0 **:data-[slot=navigation-menu-link]:focus:ring-0 **:data-[slot=navigation-menu-link]:focus:outline-none",
        className
      )}
      {...props}
    />
  )
}

function UpstreamNavigationMenuPositioner({
  className,
  side = "bottom",
  sideOffset = 8,
  align = "start",
  alignOffset = 0,
  ...props
}: NavigationMenuPrimitive.Positioner.Props) {
  return (
    <NavigationMenuPrimitive.Portal>
      <NavigationMenuPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        className={cn(
          "cn-navigation-menu-positioner isolate z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom] duration-[0.35s] data-instant:transition-none",
          className
        )}
        {...props}
      >
        <NavigationMenuPrimitive.Popup className="cn-navigation-menu-popup data-[ending-style]:easing-[ease] xs:w-(--popup-width) relative h-(--popup-height) w-(--popup-width) origin-(--transform-origin) transition-[opacity,transform,width,height,scale,translate] duration-[0.35s] ease-[cubic-bezier(0.22,1,0.36,1)]">
          <NavigationMenuPrimitive.Viewport className="relative size-full overflow-hidden" />
        </NavigationMenuPrimitive.Popup>
      </NavigationMenuPrimitive.Positioner>
    </NavigationMenuPrimitive.Portal>
  )
}

function UpstreamNavigationMenuLink({
  className,
  ...props
}: NavigationMenuPrimitive.Link.Props) {
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      className={cn("cn-navigation-menu-link", className)}
      {...props}
    />
  )
}

function UpstreamNavigationMenuIndicator({
  className,
  ...props
}: React.ComponentPropsWithRef<typeof NavigationMenuPrimitive.Icon>) {
  return (
    <NavigationMenuPrimitive.Icon
      data-slot="navigation-menu-indicator"
      className={cn(
        "cn-navigation-menu-indicator top-full z-1 flex h-1.5 items-end justify-center overflow-hidden",
        className
      )}
      {...props}
    >
      <div className="cn-navigation-menu-indicator-arrow relative top-[60%] h-2 w-2 rotate-45" />
    </NavigationMenuPrimitive.Icon>
  )
}
// end upstream-replica

const ourParts = {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuTrigger,
  NavigationMenuContent,
  NavigationMenuLink,
  NavigationMenuIndicator,
  triggerStyle: navigationMenuTriggerStyle,
}
const upstreamParts: typeof ourParts = {
  NavigationMenu: UpstreamNavigationMenu,
  NavigationMenuList: UpstreamNavigationMenuList,
  NavigationMenuItem: UpstreamNavigationMenuItem,
  NavigationMenuTrigger: UpstreamNavigationMenuTrigger,
  NavigationMenuContent: UpstreamNavigationMenuContent,
  NavigationMenuLink: UpstreamNavigationMenuLink,
  NavigationMenuIndicator: UpstreamNavigationMenuIndicator,
  triggerStyle: upstreamNavigationMenuTriggerStyle,
}

function Menu({
  parts: p,
  side,
  open,
}: {
  parts: typeof ourParts
  side: string
  open?: boolean
}) {
  return (
    <div data-testid={side} className="w-96">
      <p.NavigationMenu
        aria-label={`${side} menu`}
        value={open ? "plans" : null}
      >
        <p.NavigationMenuList>
          <p.NavigationMenuItem value="plans">
            <p.NavigationMenuTrigger>Plans</p.NavigationMenuTrigger>
            <p.NavigationMenuIndicator />
            <p.NavigationMenuContent data-testid={`content-${side}`}>
              <p.NavigationMenuLink href="#compare" active className="w-48">
                Compare plans
              </p.NavigationMenuLink>
            </p.NavigationMenuContent>
          </p.NavigationMenuItem>
          <p.NavigationMenuItem>
            <p.NavigationMenuLink href="#docs" className={p.triggerStyle()}>
              Docs
            </p.NavigationMenuLink>
          </p.NavigationMenuItem>
        </p.NavigationMenuList>
      </p.NavigationMenu>
    </div>
  )
}

/** Each element's tag, class and attribute names, in document order. */
function shape(root: Element) {
  return [root, ...root.querySelectorAll("*")].map((element) => ({
    tag: element.tagName,
    className: element.getAttribute("class"),
    names: new Set(element.getAttributeNames()),
  }))
}

/** The positioner of an open popup, once its transitions have finished. */
async function openPositioner(side: string) {
  const content = await screen.findByTestId(`content-${side}`)
  const positioner = content.closest("nav")!.parentElement!
  await waitFor(async () => {
    const popup = content.closest("nav")!
    await expect(popup).not.toHaveAttribute("data-starting-style")
    // Base UI sizes the popup in pixels while it opens, then sets `auto`.
    await expect(
      getComputedStyle(popup).getPropertyValue("--popup-width")
    ).toBe("auto")
    await expect(positioner.getAnimations({ subtree: true })).toHaveLength(0)
  })
  return positioner
}

/** Where the positioner sits, measured from the trigger that opened it. */
function offset(side: string, positioner: HTMLElement) {
  const trigger = screen
    .getByTestId(side)
    .querySelector("[data-slot=navigation-menu-trigger]")!
    .getBoundingClientRect()
  const box = positioner.getBoundingClientRect()
  return [
    Math.round(box.top - trigger.bottom),
    Math.round(box.left - trigger.left),
  ]
}

/**
 * Runs in every style. With upstream's props only, the menu renders as
 * upstream's: the same elements, class and attribute names, computed style and
 * box, closed and with the popup open.
 */
export const NavigationMenuMatchesUpstream: Story = {
  render: function Example() {
    // Which menu shows: both closed at first, then each open on its own, in
    // the same place.
    const [which, setWhich] = useState<"closed" | "ours" | "upstream">("closed")
    return (
      <div className="h-64">
        <div hidden>
          {(["closed", "ours", "upstream"] as const).map((value) => (
            <button
              key={value}
              type="button"
              data-testid={`show-${value}`}
              onClick={() => setWhich(value)}
            >
              {value}
            </button>
          ))}
        </div>
        {which === "closed" && (
          <>
            <Menu parts={ourParts} side="ours" />
            <Menu parts={upstreamParts} side="upstream" />
          </>
        )}
        {which === "ours" && <Menu parts={ourParts} side="ours" open />}
        {which === "upstream" && (
          <Menu parts={upstreamParts} side="upstream" open />
        )}
      </div>
    )
  },
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("upstream")
    await expect(shape(ours)).toEqual(shape(theirs))
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))

    canvas.getByTestId("show-ours").click()
    const oursPopup = await openPositioner("ours")
    const oursShape = shape(oursPopup)
    const oursSnapshot = snapshot(oursPopup)
    const oursOffset = offset("ours", oursPopup)
    // Upstream's `sideOffset` 8 and `align` start.
    await expect(oursOffset).toEqual([8, 0])

    canvas.getByTestId("show-upstream").click()
    await waitFor(() => expect(screen.queryByTestId("content-ours")).toBeNull())
    const theirsPopup = await openPositioner("upstream")
    await expect(oursShape).toEqual(shape(theirsPopup))
    await expectSameSnapshot(oursSnapshot, snapshot(theirsPopup))
    await expect(offset("upstream", theirsPopup)).toEqual(oursOffset)
    canvas.getByTestId("show-closed").click()
    await waitFor(() =>
      expect(screen.queryByTestId("content-upstream")).toBeNull()
    )
  },
}

/**
 * The closed menu, horizontal and vertical. No popup is held open: Base UI's
 * focus guards around one are focusable and `aria-hidden`, which axe fails, so
 * every story closes its popup before it ends.
 */
export const Matrix: Story = {
  render: () => (
    <div className="flex items-start gap-8">
      {(["horizontal", "vertical"] as const).map((orientation) => (
        <NavigationMenu
          key={orientation}
          className="items-start"
          aria-label={`${orientation} menu`}
          orientation={orientation}
          positioner={false}
        >
          <NavigationMenuList
            className={orientation === "vertical" ? "flex-col" : undefined}
          >
            <NavigationMenuItem>
              <NavigationMenuTrigger>Plans</NavigationMenuTrigger>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuTrigger disabled>Reports</NavigationMenuTrigger>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink
                href="#docs"
                className={navigationMenuTriggerStyle()}
              >
                Docs
              </NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
