import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { useRef, useState } from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerPortal,
  DrawerSwipeHandle,
  DrawerTitle,
  DrawerTrigger,
} from "@athene-x/ui/components/drawer"
import { Input } from "@athene-x/ui/components/input"

import {
  expectClosed,
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Drawer",
  component: Drawer,
} satisfies Meta<typeof Drawer>

export default meta
type Story = StoryObj<typeof meta>

// One drawer at most is open at a time: an open modal drawer hides the rest of
// the page from axe, a second one included.

/** Waits for the slide-in to start and finish, to measure after it. */
async function opened(panel: HTMLElement) {
  await waitFor(() => expect(panel).not.toHaveAttribute("data-starting-style"))
  await Promise.all(
    panel
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished)
  )
}

async function findDrawer(name: string): Promise<HTMLElement> {
  const panel = await screen.findByRole("dialog", { name })
  await opened(panel)
  return panel
}

/**
 * Whether `element` is what a pointer meets at its centre and near the middle
 * of each edge (a round button has no corners to meet).
 */
function onTop(element: Element) {
  const { left, right, top, bottom } = element.getBoundingClientRect()
  const x = (left + right) / 2
  const y = (top + bottom) / 2
  return [
    [x, y],
    [left + 4, y],
    [right - 4, y],
    [x, top + 4],
    [x, bottom - 4],
  ].every(([px, py]) => element.contains(document.elementFromPoint(px!, py!)))
}

/**
 * Hidden buttons that `play` clicks to drive one open drawer through several
 * cases; nobody sees or presses them.
 */
function Driver({
  count,
  onCase,
}: {
  count: number
  onCase: (index: number) => void
}) {
  return (
    <div hidden>
      {Array.from({ length: count }, (_, index) => (
        <button
          key={index}
          type="button"
          data-testid={`case-${index}`}
          onClick={() => onCase(index)}
        >
          {index}
        </button>
      ))}
    </div>
  )
}

export const Keyboard: Story = {
  render: () => (
    <Drawer showSwipeHandle>
      <DrawerTrigger render={<Button />}>Edit workspace</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Workspace details</DrawerTitle>
          <DrawerDescription>
            Changes apply to all workspace members.
          </DrawerDescription>
        </DrawerHeader>
        <Input aria-label="Workspace name" defaultValue="Acme" />
        <DrawerFooter>
          <DrawerClose render={<Button variant="outline" />}>Done</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Edit workspace" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    const panel = await findDrawer("Workspace details")
    await expect(panel).toHaveAccessibleDescription(
      "Changes apply to all workspace members."
    )
    await waitFor(() => expect(panel).toHaveFocus())
    await userEvent.tab()
    await expect(within(panel).getByRole("textbox")).toHaveFocus()
    const grip = panel.querySelector('[data-slot="drawer-swipe-handle"]')!
    await expect(grip).toHaveAttribute("aria-hidden", "true")
    await userEvent.keyboard("{Escape}")
    await expectClosed()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await userEvent.click(await screen.findByRole("button", { name: "Done" }))
    await expectClosed()
  }),
}

export const SnapPoints: Story = {
  render: function Example() {
    const [snap, setSnap] = useState<"240px" | "400px">("240px")
    return (
      <Drawer showSwipeHandle snapPoints={["240px", "400px"]} snapPoint={snap}>
        <DrawerTrigger render={<Button />}>Preview</DrawerTrigger>
        <DrawerContent spacing="sm" showCloseButton>
          <DrawerHeader>
            <DrawerTitle>Report preview</DrawerTitle>
          </DrawerHeader>
          <Button className="self-start" onClick={() => setSnap("400px")}>
            Expand preview
          </Button>
        </DrawerContent>
      </Drawer>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Preview" }))
    const panel = await findDrawer("Report preview")
    const height = () => window.innerHeight - panel.getBoundingClientRect().top
    await waitFor(() => expect(height()).toBeCloseTo(240, 0))
    await expect(
      onTop(within(panel).getByRole("button", { name: "Close" }))
    ).toBe(true)
    await userEvent.click(
      within(panel).getByRole("button", { name: "Expand preview" })
    )
    await waitFor(() => expect(height()).toBeCloseTo(400, 0))
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  }),
}

const outsideAction = fn()

export const NonModal: Story = {
  beforeEach: () => outsideAction.mockClear(),
  render: () => (
    <div className="flex gap-2">
      <Drawer modal={false} swipeDirection="up" disablePointerDismissal>
        <DrawerTrigger render={<Button />}>Show status</DrawerTrigger>
        <DrawerContent showCloseButton>
          <DrawerHeader>
            <DrawerTitle>Sync status</DrawerTitle>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>
      <Button className="fixed inset-x-4 bottom-4" onClick={outsideAction}>
        Outside action
      </Button>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show status" }))
    const panel = await findDrawer("Sync status")
    await expect(
      document.querySelector('[data-slot="drawer-overlay"]')
    ).toBeNull()
    await waitFor(() => expect(panel.getBoundingClientRect().top).toBe(0))
    const outside = canvas.getByRole("button", { name: "Outside action" })
    await expect(onTop(outside)).toBe(true)
    await userEvent.click(outside)
    await expect(outsideAction).toHaveBeenCalledTimes(1)
    await expect(panel).toBeInTheDocument()
    await userEvent.click(within(panel).getByRole("button", { name: "Close" }))
    await expectClosed()
  }),
}

const openChange = fn()

export const Controlled: Story = {
  beforeEach: () => openChange.mockClear(),
  render: function Example() {
    const [open, setOpen] = useState(false)
    return (
      <div>
        <Button onClick={() => setOpen(true)}>Open filters</Button>
        <Drawer
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            openChange(next)
          }}
        >
          <DrawerContent aria-label="Filters">
            <DrawerFooter>
              <DrawerClose render={<Button />}>Apply</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const opener = canvas.getByRole("button", { name: "Open filters" })
    await userEvent.click(opener)
    const panel = await findDrawer("Filters")
    await expect(panel).toHaveAttribute("data-slot", "drawer-popup")
    // No props of ours: no X and no attribute of ours.
    await expect(panel).not.toHaveAttribute("data-spacing")
    await expect(panel.querySelector("[data-corner-close]")).toBeNull()
    await expect(
      within(panel).queryByRole("button", { name: "Close" })
    ).toBeNull()
    await expect(openChange).not.toHaveBeenCalled()
    await userEvent.click(within(panel).getByRole("button", { name: "Apply" }))
    await expect(openChange).toHaveBeenCalledTimes(1)
    await expect(openChange).toHaveBeenLastCalledWith(false)
    await expectClosed()
    await userEvent.click(opener)
    await findDrawer("Filters")
    await userEvent.keyboard("{Escape}")
    await expectClosed()
    await expect(openChange).toHaveBeenCalledTimes(2)
  }),
}

function KeepMountedExample() {
  const host = useRef<HTMLDivElement>(null)
  return (
    <>
      {/* Before the drawer: a kept portal reads the ref as it mounts. */}
      <div ref={host} data-testid="host" />
      <Drawer>
        <DrawerTrigger render={<Button />}>Open help</DrawerTrigger>
        <DrawerContent
          keepMounted
          container={host}
          showCloseButton
          closeLabel="Close help"
        >
          <DrawerHeader>
            <DrawerTitle>Help</DrawerTitle>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>
      <Button
        variant="outline"
        className="fixed start-4 bottom-4"
        onClick={outsideAction}
      >
        Outside action
      </Button>
    </>
  )
}

// `keepMounted` keeps the closed drawer in the page, out of sight and out of
// the pointer's way; `container` puts it where it is told.
export const KeepMounted: Story = {
  beforeEach: () => outsideAction.mockClear(),
  render: () => <KeepMountedExample />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const host = canvas.getByTestId("host")
    const title = await waitFor(() => within(host).getByText("Help"))
    const outside = canvas.getByRole("button", { name: "Outside action" })
    const reachable = async () => {
      await waitFor(() => expect(title).not.toBeVisible())
      await expect(onTop(outside)).toBe(true)
    }
    await reachable()
    await userEvent.click(canvas.getByRole("button", { name: "Open help" }))
    const panel = await findDrawer("Help")
    await expect(host).toContainElement(panel)
    // The open drawer's overlay covers the page: the check above can fail.
    await expect(onTop(outside)).toBe(false)
    await userEvent.click(
      within(panel).getByRole("button", { name: "Close help" })
    )
    await expectClosed()
    await reachable()
    await userEvent.click(outside)
    await expect(outsideAction).toHaveBeenCalledTimes(1)
  }),
}

const directions = ["down", "up", "left", "right"] as const

const closeCases = directions.flatMap((direction) =>
  (["ltr", "rtl"] as const).map((dir) => ({ direction, dir }))
)

function CloseCases() {
  const [index, setIndex] = useState(0)
  return (
    <>
      <Driver count={closeCases.length} onCase={setIndex} />
      {closeCases.map(({ direction, dir }, caseIndex) => (
        <Drawer
          key={caseIndex}
          open={caseIndex === index}
          swipeDirection={direction}
          showSwipeHandle
        >
          <DrawerContent
            data-testid={`${direction}-${dir}`}
            dir={dir}
            showCloseButton
          >
            <DrawerHeader>
              <DrawerTitle>Workspace</DrawerTitle>
            </DrawerHeader>
          </DrawerContent>
        </Drawer>
      ))}
    </>
  )
}

// Runs in every style: the built-in X sits in the top corner at the end of the
// line, inside the drawer and clear of the swipe handle on every side.
export const CloseButtonInEveryStyle: Story = {
  render: () => <CloseCases />,
  play: async ({ canvas }) => {
    for (const [index, { direction, dir }] of closeCases.entries()) {
      if (index > 0) canvas.getByTestId(`case-${index}`).click()
      const panel = await waitFor(() =>
        screen.getByTestId(`${direction}-${dir}`)
      )
      await opened(panel)
      const close = within(panel).getByRole("button", { name: "Close" })
      await expect(close).toHaveAttribute("data-slot", "drawer-close")
      await expect(close).toHaveAttribute("data-corner-close", "")
      const label = `${direction} ${dir}`
      await waitFor(() => expect(onTop(close), label).toBe(true))
      const box = close.getBoundingClientRect()
      const bounds = panel.getBoundingClientRect()
      const fromTop = box.top - bounds.top
      const fromEnd =
        dir === "rtl" ? box.left - bounds.left : bounds.right - box.right
      // The style's offset (top-3 or top-4), plus the popup's border.
      for (const offset of [fromTop, fromEnd]) {
        await expect(offset, label).toBeGreaterThanOrEqual(12)
        await expect(offset, label).toBeLessThanOrEqual(18)
      }
    }
  },
}

// Upstream's Drawer, DrawerContent and the parts it renders, with the context, copied from its
// drawer.tsx (scripts/replicas.test.ts keeps the copy equal), to compare with.
type DrawerContextProps = {
  hasSnapPoints: boolean
  modal: DrawerPrimitive.Root.Props["modal"]
  showSwipeHandle: boolean
  swipeDirection: NonNullable<DrawerPrimitive.Root.Props["swipeDirection"]>
}

// Stands in for upstream's private hook, reading the copy's context. Outside
// the copy: a renamed `upstreamUseDrawer` would not be a hook's name.
function useDrawer() {
  return React.useContext(UpstreamDrawerContext)!
}

// upstream-replica: drawer DrawerContext Drawer DrawerPortal DrawerOverlay DrawerSwipeHandle DrawerContent
const UpstreamDrawerContext = React.createContext<DrawerContextProps | null>(
  null
)

function UpstreamDrawer({
  modal = true,
  showSwipeHandle = false,
  snapPoints,
  swipeDirection = "down",
  ...props
}: DrawerPrimitive.Root.Props & {
  showSwipeHandle?: boolean
}) {
  const hasSnapPoints = snapPoints != null && snapPoints.length > 0
  const contextValue = React.useMemo(
    () => ({ hasSnapPoints, modal, showSwipeHandle, swipeDirection }),
    [hasSnapPoints, modal, showSwipeHandle, swipeDirection]
  )

  return (
    <UpstreamDrawerContext.Provider value={contextValue}>
      <DrawerPrimitive.Root
        data-slot="drawer"
        modal={modal}
        snapPoints={snapPoints}
        swipeDirection={swipeDirection}
        {...props}
      />
    </UpstreamDrawerContext.Provider>
  )
}

function UpstreamDrawerPortal({ ...props }: DrawerPrimitive.Portal.Props) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />
}

function UpstreamDrawerOverlay({
  className,
  ...props
}: DrawerPrimitive.Backdrop.Props) {
  return (
    <DrawerPrimitive.Backdrop
      data-slot="drawer-overlay"
      className={cn(
        "cn-drawer-overlay fixed inset-0 z-50 min-h-dvh opacity-[max(var(--drawer-overlay-min-opacity,0),calc(1-var(--drawer-swipe-progress)))] transition-opacity duration-450 ease-[cubic-bezier(0.32,0.72,0,1)] select-none data-ending-style:pointer-events-none data-ending-style:opacity-0 data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-snap-points:[--drawer-overlay-min-opacity:0.5] data-starting-style:opacity-0 data-swiping:duration-0 supports-[-webkit-touch-callout:none]:absolute",
        className
      )}
      {...props}
    />
  )
}

function UpstreamDrawerSwipeHandle({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-swipe-handle"
      aria-hidden="true"
      className={cn(
        "cn-drawer-swipe-handle relative z-10 flex shrink-0 cursor-grab transition-opacity duration-200 group-data-nested-drawer-open/drawer-popup:opacity-0 group-data-nested-drawer-swiping/drawer-popup:opacity-100 group-data-[swipe-direction=left]/drawer-popup:order-last group-data-[swipe-direction=up]/drawer-popup:order-last active:cursor-grabbing",
        className
      )}
      {...props}
    />
  )
}

function UpstreamDrawerContent({
  className,
  children,
  ...props
}: DrawerPrimitive.Popup.Props) {
  const { hasSnapPoints, modal, showSwipeHandle, swipeDirection } = useDrawer()
  const swipeAxis =
    swipeDirection === "down" || swipeDirection === "up" ? "y" : "x"

  return (
    <UpstreamDrawerPortal data-slot="drawer-portal">
      {modal === true && (
        <UpstreamDrawerOverlay
          data-snap-points={hasSnapPoints ? "" : undefined}
        />
      )}
      <DrawerPrimitive.Viewport
        data-slot="drawer-viewport"
        data-modal={modal}
        className="pointer-events-none fixed inset-0 z-50 select-none data-[modal=true]:pointer-events-auto"
      >
        <DrawerPrimitive.Popup
          data-slot="drawer-popup"
          data-swipe-axis={swipeAxis}
          data-snap-points={hasSnapPoints ? "" : undefined}
          className={cn(
            // Base.
            "cn-drawer-popup group/drawer-popup pointer-events-auto fixed z-50 m-(--drawer-inset,0px) flex h-(--drawer-content-height) max-h-(--drawer-content-max-height,none) min-h-0 w-(--drawer-content-width,auto) transform-[translate3d(var(--translate-x,0px),var(--translate-y,0px),0)_scale(var(--stack-scale))] flex-col transition-[transform,height,opacity,filter] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform outline-none select-none [interpolate-size:allow-keywords]",
            // Nested.
            "data-nested-drawer-open:overflow-hidden data-nested-drawer-open:brightness-95",
            // Bleed.
            "after:pointer-events-none after:absolute after:bg-(--drawer-bleed-background,var(--color-popover)) data-[swipe-axis=x]:after:inset-y-0 data-[swipe-axis=x]:after:w-(--bleed) data-[swipe-axis=y]:after:inset-x-0 data-[swipe-axis=y]:after:h-(--bleed) data-[swipe-direction=down]:after:top-full data-[swipe-direction=left]:after:right-full data-[swipe-direction=right]:after:left-full data-[swipe-direction=up]:after:bottom-full",
            // Sizing.
            "[--drawer-content-height:var(--drawer-height,auto)] data-[swipe-axis=x]:[--drawer-content-width:75%] data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-6rem)] data-[swipe-axis=y]:data-snap-points:[--drawer-content-height:100dvh] data-[swipe-axis=x]:sm:[--drawer-content-width:24rem]",
            // Stack.
            "[--bleed:3rem] [--peek:1rem] [--stack-height:var(--drawer-frontmost-height,var(--drawer-height,0px))] [--stack-peek-offset:max(0px,calc((var(--nested-drawers)-var(--stack-progress))*var(--peek)))] [--stack-progress:clamp(0,var(--drawer-swipe-progress),1)] [--stack-scale-base:max(0,calc(1-(var(--nested-drawers)*var(--stack-step))))] [--stack-scale:clamp(0,calc(var(--stack-scale-base)+(var(--stack-step)*var(--stack-progress))),1)] [--stack-shrink:calc(1-var(--stack-scale))] [--stack-step:0.05]",
            // Transitions.
            "data-ending-style:transform-(--closed-transform) data-ending-style:opacity-[0.9999] data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-nested-drawer-swiping:duration-0 data-ending-style:data-nested-drawer-swiping:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-starting-style:transform-(--closed-transform) data-swiping:duration-0 data-ending-style:data-swiping:duration-[calc(var(--drawer-swipe-strength)*400ms)]",
            // Axis: y.
            "data-[swipe-axis=y]:inset-x-0 data-[swipe-axis=y]:data-nested-drawer-open:h-(--stack-height)",
            // Axis: x.
            "data-[swipe-axis=x]:inset-y-0 data-[swipe-axis=x]:flex-row",
            // Direction: down.
            "data-[swipe-direction=down]:bottom-0 data-[swipe-direction=down]:origin-bottom data-[swipe-direction=down]:[--closed-transform:translate3d(0,calc(100%+var(--drawer-inset,0px)+2px),0)] data-[swipe-direction=down]:[--translate-y:calc(var(--drawer-snap-point-offset,0px)+var(--drawer-swipe-movement-y)-var(--stack-peek-offset)-(var(--stack-shrink)*var(--stack-height)))]",
            // Direction: up.
            "data-[swipe-direction=up]:top-0 data-[swipe-direction=up]:origin-top data-[swipe-direction=up]:[--closed-transform:translate3d(0,calc(-100%-var(--drawer-inset,0px)-2px),0)] data-[swipe-direction=up]:[--translate-y:calc(var(--drawer-snap-point-offset,0px)+var(--drawer-swipe-movement-y)+var(--stack-peek-offset)+(var(--stack-shrink)*var(--stack-height)))]",
            // Direction: left.
            "data-[swipe-direction=left]:left-0 data-[swipe-direction=left]:origin-left data-[swipe-direction=left]:[--closed-transform:translate3d(calc(-100%-var(--drawer-inset,0px)-2px),0,0)] data-[swipe-direction=left]:[--translate-x:calc(var(--drawer-swipe-movement-x)+var(--stack-peek-offset)+(var(--stack-shrink)*100%))]",
            // Direction: right.
            "data-[swipe-direction=right]:right-0 data-[swipe-direction=right]:origin-right data-[swipe-direction=right]:[--closed-transform:translate3d(calc(100%+var(--drawer-inset,0px)+2px),0,0)] data-[swipe-direction=right]:[--translate-x:calc(var(--drawer-swipe-movement-x)-var(--stack-peek-offset)-(var(--stack-shrink)*100%))]",
            className
          )}
          {...props}
        >
          {showSwipeHandle && <UpstreamDrawerSwipeHandle />}
          <DrawerPrimitive.Content
            data-slot="drawer-content"
            className={cn(
              "cn-drawer-content-base flex min-h-0 flex-1 flex-col overflow-hidden overscroll-contain rounded-[inherit] transition-opacity duration-300 ease-[cubic-bezier(0.45,1.005,0,1.005)] select-text group-data-nested-drawer-open/drawer-popup:opacity-0 group-data-nested-drawer-swiping/drawer-popup:opacity-100 group-data-swiping/drawer-popup:select-none"
            )}
          >
            {children}
          </DrawerPrimitive.Content>
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </UpstreamDrawerPortal>
  )
}
// end upstream-replica

function ProfileParts() {
  return (
    <>
      <DrawerHeader>
        <DrawerTitle>Edit profile</DrawerTitle>
        <DrawerDescription>
          Make changes to your profile here.
        </DrawerDescription>
      </DrawerHeader>
      <div className="px-4">
        <Input aria-label="Name" defaultValue="Jane Cooper" />
      </div>
      <DrawerFooter>
        <Button>Save changes</Button>
        <DrawerClose render={<Button variant="outline" />}>Cancel</DrawerClose>
      </DrawerFooter>
    </>
  )
}

const upstreamCases = directions.flatMap((direction) =>
  (["ours", "upstream"] as const).map((which) => ({ direction, which }))
)

function OursAndUpstream() {
  const [index, setIndex] = useState(0)
  return (
    <>
      <Driver count={upstreamCases.length} onCase={setIndex} />
      {upstreamCases.map(({ direction, which }, caseIndex) => {
        const Root = which === "ours" ? Drawer : UpstreamDrawer
        const Content = which === "ours" ? DrawerContent : UpstreamDrawerContent
        return (
          <Root
            key={caseIndex}
            open={caseIndex === index}
            swipeDirection={direction}
            showSwipeHandle
          >
            <Content data-testid={`${which}-${direction}`}>
              <ProfileParts />
            </Content>
          </Root>
        )
      })}
    </>
  )
}

/** Waits for the first focus inside the drawer and the transitions it starts. */
async function focused(panel: HTMLElement) {
  await waitFor(() =>
    expect(panel).toContainElement(document.activeElement as HTMLElement)
  )
  await opened(panel)
}

// Runs in every style, on every side. With upstream's props only, the open
// drawer renders as upstream's: the same attributes, and the same computed
// style and box for the viewport and everything inside it.
export const DrawerMatchesUpstream: Story = {
  render: () => <OursAndUpstream />,
  play: async ({ canvas }) => {
    for (const [index, { direction, which }] of upstreamCases.entries()) {
      if (which === "upstream") continue
      if (index > 0) canvas.getByTestId(`case-${index}`).click()
      const ours = await waitFor(() => screen.getByTestId(`ours-${direction}`))
      await focused(ours)
      const names = ours.getAttributeNames()
      const style = snapshot(ours.parentElement!)
      canvas.getByTestId(`case-${index + 1}`).click()
      const upstream = await waitFor(() =>
        screen.getByTestId(`upstream-${direction}`)
      )
      await focused(upstream)
      await expect(new Set(names)).toEqual(
        new Set(upstream.getAttributeNames())
      )
      await expectSameSnapshot(style, snapshot(upstream.parentElement!))
    }
  },
}

const spacedCases = [
  "replica",
  "default",
  "sm",
  "caller",
  "part",
  "explicit",
] as const

function SpacedCases() {
  const [index, setIndex] = useState(0)
  const id = spacedCases[index]!
  const Root = id === "replica" ? UpstreamDrawer : Drawer
  const Content = id === "replica" ? UpstreamDrawerContent : DrawerContent
  return (
    <>
      <Driver count={spacedCases.length} onCase={setIndex} />
      <Root key={id} defaultOpen>
        <Content
          data-testid={id}
          {...((id === "sm" || id === "caller" || id === "part") && {
            spacing: "sm",
          })}
          {...(id === "explicit" && { spacing: "default" })}
          className={cn(
            id === "caller" &&
              "**:data-[slot=drawer-footer]:p-10 **:data-[slot=drawer-header]:p-10"
          )}
        >
          <DrawerHeader className={id === "part" ? "p-10" : undefined}>
            <DrawerTitle>Edit profile</DrawerTitle>
          </DrawerHeader>
          <DrawerFooter className={id === "part" ? "p-10" : undefined}>
            <DrawerClose render={<Button variant="outline" />}>
              Done
            </DrawerClose>
          </DrawerFooter>
        </Content>
      </Root>
    </>
  )
}

// Runs in every style (plan M2c, decision C1): `spacing="sm"` puts the header
// and footer one step under upstream's padding (p-4 to p-3), keeping the
// header's bottom and the footer's top at none; without it they are
// upstream's. A class on the content wins over the rule; a class on a part
// loses to it, as the rule reaches the parts from the content.
export const DrawerSpacingInEveryStyle: Story = {
  render: () => <SpacedCases />,
  play: async ({ canvas }) => {
    const paddings = async (index: number) => {
      if (index > 0) canvas.getByTestId(`case-${index}`).click()
      const panel = await waitFor(() => screen.getByTestId(spacedCases[index]!))
      await opened(panel)
      const part = (slot: string) => {
        const style = getComputedStyle(
          panel.querySelector(`[data-slot=${slot}]`)!
        )
        return [
          style.paddingTop,
          style.paddingRight,
          style.paddingBottom,
          style.paddingLeft,
        ]
      }
      return {
        panel,
        header: part("drawer-header"),
        footer: part("drawer-footer"),
      }
    }
    const header = (value: string) => [value, value, "0px", value]
    const footer = (value: string) => ["0px", value, value, value]
    const all = (value: string) => [value, value, value, value]

    for (const index of [0, 1]) {
      const upstream = await paddings(index)
      await expect(upstream.header).toEqual(header("16px"))
      await expect(upstream.footer).toEqual(footer("16px"))
      await expect(upstream.panel).not.toHaveAttribute("data-spacing")
    }

    const small = await paddings(2)
    await expect(small.header).toEqual(header("12px"))
    await expect(small.footer).toEqual(footer("12px"))
    await expect(small.panel).toHaveAttribute("data-spacing", "sm")

    const caller = await paddings(3)
    await expect(caller.header).toEqual(all("40px"))
    await expect(caller.footer).toEqual(all("40px"))

    const part = await paddings(4)
    await expect(part.header).toEqual(header("12px"))
    await expect(part.footer).toEqual(footer("12px"))

    // `spacing="default"` is upstream's padding; only the attribute differs.
    const explicit = await paddings(5)
    await expect(explicit.header).toEqual(header("16px"))
    await expect(explicit.footer).toEqual(footer("16px"))
    await expect(explicit.panel).toHaveAttribute("data-spacing", "default")
  },
}

type Member = { name: string }

const member = DrawerPrimitive.createHandle<Member>()

// `Drawer<Payload>` and `DrawerTrigger<Payload>` carry the payload's type from
// the trigger to the drawer's render function.
export const Payload: Story = {
  render: () => (
    <>
      <DrawerTrigger<Member>
        handle={member}
        payload={{ name: "Ava" }}
        render={<Button />}
      >
        Show member
      </DrawerTrigger>
      <Drawer<Member> handle={member}>
        {({ payload }) => (
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>{payload?.name}</DrawerTitle>
            </DrawerHeader>
          </DrawerContent>
        )}
      </Drawer>
    </>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show member" }))
    await findDrawer("Ava")
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  }),
}

export const Matrix: Story = {
  render: () => (
    <Drawer defaultOpen showSwipeHandle>
      <DrawerTrigger render={<Button variant="outline" />}>
        Edit profile
      </DrawerTrigger>
      <DrawerContent spacing="sm" showCloseButton closeLabel="Close profile">
        <DrawerHeader>
          <DrawerTitle>Edit profile</DrawerTitle>
          <DrawerDescription>
            Make changes to your profile here.
          </DrawerDescription>
        </DrawerHeader>
        <div className="px-3">
          <Input aria-label="Name" defaultValue="Jane Cooper" />
        </div>
        <DrawerFooter>
          <Button>Save changes</Button>
          <DrawerClose render={<Button variant="outline" />}>
            Cancel
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  ),
  // Not a reference play: axe checks the open drawer in every style, after
  // this has seen it slide in.
  play: async () => {
    await findDrawer("Edit profile")
  },
}

export const MatrixDark: Story = inDark(Matrix)
