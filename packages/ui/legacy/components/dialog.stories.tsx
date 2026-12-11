import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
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

const meta = {
  title: "Components/Dialog",
  component: Dialog,
} satisfies Meta<typeof Dialog>

export default meta
type Story = StoryObj<typeof meta>

async function openDialog(
  canvas: ReturnType<typeof within>,
  name: string
): Promise<HTMLElement> {
  await userEvent.click(canvas.getByRole("button", { name }))
  const dialog = await screen.findByRole("dialog")
  // Measure after the zoom-in, not halfway through it.
  await Promise.all(
    dialog.getAnimations().map((animation) => animation.finished)
  )
  return dialog
}

async function expectClosed() {
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
}

export const Default: Story = {
  render: () => (
    <Dialog>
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
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas, "Edit profile")
    await expect(dialog).toHaveAccessibleName("Edit profile")
    await expect(dialog).toHaveAccessibleDescription(
      "Make changes to your profile here."
    )
    const body = dialog.querySelector("[data-slot=dialog-body]")!
    await expect(body).not.toHaveAttribute("tabindex")
    await expect(body).not.toHaveAttribute("data-overflow-bottom")
    const style = getComputedStyle(dialog)
    await expect(style.fontSize).toBe("14px")
    await expect(
      getComputedStyle(dialog.querySelector("[data-slot=dialog-layout]")!)
        .paddingTop
    ).toBe("24px")
    await expect(
      getComputedStyle(within(dialog).getByRole("heading")).fontSize
    ).toBe("16px")

    const title = within(dialog).getByRole("heading").getBoundingClientRect()
    // The X comes after the footer's "Close" button in the DOM.
    const closeX = within(dialog)
      .getAllByRole("button", { name: "Close" })
      .at(-1)!
    const close = closeX.getBoundingClientRect()
    await expect(title.right).toBeLessThanOrEqual(close.left)

    await userEvent.click(
      within(dialog).getAllByRole("button", { name: "Close" })[0]!
    )
    await expectClosed()
  },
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
        <DialogContent showCloseButton={false} size="sm">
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
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Invite member" })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    const dialog = await screen.findByRole("dialog", { name: "Invite member" })
    await expect(openChange).toHaveBeenCalledTimes(1)
    await expect(openChange).toHaveBeenLastCalledWith(true)
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(dialog).toHaveAttribute("data-size", "sm")
    await expect(dialog).not.toHaveAttribute("data-close-button")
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
  },
}

const overlay = () =>
  document.querySelector<HTMLElement>("[data-slot=dialog-overlay]")!

export const OutsidePress: Story = {
  render: () => (
    <div className="flex gap-2">
      <Dialog>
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
  play: async ({ canvas }) => {
    await openDialog(canvas, "Dismissible")
    await userEvent.click(overlay())
    await expectClosed()
    const sticky = await openDialog(canvas, "Sticky")
    await expect(sticky).toHaveAccessibleName("Sticky dialog")
    await userEvent.click(overlay())
    await expect(sticky).toBeInTheDocument()
    await userEvent.click(within(sticky).getByRole("button", { name: "Close" }))
    await expectClosed()
  },
}

export const Widths: Story = {
  render: () => (
    <div className="flex gap-2">
      {(["sm", "default", "lg", "xl"] as const).map((width) => (
        <Dialog key={width}>
          <DialogTrigger render={<Button variant="outline" />}>
            {width}
          </DialogTrigger>
          <DialogContent width={width}>
            <DialogHeader>
              <DialogTitle>{width} dialog</DialogTitle>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const widths = { sm: 384, default: 512, lg: 672, xl: 896 }
    for (const [preset, max] of Object.entries(widths)) {
      const dialog = await openDialog(canvas, preset)
      const width = dialog.getBoundingClientRect().width
      // Capped by the preset, or by the screen on a small viewport.
      await expect(width).toBeLessThanOrEqual(max)
      await expect(width).toBeGreaterThanOrEqual(
        Math.min(max, window.innerWidth - 48)
      )
      await userEvent.keyboard("{Escape}")
      await expectClosed()
    }
  },
}

export const Compact: Story = {
  render: () => (
    <div className="flex gap-2">
      {(["sm", "default"] as const).map((size) => (
        <Dialog key={size}>
          <DialogTrigger render={<Button variant="outline" />}>
            {size}
          </DialogTrigger>
          <DialogContent size={size}>
            <DialogHeader>
              <DialogTitle>{size} spacing</DialogTitle>
            </DialogHeader>
            <DialogFooter>
              <Button>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    // Header, footer and the layout box share one padding, set by size.
    for (const [size, padding] of [
      ["sm", "16px"],
      ["default", "24px"],
    ] as const) {
      const dialog = await openDialog(canvas, size)
      const part = (slot: string) =>
        getComputedStyle(dialog.querySelector(`[data-slot=${slot}]`)!)
      await expect(part("dialog-header").paddingInlineStart).toBe(padding)
      await expect(part("dialog-footer").paddingInlineStart).toBe(padding)
      await expect(part("dialog-layout").paddingTop).toBe(padding)
      // The close button moves with the padding, 0.5rem out from it.
      const close = dialog.querySelector("[data-slot=dialog-close]")!
      await expect(
        close.getBoundingClientRect().top - dialog.getBoundingClientRect().top
      ).toBeCloseTo(parseFloat(padding) - 8 + 1, 0)
      await userEvent.keyboard("{Escape}")
      await expectClosed()
    }
  },
}

export const LongContent: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>
        Terms of service
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Terms of service</DialogTitle>
          <DialogDescription>Updated 1 November 2026.</DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-3">
          {Array.from({ length: 30 }, (_, index) => (
            <p key={index}>
              {index + 1}. The service is provided as is, and features may
              change as the product grows.
            </p>
          ))}
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Decline
          </DialogClose>
          <DialogClose render={<Button />}>Accept</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas, "Terms of service")
    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!

    await expect(dialog.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      window.innerHeight
    )
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)

    const borders = () => {
      const style = getComputedStyle(body)
      return [style.borderTopColor, style.borderBottomColor]
    }
    const transparent = "rgba(0, 0, 0, 0)"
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
  },
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function PendingDialog() {
  const [open, setOpen] = useState(false)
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
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas, "Rename project")
    const save = within(dialog).getByRole("button", { name: "Save" })

    await userEvent.click(save)
    await expect(save).toHaveAttribute("aria-busy", "true")

    await userEvent.keyboard("{Escape}")
    await expect(screen.getByRole("dialog")).toBeInTheDocument()

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), {
      timeout: 2000,
    })
  },
}

export const Nested: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>
        Edit customer
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit customer</DialogTitle>
        </DialogHeader>
        <DialogFooter>
          <Dialog>
            <DialogTrigger render={<Button variant="destructive" />}>
              Delete customer
            </DialogTrigger>
            <DialogContent width="sm">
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
  play: async ({ canvas }) => {
    const parent = await openDialog(canvas, "Edit customer")
    await userEvent.click(
      within(parent).getByRole("button", { name: "Delete customer" })
    )
    await screen.findByRole("dialog", { name: "Delete Jane Cooper?" })

    await expect(parent).toHaveAttribute("data-nested-dialog-open")
    await waitFor(() => expect(getComputedStyle(parent).opacity).toBe("0.6"))

    await userEvent.keyboard("{Escape}")
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Delete Jane Cooper?" })
      ).toBeNull()
    )
    await expect(parent).toBeInTheDocument()
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  },
}

export const Translated: Story = {
  render: () => (
    <Dialog>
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
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas, "แก้ไขโปรไฟล์")
    await expect(
      within(dialog).getByRole("button", { name: "ปิด" })
    ).toBeVisible()
    await userEvent.click(within(dialog).getByRole("button", { name: "ยกเลิก" }))
    await expectClosed()
  },
}

export const Themed: Story = {
  // Dialogs render into <body>, so the theme must be set on <html>.
  beforeEach: () => {
    document.documentElement.dataset.theme = "bold"
    return () => {
      delete document.documentElement.dataset.theme
    }
  },
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>
        Bold dialog
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Bold dialog</DialogTitle>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas, "Bold dialog")
    const style = getComputedStyle(dialog)
    await expect(style.borderTopWidth).toBe("2px")
    await expect(style.boxShadow).toContain("8px 8px 0px 0px")
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  },
}

const paragraphs = Array.from({ length: 30 }, (_, index) => (
  <p key={index}>
    {index + 1}. The service is provided as is, and features may change as the
    product grows.
  </p>
))

export const BodyOnly: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn")
    return () => warn.mockRestore()
  },
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>
        Release notes
      </DialogTrigger>
      <DialogContent>
        <DialogTitle className="sr-only">Release notes</DialogTitle>
        <DialogBody className="flex flex-col gap-3">{paragraphs}</DialogBody>
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas, "Release notes")
    await expect(dialog).toHaveAccessibleName("Release notes")

    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!
    const border = Number.parseFloat(getComputedStyle(dialog).borderTopWidth)
    const popupBox = dialog.getBoundingClientRect()
    const bodyBox = body.getBoundingClientRect()
    await expect(bodyBox.top).toBeCloseTo(popupBox.top + border, 0)
    await expect(bodyBox.bottom).toBeCloseTo(popupBox.bottom - border, 0)
    await expect(getComputedStyle(body).paddingTop).toBe("24px")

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
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  },
}

export const BodyAndFooter: Story = {
  render: () => (
    <Dialog>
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
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas, "Accept terms")
    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!
    const style = getComputedStyle(body)
    await expect(style.paddingTop).toBe("24px")
    await expect(style.paddingRight).toBe("24px")
    await waitFor(() =>
      expect(getComputedStyle(body).borderBottomColor).not.toBe(
        "rgba(0, 0, 0, 0)"
      )
    )
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Accept" })
    )
    await expectClosed()
  },
}

export const FormAroundBody: Story = {
  render: () => (
    <Dialog>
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
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas, "Rename file")
    const layout = dialog.querySelector<HTMLElement>(
      "[data-slot=dialog-layout]"
    )!
    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!
    const header = dialog.querySelector<HTMLElement>(
      "[data-slot=dialog-header]"
    )!
    await expect(getComputedStyle(layout).paddingTop).toBe("24px")
    await expect(getComputedStyle(layout).paddingBottom).toBe("24px")
    await expect(getComputedStyle(body).paddingTop).toBe("4px")
    await expect(getComputedStyle(body).borderTopWidth).toBe("1px")
    await expect(getComputedStyle(body).paddingRight).toBe("24px")
    await expect(body.getBoundingClientRect().top).toBeGreaterThan(
      header.getBoundingClientRect().bottom
    )
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancel" })
    )
    await expectClosed()
  },
}

export const FormAroundBodyAtEdge: Story = {
  render: () => (
    <Dialog>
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
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas, "Add note")
    const layout = dialog.querySelector<HTMLElement>(
      "[data-slot=dialog-layout]"
    )!
    const body = dialog.querySelector<HTMLElement>("[data-slot=dialog-body]")!
    const border = Number.parseFloat(getComputedStyle(dialog).borderTopWidth)
    await expect(getComputedStyle(layout).paddingTop).toBe("0px")
    await expect(getComputedStyle(body).paddingTop).toBe("24px")
    await expect(getComputedStyle(body).borderTopWidth).toBe("0px")
    await expect(body.getBoundingClientRect().top).toBeCloseTo(
      dialog.getBoundingClientRect().top + border,
      0
    )
    await userEvent.click(within(dialog).getByRole("button", { name: "Done" }))
    await expectClosed()
  },
}

export const MissingTitle: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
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
  play: async ({ canvas }) => {
    await openDialog(canvas, "Untitled")
    await waitFor(() =>
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining("add a <DialogTitle>")
      )
    )
    await userEvent.type(screen.getByRole("textbox", { name: "Note" }), "abc")
    await new Promise((resolve) => requestAnimationFrame(resolve))
    await expect(console.warn).toHaveBeenCalledTimes(1)
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  },
}

const bodyRef = fn()

export const BodyRefStaysAttached: Story = {
  beforeEach: () => bodyRef.mockClear(),
  render: function Example() {
    const [count, setCount] = useState(0)
    return (
      <Dialog>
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
  play: async ({ canvas }) => {
    const dialog = await openDialog(canvas, "Count clicks")
    const body = dialog.querySelector("[data-slot=dialog-body]")
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Clicked 0" })
    )
    await expect(
      within(dialog).getByRole("button", { name: "Clicked 1" })
    ).toBeVisible()
    // A re-render must not detach and re-attach the caller's ref.
    await expect(bodyRef.mock.calls).toEqual([[body]])
  },
}
