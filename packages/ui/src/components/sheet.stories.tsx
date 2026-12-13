import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import { useRef, useState } from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@athene-x/ui/components/sheet"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectClosed,
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Sheet",
  component: Sheet,
} satisfies Meta<typeof Sheet>

export default meta
type Story = StoryObj<typeof meta>

// One sheet at most is open at a time: an open modal sheet hides the rest of
// the page from axe, a second one included. Stories that open several cases
// switch them with hidden buttons, or close each before opening the next.

/** Waits until every animation and transition in `element` has finished. */
async function settle(element: HTMLElement) {
  await Promise.all(
    element
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished)
  )
}

async function findSheet(name?: string): Promise<HTMLElement> {
  const sheet = await screen.findByRole(
    "dialog",
    name === undefined ? {} : { name }
  )
  await opened(sheet)
  return sheet
}

/** Waits for the slide-in to start and finish, to measure after it. */
async function opened(sheet: HTMLElement) {
  await waitFor(() => expect(sheet).not.toHaveAttribute("data-starting-style"))
  await settle(sheet)
}

const px = (value: string) => Number.parseFloat(value)

/** The content's box inside its border. */
function innerBox(sheet: HTMLElement) {
  const box = sheet.getBoundingClientRect()
  const style = getComputedStyle(sheet)
  return {
    top: box.top + px(style.borderTopWidth),
    right: box.right - px(style.borderRightWidth),
    bottom: box.bottom - px(style.borderBottomWidth),
    left: box.left + px(style.borderLeftWidth),
  }
}

/**
 * Hidden buttons that `play` clicks to drive one open sheet through several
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
    <Sheet>
      <SheetTrigger render={<Button variant="outline" />}>
        Edit customer
      </SheetTrigger>
      <SheetContent showCloseButton={false}>
        <SheetHeader>
          <SheetTitle>Customer details</SheetTitle>
          <SheetDescription>Update the workspace contact.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <Input aria-label="Contact name" defaultValue="Ava" />
        </SheetBody>
        <SheetFooter>
          <SheetClose render={<Button variant="outline" />}>Done</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Edit customer" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    const sheet = await findSheet("Customer details")
    await expect(sheet).toHaveAccessibleDescription(
      "Update the workspace contact."
    )
    const input = within(sheet).getByRole("textbox")
    await waitFor(() => expect(input).toHaveFocus())
    await expect(sheet.getBoundingClientRect().right).toBe(window.innerWidth)
    await userEvent.keyboard("{Escape}")
    await expectClosed()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await userEvent.click(await screen.findByRole("button", { name: "Done" }))
    await expectClosed()
  }),
}

const spacingCases = ["default", "sm"] as const

function HiddenTitleCases() {
  const [index, setIndex] = useState(0)
  return (
    <>
      <Driver count={spacingCases.length} onCase={setIndex} />
      <Sheet defaultOpen>
        <SheetContent spacing={spacingCases[index]}>
          <SheetTitle className="sr-only">Filters</SheetTitle>
          <SheetBody>
            <p>
              Narrow the list of invoices down to the ones that still need a
              reply from the workspace.
            </p>
          </SheetBody>
        </SheetContent>
      </Sheet>
    </>
  )
}

// Runs in every style, at either spacing. A body after a hidden title is still
// the first part: it reaches the top edge of the sheet (whose content has no
// padding to reach across), pads itself as wide as on its sides, and keeps
// its text clear of the built-in X.
export const HiddenTitle: Story = {
  render: () => <HiddenTitleCases />,
  play: async ({ canvas }) => {
    const sheet = await findSheet("Filters")
    const body = sheet.querySelector<HTMLElement>("[data-slot=sheet-body]")!
    const paddings: number[] = []
    for (const [index, spacing] of spacingCases.entries()) {
      canvas.getByTestId(`case-${index}`).click()
      await waitFor(() =>
        expect(sheet).toHaveAttribute("data-spacing", spacing)
      )
      await settle(sheet)
      const inner = innerBox(sheet)
      const box = body.getBoundingClientRect()
      for (const side of ["top", "right", "left"] as const) {
        await expect(
          Math.abs(box[side] - inner[side]),
          `${spacing}: ${side}`
        ).toBeLessThanOrEqual(1)
      }
      const style = getComputedStyle(body)
      await expect(style.paddingTop, `${spacing}: top`).toBe(style.paddingLeft)
      // The padding plus room for the X.
      await expect(px(style.paddingRight), `${spacing}: end`).toBe(
        px(style.paddingLeft) + 40
      )
      const closeX = within(sheet).getByRole("button", { name: "Close" })
      await expect(
        body.firstElementChild!.getBoundingClientRect().right,
        `${spacing}: close`
      ).toBeLessThanOrEqual(closeX.getBoundingClientRect().left)
      paddings.push(px(style.paddingLeft))
    }
    await expect(paddings[1]!).toBeLessThan(paddings[0]!)
  },
}

const sides = ["right", "left", "top", "bottom"] as const

const messages = Array.from({ length: 50 }, (_, index) => (
  <li key={index}>
    Message {index + 1} links to
    https://example.com/workspaces/aLongWorkspaceNameWithoutWordBreaks/settings/members.
  </li>
))

// Runs in every style, on every side: with a long body the sheet stays on
// the screen, the body scrolls (and is focusable for that) while the header
// and footer stay in view, and a long unbroken word wraps instead of making
// the body scroll sideways.
export const LongContent: Story = {
  render: () => (
    <div className="flex gap-2">
      {sides.map((side) => (
        <Sheet key={side}>
          <SheetTrigger render={<Button variant="outline" />}>
            Open {side}
          </SheetTrigger>
          <SheetContent side={side}>
            <SheetHeader>
              <SheetTitle>Transcript {side}</SheetTitle>
            </SheetHeader>
            <SheetBody>
              <ol className="grid gap-4">{messages}</ol>
            </SheetBody>
            <SheetFooter>
              <SheetClose render={<Button variant="outline" />}>
                Done
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const side of sides) {
      await userEvent.click(
        canvas.getByRole("button", { name: `Open ${side}` })
      )
      const sheet = await findSheet(`Transcript ${side}`)
      const box = sheet.getBoundingClientRect()
      await expect(box.top, `${side}: top`).toBeGreaterThanOrEqual(0)
      await expect(box.left, `${side}: left`).toBeGreaterThanOrEqual(0)
      await expect(box.bottom, `${side}: bottom`).toBeLessThanOrEqual(
        window.innerHeight
      )
      await expect(box.right, `${side}: right`).toBeLessThanOrEqual(
        window.innerWidth
      )
      const body = sheet.querySelector<HTMLElement>("[data-slot=sheet-body]")!
      await expect(body.scrollHeight, side).toBeGreaterThan(body.clientHeight)
      await expect(body.scrollWidth, side).toBe(body.clientWidth)
      await waitFor(() => expect(body).toHaveAttribute("tabindex", "0"))
      body.focus()
      await expect(body).toHaveFocus()
      const heading = within(sheet).getByRole("heading")
      const headingTop = heading.getBoundingClientRect().top
      body.scrollTop = body.scrollHeight
      await waitFor(() => expect(body).toHaveAttribute("data-overflow-top"))
      await expect(heading.getBoundingClientRect().top, side).toBe(headingTop)
      const done = within(sheet).getByRole("button", { name: "Done" })
      await expect(
        done.getBoundingClientRect().bottom,
        side
      ).toBeLessThanOrEqual(window.innerHeight)
      await userEvent.click(done)
      await expectClosed()
    }
  },
}

// Runs in every style: the cap a SheetBody brings is only a default, so a
// max height the caller passes wins over it.
export const CallerMaxHeightWins: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetContent side="bottom" className="max-h-[50vh]">
        <SheetHeader>
          <SheetTitle>Transcript</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <ol className="grid gap-4">{messages}</ol>
        </SheetBody>
      </SheetContent>
    </Sheet>
  ),
  play: async () => {
    const sheet = await findSheet("Transcript")
    await expect(getComputedStyle(sheet).maxHeight).toBe(
      `${window.innerHeight / 2}px`
    )
    await expect(sheet.getBoundingClientRect().height).toBeLessThanOrEqual(
      window.innerHeight / 2 + 0.5
    )
  },
}

const outsideAction = fn()

function NonModalExample() {
  const host = useRef<HTMLDivElement>(null)
  return (
    <>
      <Sheet modal={false} disablePointerDismissal>
        <SheetTrigger render={<Button variant="outline" />}>
          Show status
        </SheetTrigger>
        <SheetContent side="top" showOverlay={false} container={host}>
          <SheetHeader>
            <SheetTitle>Sync status</SheetTitle>
          </SheetHeader>
        </SheetContent>
      </Sheet>
      <Button
        variant="outline"
        className="fixed start-4 bottom-4"
        onClick={outsideAction}
      >
        Outside action
      </Button>
      <div ref={host} data-testid="host" />
    </>
  )
}

// `showOverlay={false}` leaves the page under a non-modal sheet in reach of
// the pointer; `container` puts the sheet where it is told.
export const NonModal: Story = {
  beforeEach: () => outsideAction.mockClear(),
  render: () => <NonModalExample />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show status" }))
    const sheet = await findSheet("Sync status")
    await expect(sheet.getBoundingClientRect().top).toBe(0)
    await expect(canvas.getByTestId("host")).toContainElement(sheet)
    await expect(
      document.querySelector('[data-slot="sheet-overlay"]')
    ).toBeNull()
    // Nothing covers the button: an overlay would be the topmost element.
    const outside = canvas.getByRole("button", { name: "Outside action" })
    const at = outside.getBoundingClientRect()
    await expect(
      document.elementFromPoint(at.x + at.width / 2, at.y + at.height / 2)
    ).toBe(outside)
    await userEvent.click(outside)
    await expect(outsideAction).toHaveBeenCalledTimes(1)
    await expect(sheet).toBeInTheDocument()
    await userEvent.click(within(sheet).getByRole("button", { name: "Close" }))
    await expectClosed()
  }),
}

const openChange = fn()

export const Controlled: Story = {
  beforeEach: () => openChange.mockClear(),
  render: function ControlledExample() {
    const [open, setOpen] = useState(false)
    return (
      <Sheet
        open={open}
        onOpenChange={(next, details) => {
          openChange(next, details.reason)
          setOpen(next)
        }}
      >
        <SheetTrigger render={<Button variant="outline" />}>
          Open filters
        </SheetTrigger>
        <SheetContent keepMounted closeLabel="Close filters">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <SheetBody>Only open invoices</SheetBody>
        </SheetContent>
      </Sheet>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Open filters" })
    await expect(trigger).toHaveAttribute("data-slot", "sheet-trigger")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    // Kept in the page while closed.
    const body = screen.getByText("Only open invoices")
    await expect(body).toHaveAttribute("data-slot", "sheet-body")
    await expect(body).not.toBeVisible()

    await userEvent.click(trigger)
    await expect(openChange).toHaveBeenLastCalledWith(true, "trigger-press")
    const sheet = await findSheet("Filters")
    await expect(sheet).toHaveAttribute("data-slot", "sheet-content")
    await expect(sheet).toHaveAttribute("data-side", "right")
    await expect(sheet).not.toHaveAttribute("data-spacing")
    await expect(
      within(sheet).getByRole("button", { name: "Close filters" })
    ).toHaveAttribute("data-corner-close", "")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(sheet.getBoundingClientRect().right).toBe(window.innerWidth)

    await userEvent.click(
      document.querySelector<HTMLElement>("[data-slot=sheet-overlay]")!
    )
    await expect(openChange).toHaveBeenLastCalledWith(false, "outside-press")
    await waitFor(() => expect(body).not.toBeVisible())

    await userEvent.click(trigger)
    await userEvent.click(
      await screen.findByRole("button", { name: "Close filters" })
    )
    await expect(openChange).toHaveBeenLastCalledWith(false, "close-press")
    await waitFor(() => expect(body).not.toBeVisible())
    await expect(openChange).toHaveBeenCalledTimes(4)
  }),
}

// Upstream's SheetContent and the parts it renders, copied from its sheet.tsx
// (scripts/replicas.test.ts keeps the copy equal), to compare with.
// upstream-replica: sheet SheetPortal SheetOverlay SheetContent
function UpstreamSheetPortal({ ...props }: SheetPrimitive.Portal.Props) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function UpstreamSheetOverlay({
  className,
  ...props
}: SheetPrimitive.Backdrop.Props) {
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      className={cn(
        "cn-sheet-overlay fixed inset-0 z-50 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0",
        className
      )}
      {...props}
    />
  )
}

function UpstreamSheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: SheetPrimitive.Popup.Props & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
}) {
  return (
    <UpstreamSheetPortal>
      <UpstreamSheetOverlay />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "cn-sheet-content data-ending-style:opacity-0 data-starting-style:opacity-0 data-[side=bottom]:data-ending-style:translate-y-[2.5rem] data-[side=bottom]:data-starting-style:translate-y-[2.5rem] data-[side=left]:data-ending-style:translate-x-[-2.5rem] data-[side=left]:data-starting-style:translate-x-[-2.5rem] data-[side=right]:data-ending-style:translate-x-[2.5rem] data-[side=right]:data-starting-style:translate-x-[2.5rem] data-[side=top]:data-ending-style:translate-y-[-2.5rem] data-[side=top]:data-starting-style:translate-y-[-2.5rem]",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot="sheet-close"
            render={
              <Button
                variant="ghost"
                className="cn-sheet-close"
                size="icon-sm"
              />
            }
          >
            <IconPlaceholder
              lucide="XIcon"
              tabler="IconX"
              hugeicons="Cancel01Icon"
              phosphor="XIcon"
              remixicon="RiCloseLine"
            />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </UpstreamSheetPortal>
  )
}
// end upstream-replica

function ProfileParts() {
  return (
    <>
      <SheetHeader>
        <SheetTitle>Edit profile</SheetTitle>
        <SheetDescription>Make changes to your profile here.</SheetDescription>
      </SheetHeader>
      <div className="grid gap-2 px-4">
        <Input aria-label="Name" defaultValue="Jane Cooper" />
      </div>
      <SheetFooter>
        <Button>Save changes</Button>
        <SheetClose render={<Button variant="outline" />}>Close</SheetClose>
      </SheetFooter>
    </>
  )
}

const upstreamCases = sides.flatMap((side) =>
  (["ours", "upstream"] as const).map((which) => ({ side, which }))
)

function OursAndUpstream() {
  const [index, setIndex] = useState(0)
  return (
    <>
      <Driver count={upstreamCases.length} onCase={setIndex} />
      {upstreamCases.map(({ side, which }, caseIndex) => {
        const Content = which === "ours" ? SheetContent : UpstreamSheetContent
        return (
          <Sheet key={caseIndex} open={caseIndex === index}>
            <Content data-testid={`${which}-${side}`} side={side}>
              <ProfileParts />
            </Content>
          </Sheet>
        )
      })}
    </>
  )
}

/** Waits for the first focus inside the sheet and the transitions it starts. */
async function focused(sheet: HTMLElement) {
  await waitFor(() =>
    expect(sheet).toContainElement(document.activeElement as HTMLElement)
  )
  await opened(sheet)
}

// Runs in every style, on every side. With upstream's props only, the open
// sheet renders as upstream's: the same attributes, and the same computed
// style and box for the content and every part inside it (the built-in X
// adds only `data-corner-close`).
export const SheetMatchesUpstream: Story = {
  render: () => <OursAndUpstream />,
  play: async ({ canvas }) => {
    for (const [index, { side, which }] of upstreamCases.entries()) {
      if (which === "upstream") continue
      if (index > 0) canvas.getByTestId(`case-${index}`).click()
      const ours = await waitFor(() => screen.getByTestId(`ours-${side}`))
      await focused(ours)
      const names = ours.getAttributeNames()
      const style = snapshot(ours)
      canvas.getByTestId(`case-${index + 1}`).click()
      const upstream = await waitFor(() =>
        screen.getByTestId(`upstream-${side}`)
      )
      await focused(upstream)
      await expect(new Set(names)).toEqual(
        new Set(upstream.getAttributeNames())
      )
      await expectSameSnapshot(style, snapshot(upstream))
    }
  },
}

const spacedCases = ["replica", "default", "sm", "caller", "part"] as const

function SpacedCases() {
  const [index, setIndex] = useState(0)
  const id = spacedCases[index]!
  const Content = id === "replica" ? UpstreamSheetContent : SheetContent
  return (
    <>
      <Driver count={spacedCases.length} onCase={setIndex} />
      <Sheet defaultOpen>
        <Content
          key={id}
          data-testid={id}
          {...((id === "sm" || id === "caller" || id === "part") && {
            spacing: "sm",
          })}
          className={cn(
            id === "caller" &&
              "**:data-[slot=sheet-body]:[--dialog-body-padding:--spacing(10)] **:data-[slot=sheet-footer]:p-10 **:data-[slot=sheet-header]:p-10"
          )}
        >
          <SheetHeader className={id === "part" ? "p-10" : undefined}>
            <SheetTitle>Edit profile</SheetTitle>
          </SheetHeader>
          {id === "replica" ? (
            <div>Body</div>
          ) : (
            <SheetBody
              className={
                id === "part"
                  ? "[--dialog-body-padding:--spacing(10)]"
                  : undefined
              }
            >
              Body
            </SheetBody>
          )}
          <SheetFooter className={id === "part" ? "p-10" : undefined}>
            <SheetClose render={<Button variant="outline" />}>Done</SheetClose>
          </SheetFooter>
        </Content>
      </Sheet>
    </>
  )
}

function SheetBodyCaller() {
  return (
    <Sheet defaultOpen>
      <SheetContent data-testid="body-caller">
        <SheetHeader>
          <SheetTitle>Edit profile</SheetTitle>
        </SheetHeader>
        <SheetBody className="[--dialog-body-padding:--spacing(10)]">
          Body
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}

// Runs in every style (plan M2c, decision C1): `spacing="sm"` puts the
// header, footer and body one step under upstream's header and footer
// padding (p-4 to p-3, p-6 to p-4, p-8 to p-6); without it they are
// upstream's, and the body pads as the header does. A class on the content
// wins over the rule; a class on a part loses to it, as the rule reaches the
// parts from the content.
export const SheetSpacingInEveryStyle: Story = {
  render: () => <SpacedCases />,
  play: async ({ canvas }) => {
    const paddings = async (index: number) => {
      if (index > 0) canvas.getByTestId(`case-${index}`).click()
      const id = spacedCases[index]!
      const sheet = await waitFor(() => screen.getByTestId(id))
      await opened(sheet)
      const part = (slot: string) =>
        getComputedStyle(sheet.querySelector(`[data-slot=${slot}]`)!)
      return {
        sheet,
        header: [
          part("sheet-header").paddingTop,
          part("sheet-header").paddingLeft,
        ],
        footer: [
          part("sheet-footer").paddingTop,
          part("sheet-footer").paddingLeft,
        ],
        body:
          id === "replica"
            ? undefined
            : [part("sheet-body").paddingLeft, part("sheet-body").paddingRight],
      }
    }
    const replica = await paddings(0)
    const upstream = replica.header[0]!
    await expect(replica.footer).toEqual([upstream, upstream])
    const sm = { "16px": "12px", "24px": "16px", "32px": "24px" }[upstream]!
    await expect(sm, upstream).toBeDefined()

    const byDefault = await paddings(1)
    await expect(byDefault.header).toEqual([upstream, upstream])
    await expect(byDefault.footer).toEqual([upstream, upstream])
    await expect(byDefault.body).toEqual([upstream, upstream])
    await expect(byDefault.sheet).not.toHaveAttribute("data-spacing")

    const small = await paddings(2)
    await expect(small.header).toEqual([sm, sm])
    await expect(small.footer).toEqual([sm, sm])
    await expect(small.body).toEqual([sm, sm])
    await expect(small.sheet).toHaveAttribute("data-spacing", "sm")

    const caller = await paddings(3)
    await expect(caller.header).toEqual(["40px", "40px"])
    await expect(caller.footer).toEqual(["40px", "40px"])
    await expect(caller.body).toEqual(["40px", "40px"])

    const part = await paddings(4)
    await expect(part.header).toEqual([sm, sm])
    await expect(part.footer).toEqual([sm, sm])
    await expect(part.body).toEqual([sm, sm])
  },
}

// Runs in every style: without `spacing`, a padding class on the body wins
// over the body's own rule.
export const SheetBodyClassNameWins: Story = {
  render: () => <SheetBodyCaller />,
  play: async () => {
    const sheet = await findSheet("Edit profile")
    const body = sheet.querySelector("[data-slot=sheet-body]")!
    await expect(getComputedStyle(body).paddingLeft).toBe("40px")
  },
}

export const Matrix: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger render={<Button variant="outline" />}>
        Edit profile
      </SheetTrigger>
      <SheetContent spacing="sm" closeLabel="Close profile">
        <SheetHeader>
          <SheetTitle>Edit profile</SheetTitle>
          <SheetDescription>
            Make changes to your profile here.
          </SheetDescription>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-2">
          <Input aria-label="Name" defaultValue="Jane Cooper" />
          <Input aria-label="Email" defaultValue="jane@example.com" />
        </SheetBody>
        <SheetFooter>
          <Button>Save changes</Button>
          <SheetClose render={<Button variant="outline" />}>Cancel</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
  // Not a reference play: axe checks the open sheet in every style, after
  // this has seen it slide in.
  play: async () => {
    await findSheet("Edit profile")
  },
}

export const MatrixDark: Story = inDark(Matrix)
