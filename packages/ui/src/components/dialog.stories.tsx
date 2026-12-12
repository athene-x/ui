import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import { useState } from "react"
import type * as React from "react"
import {
  expect,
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
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@athene-x/ui/components/dialog"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectClosed,
  expectSameSnapshot,
  inDark,
  referencePlay,
  resetWarnings,
  silenceWarnings,
  snapshot,
  wait,
} from "../internal/story"

const meta = {
  title: "Components/Dialog",
  component: Dialog,
} satisfies Meta<typeof Dialog>

export default meta
type Story = StoryObj<typeof meta>

// Every story that can holds one dialog open with `defaultOpen`, so axe checks
// the dialog itself in every style, and a second one never hides the first.
// Stories about opening start closed.
//
// The stories leave out upstream's `destructive` Button variant: its rule
// fails color-contrast in light mode in most styles (recorded for upstream's
// AlertDialog example in src/examples). Triggers are `outline`.

/** Waits until every animation and transition in `element` has finished. */
async function settle(element: HTMLElement) {
  await Promise.all(
    element
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished)
  )
}

async function findDialog(name?: string): Promise<HTMLElement> {
  const dialog = await screen.findByRole(
    "dialog",
    name === undefined ? {} : { name }
  )
  // Measure after the zoom-in, not halfway through it.
  await settle(dialog)
  return dialog
}

async function openDialog(
  canvas: ReturnType<typeof within>,
  name: string
): Promise<HTMLElement> {
  await userEvent.click(canvas.getByRole("button", { name }))
  return findDialog()
}

const px = (value: string) => Number.parseFloat(value)

/** The content's box inside its border (upstream draws a ring, not a border). */
function innerBox(dialog: HTMLElement) {
  const box = dialog.getBoundingClientRect()
  const style = getComputedStyle(dialog)
  return {
    top: box.top + px(style.borderTopWidth),
    right: box.right - px(style.borderRightWidth),
    bottom: box.bottom - px(style.borderBottomWidth),
    left: box.left + px(style.borderLeftWidth),
  }
}

/** The box of an element's text, not of the element (a heading is a block). */
function textBox(element: HTMLElement) {
  const range = document.createRange()
  range.selectNodeContents(element)
  return range.getBoundingClientRect()
}

function overlaps(a: DOMRect, b: DOMRect) {
  return (
    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  )
}

const transparent = "rgba(0, 0, 0, 0)"

const paragraphs = Array.from({ length: 30 }, (_, index) => (
  <p key={index}>
    {index + 1}. The service is provided as is, and features may change as the
    product grows.
  </p>
))

/**
 * Hidden buttons that `play` clicks to drive one open dialog through several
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

async function switchCase(
  canvas: ReturnType<typeof within>,
  dialog: HTMLElement,
  index: number,
  ready: () => void
) {
  canvas.getByTestId(`case-${index}`).click()
  await waitFor(ready)
  // A change of padding or width is a transition; measure once it settled.
  await settle(dialog)
}

export const Default: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="outline" />}>
        Edit profile
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            Make changes to your profile here.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-2">
          <Label htmlFor="profile-name">Name</Label>
          <Input id="profile-name" defaultValue="Jane Cooper" />
        </DialogBody>
        <DialogFooter showCloseButton>
          <Button>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findDialog()
    await expect(dialog).toHaveAccessibleName("Edit profile")
    await expect(dialog).toHaveAccessibleDescription(
      "Make changes to your profile here."
    )
    await expect(dialog).toHaveAttribute("data-width", "default")
    await expect(dialog).toHaveAttribute("data-spacing", "default")
    const body = dialog.querySelector("[data-slot=dialog-body]")!
    await expect(body).not.toHaveAttribute("tabindex")
    await expect(body).not.toHaveAttribute("data-overflow-bottom")
    // nova's type and padding.
    const style = getComputedStyle(dialog)
    await expect(style.fontSize).toBe("14px")
    await expect(style.paddingTop).toBe("16px")
    await expect(
      getComputedStyle(within(dialog).getByRole("heading")).fontSize
    ).toBe("16px")

    const title = textBox(within(dialog).getByRole("heading"))
    // The X comes after the footer's "Close" button in the DOM.
    const closeX = within(dialog)
      .getAllByRole("button", { name: "Close" })
      .at(-1)!
    await expect(title.right).toBeLessThanOrEqual(
      closeX.getBoundingClientRect().left
    )

    await userEvent.click(
      within(dialog).getAllByRole("button", { name: "Close" })[0]!
    )
    await expectClosed()
  }),
}

const openChange = fn()

export const ControlledKeyboard: Story = {
  beforeEach: () => {
    openChange.mockClear()
  },
  render: function Example() {
    const [open, setOpen] = useState(false)
    return (
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          openChange(next)
        }}
      >
        <DialogTrigger render={<Button variant="outline" />}>
          Invite member
        </DialogTrigger>
        <DialogContent showCloseButton={false} spacing="sm">
          <DialogHeader>
            <DialogTitle>Invite member</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Input aria-label="Email" />
          </DialogBody>
          <DialogFooter showCloseButton closeLabel="Cancel">
            <Button>Send</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Invite member" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    const dialog = await findDialog("Invite member")
    await expect(openChange).toHaveBeenCalledTimes(1)
    await expect(openChange).toHaveBeenLastCalledWith(true)
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(dialog).toHaveAttribute("data-spacing", "sm")
    // No X button: the footer's close button, named by closeLabel, is last.
    await expect(
      within(dialog)
        .getAllByRole("button")
        .map((button) => button.textContent)
    ).toEqual(["Send", "Cancel"])
    // Focus moves into the dialog and Tab never leaves it.
    const focusInside = () =>
      waitFor(() =>
        expect(dialog).toContainElement(document.activeElement as HTMLElement)
      )
    await focusInside()
    for (let press = 0; press < 5; press++) {
      await userEvent.tab()
      await focusInside()
    }
    await userEvent.keyboard("{Escape}")
    await expectClosed()
    await expect(openChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  }),
}

const overlay = () =>
  document.querySelector<HTMLElement>("[data-slot=dialog-overlay]")!

export const OutsidePress: Story = {
  render: () => (
    <div className="flex gap-2">
      <Dialog defaultOpen>
        <DialogTrigger render={<Button variant="outline" />}>
          Dismissible
        </DialogTrigger>
        <DialogContent aria-label="Dismissible dialog">
          <DialogBody>Click outside to close.</DialogBody>
        </DialogContent>
      </Dialog>
      <Dialog disablePointerDismissal>
        <DialogTrigger render={<Button variant="outline" />}>
          Sticky
        </DialogTrigger>
        <DialogContent aria-label="Sticky dialog">
          <DialogBody>Only the close button closes this.</DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await findDialog("Dismissible dialog")
    await userEvent.click(overlay())
    await expectClosed()
    const sticky = await openDialog(canvas, "Sticky")
    await expect(sticky).toHaveAccessibleName("Sticky dialog")
    await userEvent.click(overlay())
    await expect(sticky).toBeInTheDocument()
    await userEvent.click(within(sticky).getByRole("button", { name: "Close" }))
    await expectClosed()
  }),
}

const widthCases = [
  { width: "default" },
  { width: "lg" },
  { width: "xl" },
  // A class of the caller's wins over `width`.
  { width: "xl", className: "sm:max-w-md" },
] as const

function WidthCases() {
  const [index, setIndex] = useState(0)
  const { width, className } = widthCases[index]! as {
    width: "default" | "lg" | "xl"
    className?: string
  }
  return (
    <>
      <Driver count={widthCases.length} onCase={setIndex} />
      <Dialog defaultOpen>
        <DialogTrigger render={<Button variant="outline" />}>
          Choose width
        </DialogTrigger>
        <DialogContent width={width} className={className} data-case={index}>
          <DialogHeader>
            <DialogTitle>{width} dialog</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </>
  )
}

// Runs in every style: `lg` and `xl` must win over the `sm:max-w-*` in each
// style's content rule. The test browser is 1200px wide, wider than `xl`.
export const Widths: Story = {
  render: () => <WidthCases />,
  play: async ({ canvas }) => {
    const dialog = await findDialog()
    const measured: number[] = []
    for (const [index, { width }] of widthCases.entries()) {
      await switchCase(canvas, dialog, index, () =>
        expect(dialog).toHaveAttribute("data-case", String(index))
      )
      await expect(dialog).toHaveAttribute("data-width", width)
      measured.push(dialog.getBoundingClientRect().width)
    }
    const [plain, lg, xl, own] = measured as [number, number, number, number]
    await expect(lg).toBeGreaterThan(plain)
    await expect(xl).toBeGreaterThan(lg)
    // sm:max-w-2xl, sm:max-w-4xl and the caller's sm:max-w-md.
    await expect(lg).toBeCloseTo(672, 0)
    await expect(xl).toBeCloseTo(896, 0)
    await expect(own).toBeCloseTo(448, 0)
  },
}

const spacingCases = ["default", "sm"] as const

function SpacingCases({ children }: { children: React.ReactNode }) {
  const [index, setIndex] = useState(0)
  const spacing = spacingCases[index]!
  return (
    <>
      <Driver count={spacingCases.length} onCase={setIndex} />
      <Dialog defaultOpen>
        <DialogTrigger render={<Button variant="outline" />}>
          Leave page
        </DialogTrigger>
        <DialogContent spacing={spacing}>{children}</DialogContent>
      </Dialog>
    </>
  )
}

async function eachSpacing(
  canvas: ReturnType<typeof within>,
  dialog: HTMLElement,
  check: (spacing: (typeof spacingCases)[number]) => Promise<void>
) {
  for (const [index, spacing] of spacingCases.entries()) {
    await switchCase(canvas, dialog, index, () =>
      expect(dialog).toHaveAttribute("data-spacing", spacing)
    )
    await check(spacing)
  }
}

export const Compact: Story = {
  render: () => (
    <SpacingCases>
      <DialogHeader>
        <DialogTitle>Leave this page?</DialogTitle>
      </DialogHeader>
      <DialogFooter>
        <Button>Save</Button>
      </DialogFooter>
    </SpacingCases>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const dialog = await findDialog()
    // nova's padding is 16px, and its footer's padding follows it; `sm` is
    // the step below, 12px.
    const padding = { default: "16px", sm: "12px" }
    await eachSpacing(canvas, dialog, async (spacing) => {
      const footer = dialog.querySelector("[data-slot=dialog-footer]")!
      await expect(getComputedStyle(dialog).paddingTop).toBe(padding[spacing])
      await expect(getComputedStyle(footer).paddingTop).toBe(padding[spacing])
      await expect(getComputedStyle(footer).marginBottom).toBe(
        `-${padding[spacing]}`
      )
    })
  }),
}

// Runs in every style. Where a style's footer has its own background (nova's
// reaches the edges of the content with negative margins), it must still
// reach them when the padding is one step smaller.
export const FooterSpansTheContent: Story = {
  render: () => (
    <SpacingCases>
      <DialogHeader>
        <DialogTitle>Leave this page?</DialogTitle>
        <DialogDescription>
          Anything you have not saved will be lost.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Stay</DialogClose>
        <Button>Leave</Button>
      </DialogFooter>
    </SpacingCases>
  ),
  play: async ({ canvas }) => {
    const dialog = await findDialog()
    const titleDistance: number[] = []
    await eachSpacing(canvas, dialog, async (spacing) => {
      const inner = innerBox(dialog)
      const footer = dialog.querySelector<HTMLElement>(
        "[data-slot=dialog-footer]"
      )!
      const box = footer.getBoundingClientRect()
      if (getComputedStyle(footer).backgroundColor !== transparent) {
        for (const side of ["left", "right", "bottom"] as const) {
          await expect(
            Math.abs(box[side] - inner[side]),
            `${spacing}: ${side}`
          ).toBeLessThanOrEqual(1)
        }
      }
      titleDistance.push(
        within(dialog).getByRole("heading").getBoundingClientRect().top -
          dialog.getBoundingClientRect().top
      )
    })
    await expect(titleDistance[1]!).toBeLessThan(titleDistance[0]!)
  },
}

// Runs in every style. The X stays in the corner: no further from it than
// the padding, and clear of the title. Upstream's header leaves no room for
// the X, so the long title here sits in a header that leaves it (as a caller
// with a long title would); the title then wraps right up to that room, and
// moving the X under spacing="sm" must not put it over the text. A close
// button of the caller's in the footer is not moved.
export const CloseButtonStaysInTheCorner: Story = {
  render: () => (
    <SpacingCases>
      <DialogHeader className="pr-10">
        <DialogTitle>
          Leave this page without saving the changes you made to the report?
        </DialogTitle>
      </DialogHeader>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Stay</DialogClose>
      </DialogFooter>
    </SpacingCases>
  ),
  play: async ({ canvas }) => {
    const dialog = await findDialog()
    await eachSpacing(canvas, dialog, async (spacing) => {
      const inner = innerBox(dialog)
      const style = getComputedStyle(dialog)
      const closeX = within(dialog)
        .getByRole("button", { name: "Close" })
        .getBoundingClientRect()
      await expect(
        closeX.top - inner.top,
        `${spacing}: top`
      ).toBeLessThanOrEqual(px(style.paddingTop) + 0.5)
      await expect(
        inner.right - closeX.right,
        `${spacing}: right`
      ).toBeLessThanOrEqual(px(style.paddingRight) + 0.5)
      const title = textBox(within(dialog).getByRole("heading"))
      await expect(overlaps(closeX, title), `${spacing}: title`).toBe(false)
      const stay = within(dialog).getByRole("button", { name: "Stay" })
      await expect(getComputedStyle(stay).top).toBe("auto")
    })
  },
}

export const LongContent: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="outline" />}>
        Terms of service
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Terms of service</DialogTitle>
          <DialogDescription>Updated 1 November 2026.</DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-3">{paragraphs}</DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Decline
          </DialogClose>
          <DialogClose render={<Button />}>Accept</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findDialog()
    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!

    await expect(dialog.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
    await expect(dialog.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      window.innerHeight
    )
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)

    const borders = () => {
      const style = getComputedStyle(body)
      return [style.borderTopColor, style.borderBottomColor]
    }
    await waitFor(() => expect(borders()[0]).toBe(transparent))
    await waitFor(() => expect(borders()[1]).not.toBe(transparent))

    await expect(body).toHaveAttribute("tabindex", "0")
    body.focus()
    await expect(body).toHaveFocus()
    body.scrollTop = body.scrollHeight
    await waitFor(() => expect(body).toHaveAttribute("data-overflow-top"))
    await waitFor(() => expect(borders()[0]).not.toBe(transparent))
    await waitFor(() => expect(borders()[1]).toBe(transparent))
    await expect(
      within(dialog).getByRole("button", { name: "Accept" })
    ).toBeVisible()

    await userEvent.keyboard("{Escape}")
    await expectClosed()
  }),
}

function GrowingBody() {
  const [count, setCount] = useState(2)
  const [tall, setTall] = useState(false)
  return (
    <>
      {/* Drive the story from its play function; nobody sees or presses them. */}
      <div hidden>
        <button
          type="button"
          data-testid="add-many"
          onClick={() => setCount((current) => current + 30)}
        >
          Add many
        </button>
        <button
          type="button"
          data-testid="add-one"
          onClick={() => setCount((current) => current + 1)}
        >
          Add one
        </button>
        <button type="button" data-testid="grow" onClick={() => setTall(true)}>
          Grow
        </button>
      </div>
      <Dialog defaultOpen>
        <DialogTrigger render={<Button variant="outline" />}>
          Activity
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Activity</DialogTitle>
            <DialogDescription>
              New entries arrive while open.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-3">
            {Array.from({ length: count }, (_, index) => (
              <p key={index}>{index + 1}. A new entry was added to the log.</p>
            ))}
            {/* A flex item shrinks back to its text, so grow the minimum. */}
            <p style={tall ? { minHeight: 256 } : undefined}>End of the log.</p>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  )
}

// Content that arrives after the dialog opens: the body starts short (no
// overflow attributes, not focusable), then the overflow attributes follow
// each change. Once the body is at its cap and scrolled to the end, its own
// box no longer changes, so a paragraph appended there is seen only through
// the MutationObserver, and a paragraph that grows only through the
// ResizeObserver on the body's children.
export const BodyGrowsAfterOpen: Story = {
  render: () => <GrowingBody />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const dialog = await findDialog()
    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!
    const toEnd = async () => {
      body.scrollTop = body.scrollHeight
      await waitFor(() =>
        expect(body).not.toHaveAttribute("data-overflow-bottom")
      )
      await expect(body).toHaveAttribute("data-overflow-top")
    }

    await expect(body.scrollHeight).toBe(body.clientHeight)
    await expect(body).not.toHaveAttribute("data-overflow-top")
    await expect(body).not.toHaveAttribute("data-overflow-bottom")
    await expect(body).not.toHaveAttribute("tabindex")

    canvas.getByTestId("add-many").click()
    await waitFor(() => expect(body).toHaveAttribute("data-overflow-bottom"))
    await expect(body).not.toHaveAttribute("data-overflow-top")
    await expect(body).toHaveAttribute("tabindex", "0")
    await toEnd()

    const height = body.clientHeight
    canvas.getByTestId("add-one").click()
    await waitFor(() => expect(body).toHaveAttribute("data-overflow-bottom"))
    await expect(body.clientHeight).toBe(height)
    await toEnd()

    canvas.getByTestId("grow").click()
    await waitFor(() => expect(body).toHaveAttribute("data-overflow-bottom"))
    await expect(body.clientHeight).toBe(height)
    await toEnd()
  }),
}

function BodyCases() {
  const [index, setIndex] = useState(0)
  return (
    <>
      <Driver count={spacingCases.length} onCase={setIndex} />
      <Dialog defaultOpen>
        <DialogTrigger render={<Button variant="outline" />}>
          Release notes
        </DialogTrigger>
        <DialogContent spacing={spacingCases[index]}>
          <DialogTitle className="sr-only">Release notes</DialogTitle>
          <DialogBody className="flex flex-col gap-3">{paragraphs}</DialogBody>
        </DialogContent>
      </Dialog>
    </>
  )
}

// Runs in every style: the body's edges follow each style's padding, at
// either spacing, and the dialog fits the screen.
export const BodyReachesTheEdges: Story = {
  render: () => <BodyCases />,
  play: async ({ canvas }) => {
    const dialog = await findDialog()
    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!
    await eachSpacing(canvas, dialog, async (spacing) => {
      const inner = innerBox(dialog)
      const box = body.getBoundingClientRect()
      for (const side of ["top", "right", "bottom", "left"] as const) {
        await expect(
          Math.abs(box[side] - inner[side]),
          `${spacing}: ${side}`
        ).toBeLessThanOrEqual(1)
      }
      // The body pads itself as the content would have.
      const content = getComputedStyle(dialog)
      const own = getComputedStyle(body)
      await expect(own.paddingTop, `${spacing}: padding`).toBe(
        content.paddingTop
      )
      await expect(own.paddingLeft, `${spacing}: padding`).toBe(
        content.paddingLeft
      )
      await expect(dialog.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
      await expect(dialog.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        window.innerHeight
      )
      await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
      // The text keeps clear of the X.
      const closeX = within(dialog).getByRole("button", { name: "Close" })
      await expect(
        body.firstElementChild!.getBoundingClientRect().right,
        `${spacing}: close`
      ).toBeLessThanOrEqual(closeX.getBoundingClientRect().left)
    })
  },
}

function PendingDialog() {
  const [open, setOpen] = useState(true)
  const [pending, setPending] = useState(false)

  return (
    // While saving, Escape, outside clicks and the close buttons are ignored,
    // so the request can't be orphaned halfway.
    <Dialog open={open} onOpenChange={(next) => pending || setOpen(next)}>
      <DialogTrigger render={<Button variant="outline" />}>
        Rename project
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename project</DialogTitle>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-2">
          <form
            id="rename-project"
            className="contents"
            onSubmit={async (event) => {
              event.preventDefault()
              setPending(true)
              await wait(500)
              setPending(false)
              setOpen(false)
            }}
          >
            <Label htmlFor="project-name">Name</Label>
            <Input id="project-name" defaultValue="Athene" disabled={pending} />
          </form>
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={pending} />}>
            Cancel
          </DialogClose>
          <Button
            type="submit"
            form="rename-project"
            loading={pending}
            loadingLabel="Saving"
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export const Pending: Story = {
  render: () => <PendingDialog />,
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findDialog()
    const save = within(dialog).getByRole("button", { name: "Save" })

    await userEvent.click(save)
    await expect(save).toHaveAttribute("aria-busy", "true")

    await userEvent.keyboard("{Escape}")
    await expect(screen.getByRole("dialog")).toBeInTheDocument()

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), {
      timeout: 2000,
    })
  }),
}

export const Nested: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="outline" />}>
        Edit customer
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit customer</DialogTitle>
        </DialogHeader>
        <DialogFooter>
          <Dialog>
            <DialogTrigger render={<Button variant="outline" />}>
              Delete customer
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete Jane Cooper?</DialogTitle>
              </DialogHeader>
              <DialogFooter showCloseButton />
            </DialogContent>
          </Dialog>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
  play: referencePlay<Story["play"]>(async () => {
    const parent = await findDialog("Edit customer")
    await userEvent.click(
      within(parent).getByRole("button", { name: "Delete customer" })
    )
    await screen.findByRole("dialog", { name: "Delete Jane Cooper?" })
    await expect(parent).toHaveAttribute("data-nested-dialog-open")

    await userEvent.keyboard("{Escape}")
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Delete Jane Cooper?" })
      ).toBeNull()
    )
    await expect(parent).toBeInTheDocument()
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  }),
}

export const Translated: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="outline" />}>
        แก้ไขโปรไฟล์
      </DialogTrigger>
      <DialogContent closeLabel="ปิด">
        <DialogHeader>
          <DialogTitle>แก้ไขโปรไฟล์</DialogTitle>
        </DialogHeader>
        <DialogFooter showCloseButton closeLabel="ยกเลิก" />
      </DialogContent>
    </Dialog>
  ),
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findDialog("แก้ไขโปรไฟล์")
    await expect(
      within(dialog).getByRole("button", { name: "ปิด" })
    ).toBeVisible()
    await expect(
      within(dialog).queryByRole("button", { name: "Close" })
    ).toBeNull()
    await userEvent.click(within(dialog).getByRole("button", { name: "ยกเลิก" }))
    await expectClosed()
  }),
}

export const BodyOnly: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn")
    return () => warn.mockRestore()
  },
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="outline" />}>
        Release notes
      </DialogTrigger>
      <DialogContent>
        <DialogTitle className="sr-only">Release notes</DialogTitle>
        <DialogBody className="flex flex-col gap-3">{paragraphs}</DialogBody>
      </DialogContent>
    </Dialog>
  ),
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findDialog()
    await expect(dialog).toHaveAccessibleName("Release notes")

    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!
    const inner = innerBox(dialog)
    const bodyBox = body.getBoundingClientRect()
    await expect(bodyBox.top).toBeCloseTo(inner.top, 0)
    await expect(bodyBox.bottom).toBeCloseTo(inner.bottom, 0)
    await expect(getComputedStyle(body).paddingTop).toBe("16px")

    const closeX = within(dialog).getByRole("button", { name: "Close" })
    const text = body.firstElementChild!.getBoundingClientRect()
    await expect(text.right).toBeLessThanOrEqual(
      closeX.getBoundingClientRect().left
    )

    body.scrollTop = 100
    await waitFor(() => expect(body).toHaveAttribute("data-overflow-top"))
    await expect(getComputedStyle(body).borderTopWidth).toBe("0px")

    await new Promise(requestAnimationFrame)
    await expect(console.warn).not.toHaveBeenCalled()
  }),
}

export const BodyAndFooter: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="outline" />}>
        Accept terms
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogTitle className="sr-only">Accept terms</DialogTitle>
        <DialogBody className="flex flex-col gap-3">{paragraphs}</DialogBody>
        <DialogFooter>
          <DialogClose render={<Button />}>Accept</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findDialog()
    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!
    const style = getComputedStyle(body)
    await expect(style.paddingTop).toBe("16px")
    await expect(style.paddingRight).toBe("16px")
    await expect(body.getBoundingClientRect().top).toBeCloseTo(
      innerBox(dialog).top,
      0
    )
    await waitFor(() =>
      expect(getComputedStyle(body).borderBottomColor).not.toBe(transparent)
    )
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Accept" })
    )
    await expectClosed()
  }),
}

export const FormAroundBody: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="outline" />}>
        Rename file
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename file</DialogTitle>
          <DialogDescription>Choose a new name.</DialogDescription>
        </DialogHeader>
        <form className="contents" onSubmit={(event) => event.preventDefault()}>
          <DialogBody className="flex flex-col gap-2">
            <Label htmlFor="file-name">Name</Label>
            <Input id="file-name" defaultValue="report.pdf" />
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  ),
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findDialog()
    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!
    const header = dialog.querySelector<HTMLElement>(
      "[data-slot=dialog-header]"
    )!
    // Between header and footer: not at an edge, so the content keeps its
    // padding and the body only leaves room for focus rings.
    await expect(getComputedStyle(dialog).paddingTop).toBe("16px")
    await expect(getComputedStyle(body).paddingTop).toBe("4px")
    await expect(getComputedStyle(body).borderTopWidth).toBe("1px")
    await expect(getComputedStyle(body).paddingRight).toBe("16px")
    await expect(body.getBoundingClientRect().top).toBeGreaterThan(
      header.getBoundingClientRect().bottom
    )
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancel" })
    )
    await expectClosed()
  }),
}

export const FormAroundBodyAtEdge: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="outline" />}>
        Add note
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogTitle className="sr-only">Add note</DialogTitle>
        <form className="contents" onSubmit={(event) => event.preventDefault()}>
          <DialogBody className="flex flex-col gap-2">
            <Label htmlFor="note">Note</Label>
            <Input id="note" />
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button />}>Done</DialogClose>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  ),
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findDialog()
    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!
    await expect(getComputedStyle(body).paddingTop).toBe("16px")
    await expect(getComputedStyle(body).borderTopWidth).toBe("0px")
    await expect(body.getBoundingClientRect().top).toBeCloseTo(
      innerBox(dialog).top,
      0
    )
    await userEvent.click(within(dialog).getByRole("button", { name: "Done" }))
    await expectClosed()
  }),
}

// Markup that is wrong on purpose, to test the warning. A dialog renders into
// <body>, so a hidden container can't keep it from axe: the dialog starts
// closed, only play opens it (in nova), and play closes it again.
export const MissingTitle: Story = {
  beforeEach: silenceWarnings,
  render: function Untitled() {
    const [note, setNote] = useState("")
    return (
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>
          Untitled
        </DialogTrigger>
        <DialogContent>
          <DialogBody>
            <Input
              aria-label="Note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </DialogBody>
        </DialogContent>
      </Dialog>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await openDialog(canvas, "Untitled")
    await waitFor(() =>
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining("add a <DialogTitle>")
      )
    )
    // The check runs when the popup is attached, not on every render: with
    // warnOnce's memory cleared, typing (a render per key) must not warn
    // again.
    resetWarnings()
    await userEvent.type(screen.getByRole("textbox", { name: "Note" }), "abc")
    await new Promise((resolve) => requestAnimationFrame(resolve))
    await expect(console.warn).toHaveBeenCalledTimes(1)
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  }),
}

const bodyRef = fn()

export const BodyRefStaysAttached: Story = {
  beforeEach: () => bodyRef.mockClear(),
  render: function Example() {
    const [count, setCount] = useState(0)
    return (
      <Dialog defaultOpen>
        <DialogTrigger render={<Button variant="outline" />}>
          Count clicks
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Count clicks</DialogTitle>
          </DialogHeader>
          <DialogBody ref={bodyRef}>
            <Button onClick={() => setCount(count + 1)}>Clicked {count}</Button>
          </DialogBody>
        </DialogContent>
      </Dialog>
    )
  },
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findDialog()
    const body = dialog.querySelector("[data-slot=dialog-body]")
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Clicked 0" })
    )
    await expect(
      within(dialog).getByRole("button", { name: "Clicked 1" })
    ).toBeVisible()
    // A re-render must not detach and re-attach the caller's ref.
    await expect(bodyRef.mock.calls).toEqual([[body]])
  }),
}

function OwnCloseCases() {
  const [index, setIndex] = useState(0)
  return (
    <>
      <Driver count={spacingCases.length} onCase={setIndex} />
      <Dialog defaultOpen>
        <DialogTrigger render={<Button variant="outline" />}>
          Release notes
        </DialogTrigger>
        <DialogContent showCloseButton={false} spacing={spacingCases[index]}>
          <DialogTitle className="sr-only">Release notes</DialogTitle>
          <DialogBody className="flex flex-col gap-3">{paragraphs}</DialogBody>
          <DialogClose
            render={
              <Button variant="outline" className="relative top-1 right-1" />
            }
          >
            Done
          </DialogClose>
        </DialogContent>
      </Dialog>
    </>
  )
}

// Runs in every style. Without the X, a close button of the caller's as the
// content's last child is not taken for it: the body keeps the gap and its
// divider above the button, gets no room for an X, and the button keeps its
// own position classes (sera moves the X under spacing="sm").
export const OwnCloseButtonLast: Story = {
  render: () => <OwnCloseCases />,
  play: async ({ canvas }) => {
    const dialog = await findDialog()
    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!
    const done = within(dialog).getByRole("button", { name: "Done" })
    await eachSpacing(canvas, dialog, async (spacing) => {
      const doneStyle = getComputedStyle(done)
      await expect(doneStyle.top, `${spacing}: top`).toBe("4px")
      await expect(doneStyle.right, `${spacing}: right`).toBe("4px")
      // The button's place in the flow is 4px above where top-1 draws it.
      // Away from an edge the body's -my-1 (room for focus rings) takes 4px
      // off the content's gap; at an edge its margin would take the whole
      // padding and the button would touch it.
      const gap =
        done.getBoundingClientRect().top -
        4 -
        body.getBoundingClientRect().bottom
      await expect(
        Math.abs(gap - (px(getComputedStyle(dialog).rowGap) - 4)),
        `${spacing}: gap`
      ).toBeLessThanOrEqual(1)
      await waitFor(() => expect(body).toHaveAttribute("data-overflow-bottom"))
      const own = getComputedStyle(body)
      await expect(own.borderBottomWidth, `${spacing}: divider`).toBe("1px")
      await expect(own.borderBottomColor, `${spacing}: divider`).not.toBe(
        transparent
      )
      await expect(own.paddingRight, `${spacing}: no X`).toBe(own.paddingLeft)
    })
  },
}

function RingDialog() {
  return (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="outline" />}>
        Release notes
      </DialogTrigger>
      <DialogContent>
        <DialogTitle className="sr-only">Release notes</DialogTitle>
        <DialogBody className="flex flex-col gap-3">{paragraphs}</DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The ring layers of a box-shadow: spread and colour of each visible one. */
function rings(element: HTMLElement) {
  const shadow = getComputedStyle(element).boxShadow
  if (shadow === "none") return []
  return [
    ...shadow.matchAll(
      /((?:rgba?|oklab|oklch)\([^)]*\)) (-?[\d.]+px) (-?[\d.]+px) (-?[\d.]+px) (-?[\d.]+px)/g
    ),
  ]
    .map(([, color, , , , spread]) => ({ color: color!, spread: px(spread!) }))
    .filter(({ color, spread }) => spread > 0 && !/\/ 0\)$|, 0\)$/.test(color))
}

/**
 * Focuses an element as the keyboard would show it: after a key press, a
 * focus from script matches :focus-visible.
 */
async function keyboardFocus(element: HTMLElement) {
  element.focus()
  await expect(element).toHaveFocus()
  await expect(element.matches(":focus-visible")).toBe(true)
  await settle(element)
}

// Runs in every style, light and dark. A scrolling body focused from the
// keyboard shows the style's own ring: the one its buttons show.
export const BodyFocusRing: Story = {
  render: () => <RingDialog />,
  play: async () => {
    const dialog = await findDialog()
    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!
    await waitFor(() => expect(body).toHaveAttribute("tabindex", "0"))
    // Base UI's first focus can land late; start from there.
    await focused(dialog)
    await userEvent.keyboard("{Shift}")
    const done = within(dialog).getByRole("button", { name: "Done" })
    await keyboardFocus(done)
    const buttonRing = rings(done)
    await keyboardFocus(body)
    const bodyRing = rings(body)
    await expect(bodyRing).toHaveLength(1)
    await expect(bodyRing).toEqual(buttonRing)
  },
}

export const BodyFocusRingDark: Story = inDark(BodyFocusRing)

// Upstream's DialogContent and the parts it renders, copied from its
// dialog.tsx (scripts/replicas.test.ts keeps the copy equal), to compare with.
// upstream-replica: dialog DialogPortal DialogOverlay DialogContent
function UpstreamDialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function UpstreamDialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn("cn-dialog-overlay fixed inset-0 isolate z-50", className)}
      {...props}
    />
  )
}

function UpstreamDialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
}) {
  return (
    <UpstreamDialogPortal>
      <UpstreamDialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        className={cn(
          "cn-dialog-content fixed top-1/2 left-1/2 z-50 w-full -translate-x-1/2 -translate-y-1/2 outline-none",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            render={
              <Button
                variant="ghost"
                className="cn-dialog-close"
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
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </UpstreamDialogPortal>
  )
}
// end upstream-replica

function ProfileParts() {
  return (
    <>
      <DialogHeader>
        <DialogTitle>Edit profile</DialogTitle>
        <DialogDescription>
          Make changes to your profile here.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-2">
        <Label htmlFor="compare-name">Name</Label>
        <Input id="compare-name" defaultValue="Jane Cooper" />
      </div>
      <DialogFooter showCloseButton>
        <Button>Save</Button>
      </DialogFooter>
    </>
  )
}

function OursAndUpstream() {
  const [which, setWhich] = useState(0)
  return (
    <>
      <Driver count={2} onCase={setWhich} />
      <Dialog open={which === 0}>
        <DialogContent data-testid="ours">
          <ProfileParts />
        </DialogContent>
      </Dialog>
      <Dialog open={which === 1}>
        <UpstreamDialogContent data-testid="upstream">
          <ProfileParts />
        </UpstreamDialogContent>
      </Dialog>
    </>
  )
}

/** Waits for the first focus inside the dialog and the transitions it starts. */
async function focused(dialog: HTMLElement) {
  await waitFor(() =>
    expect(dialog).toContainElement(document.activeElement as HTMLElement)
  )
  await settle(dialog)
}

// Runs in every style. Without a prop or part of ours, the content renders as
// upstream's: the same attributes plus `data-width` and `data-spacing`, and
// the same computed style and box for the content and every part inside it.
export const WithoutBodyMatchesUpstream: Story = {
  render: () => <OursAndUpstream />,
  play: async ({ canvas }) => {
    const ours = await findDialog()
    await expect(ours).toHaveAttribute("data-testid", "ours")
    await focused(ours)
    const oursNames = ours.getAttributeNames()
    const oursStyle = snapshot(ours)

    canvas.getByTestId("case-1").click()
    await waitFor(() =>
      expect(screen.getByRole("dialog")).toHaveAttribute(
        "data-testid",
        "upstream"
      )
    )
    const upstream = await findDialog()
    await focused(upstream)
    await expect(new Set(oursNames)).toEqual(
      new Set([...upstream.getAttributeNames(), "data-width", "data-spacing"])
    )
    await expectSameSnapshot(oursStyle, snapshot(upstream))
  },
}

function Spaced() {
  return (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="outline" />}>
        Edit profile
      </DialogTrigger>
      <DialogContent spacing="sm" width="lg">
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            Make changes to your profile here.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-2">
          <Label htmlFor="matrix-name">Name</Label>
          <Input id="matrix-name" defaultValue="Jane Cooper" />
          <Label htmlFor="matrix-email">Email</Label>
          <Input id="matrix-email" defaultValue="jane@example.com" />
        </DialogBody>
        <DialogFooter showCloseButton>
          <Button>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export const Matrix: Story = {
  render: () => <Spaced />,
}

export const MatrixDark: Story = inDark(Matrix)
