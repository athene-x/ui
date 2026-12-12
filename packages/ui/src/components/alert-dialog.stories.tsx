import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconTrash } from "@tabler/icons-react"
import { cn } from "cn"
import { useRef, useState } from "react"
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

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@athene-x/ui/components/alert-dialog"
import { Button } from "@athene-x/ui/components/button"

import {
  expectClosed,
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
  spyOnConsole,
  wait,
} from "../internal/story"

const meta = {
  title: "Components/AlertDialog",
  component: AlertDialog,
} satisfies Meta<typeof AlertDialog>

export default meta
type Story = StoryObj<typeof meta>

// Every story holds one dialog open with `defaultOpen`, so axe checks the
// dialog itself and a second one never hides the first from it.
//
// The stories leave out upstream's `destructive` Button variant: its rule
// fails color-contrast in light mode in most styles, recorded as
// AlertDialogLight's axe exception in src/examples (the trigger of its
// "Destructive" example). The confirm buttons here use `default` instead.

async function findAlert(): Promise<HTMLElement> {
  const dialog = await screen.findByRole("alertdialog")
  // Measure after the zoom-in, not halfway through it.
  await Promise.all(
    dialog.getAnimations().map((animation) => animation.finished)
  )
  return dialog
}

const onDiscard = fn()

export const Default: Story = {
  beforeEach: () => onDiscard.mockClear(),
  render: () => (
    <AlertDialog defaultOpen>
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Discard draft
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Discard this draft?</AlertDialogTitle>
          <AlertDialogDescription>
            Your changes since the last save will be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep editing</AlertDialogCancel>
          <AlertDialogAction onClick={onDiscard}>Discard</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findAlert()
    await expect(dialog).toHaveAccessibleName("Discard this draft?")
    await expect(dialog).toHaveAccessibleDescription(
      "Your changes since the last save will be lost."
    )
    await expect(dialog).toHaveAttribute("data-size", "default")
    await expect(dialog).toHaveAttribute("data-spacing", "default")

    // Cancel gets focus, so Enter right after opening is harmless.
    const cancel = within(dialog).getByRole("button", { name: "Keep editing" })
    await waitFor(() => expect(cancel).toHaveFocus())

    // Clicking the backdrop doesn't dismiss an alert dialog.
    await userEvent.click(document.body)
    await expect(screen.getByRole("alertdialog")).toBeInTheDocument()

    // As in upstream, a handler that returns nothing leaves the dialog to
    // the caller, and the button is a plain button: no loading wrapper.
    const action = within(dialog).getByRole("button", { name: "Discard" })
    await expect(action.querySelector('[data-slot="button-label"]')).toBeNull()
    await expect(dialog.querySelector("[aria-live]")).toBeNull()
    await userEvent.click(action)
    await expect(onDiscard).toHaveBeenCalledOnce()
    await expect(action).not.toHaveAttribute("aria-busy")
    await expect(screen.getByRole("alertdialog")).toBeInTheDocument()

    await userEvent.click(cancel)
    await expectClosed("alertdialog")
  }),
}

export const Destructive: Story = {
  render: () => (
    <AlertDialog defaultOpen>
      <AlertDialogTrigger
        render={<Button variant="outline" startIcon={<IconTrash />} />}
      >
        Delete workspace
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia variant="destructive">
            <IconTrash />
          </AlertDialogMedia>
          <AlertDialogTitle>Delete this workspace?</AlertDialogTitle>
          <AlertDialogDescription>
            All customers, invoices and settings will be removed. This can't be
            undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findAlert()
    const media = dialog.querySelector<HTMLElement>(
      "[data-slot=alert-dialog-media]"
    )!
    const title = within(dialog).getByRole("heading").getBoundingClientRect()

    // The icon sits beside the text (nova's default size).
    await expect(media.getBoundingClientRect().right).toBeLessThanOrEqual(
      title.left
    )
    // It is decoration, so it is hidden from assistive technology, and it
    // has no `data-variant`.
    await expect(media).toHaveAttribute("aria-hidden", "true")
    await expect(media).not.toHaveAttribute("data-variant")

    // The destructive variant has its own background, not the muted one.
    const muted = document.createElement("div")
    muted.style.background = "var(--muted)"
    document.body.append(muted)
    await expect(getComputedStyle(media).backgroundColor).not.toBe(
      getComputedStyle(muted).backgroundColor
    )
    muted.remove()

    await userEvent.keyboard("{Escape}")
    await expectClosed("alertdialog")
  }),
}

export const MediaIsDecoration: Story = {
  render: () => (
    <AlertDialog defaultOpen>
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Remove access
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia data-testid="plain">
            <IconTrash />
          </AlertDialogMedia>
          <AlertDialogTitle>Remove access?</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction>Remove</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findAlert()
    const media = within(dialog).getByTestId("plain")
    await expect(media).toHaveAttribute("aria-hidden", "true")
    await expect(media).toHaveAttribute("data-slot", "alert-dialog-media")
    await expect(
      [...media.getAttributeNames()].filter((name) => name.startsWith("data-"))
    ).toEqual(["data-slot", "data-testid"])
  }),
}

const deleteRequest = fn(() => wait(400))

export const AsyncAction: Story = {
  beforeEach: () => deleteRequest.mockClear(),
  render: () => (
    <AlertDialog defaultOpen>
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Delete customer
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Jane Cooper?</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={deleteRequest}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findAlert()
    const cancel = within(dialog).getByRole("button", { name: "Cancel" })
    const action = within(dialog).getByRole("button", { name: "Delete" })
    const before = action.getBoundingClientRect()

    await userEvent.click(action)
    await expect(deleteRequest).toHaveBeenCalledOnce()
    // The button is not replaced while it loads: the same element keeps
    // focus and size.
    await expect(within(dialog).getByRole("button", { name: "Delete" })).toBe(
      action
    )
    await expect(action).toHaveAttribute("aria-busy", "true")
    await expect(action).toHaveFocus()
    await expect(action.getBoundingClientRect().width).toBe(before.width)
    await expect(action.getBoundingClientRect().height).toBe(before.height)
    await expect(cancel).toBeDisabled()

    // A second press does nothing while it runs (it keeps focus, so Enter
    // reaches it; a click would not, the button ignores the pointer).
    await userEvent.keyboard("{Enter}")
    await expect(deleteRequest).toHaveBeenCalledOnce()

    // Escape is ignored until the request settles.
    await userEvent.keyboard("{Escape}")
    await expect(screen.getByRole("alertdialog")).toBeInTheDocument()

    await expectClosed("alertdialog")
  }),
}

function FailingAction() {
  const [error, setError] = useState<string>()

  return (
    <AlertDialog defaultOpen onOpenChange={() => setError(undefined)}>
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Cancel subscription
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel your subscription?</AlertDialogTitle>
          <AlertDialogDescription>
            You keep access until the end of the billing period.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel>Keep subscription</AlertDialogCancel>
          <AlertDialogAction
            onClick={async (event) => {
              await wait(200)
              // The request failed: stay open and say why.
              event.preventDefault()
              setError("Couldn't reach the server. Try again.")
            }}
          >
            Cancel subscription
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export const ActionFails: Story = {
  render: () => <FailingAction />,
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findAlert()
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancel subscription" })
    )

    await expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Couldn't reach the server."
    )
    await expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    await expect(
      within(dialog).getByRole("button", { name: "Keep subscription" })
    ).toBeEnabled()
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Cancel subscription" })
      ).not.toHaveAttribute("aria-busy")
    )

    await userEvent.keyboard("{Escape}")
    await expectClosed("alertdialog")
  }),
}

const onOpenChange = fn()
const onSignOut = fn()

function SignOut() {
  const [open, setOpen] = useState(true)

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        setOpen(next)
      }}
    >
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Sign out everywhere
      </AlertDialogTrigger>
      <AlertDialogContent size="sm" spacing="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out of every device?</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Stay signed in</AlertDialogCancel>
          <AlertDialogAction onClick={onSignOut}>Sign out</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export const Controlled: Story = {
  beforeEach: () => {
    onOpenChange.mockClear()
    onSignOut.mockClear()
  },
  render: () => <SignOut />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", {
      hidden: true,
      name: "Sign out everywhere",
    })
    const dialog = await findAlert()
    await expect(dialog).toHaveAttribute("data-size", "sm")
    await expect(dialog).toHaveAttribute("data-spacing", "sm")
    // nova's padding is 16px; `sm` is the step below, 12px.
    await expect(getComputedStyle(dialog).paddingLeft).toBe("12px")

    const cancel = within(dialog).getByRole("button", {
      name: "Stay signed in",
    })
    const action = within(dialog).getByRole("button", { name: "Sign out" })
    await waitFor(() => expect(cancel).toHaveFocus())
    await userEvent.tab()
    await expect(action).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(cancel).toHaveFocus()

    // A handler that returns nothing leaves a controlled dialog to its
    // parent, as upstream's does: it stays open and is not asked to close.
    await userEvent.click(action)
    await expect(onSignOut).toHaveBeenCalledOnce()
    await expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    await expect(onOpenChange).not.toHaveBeenCalled()

    await userEvent.click(cancel)
    await expectClosed("alertdialog")
    await expect(onOpenChange.mock.calls).toEqual([[false]])
    await waitFor(() => expect(trigger).toHaveFocus())
  }),
}

const failingRequest = fn(async () => {
  await wait(100)
  throw new Error("Request failed")
})

// A rejection the caller does not handle reaches the window, as it does from
// an async onClick on upstream's plain button. The story takes it over so the
// test run stays clean, and keeps it to assert on.
function captureRejections() {
  const rejections: PromiseRejectionEvent[] = []
  const record = (event: PromiseRejectionEvent) => {
    event.preventDefault()
    rejections.push(event)
  }
  window.addEventListener("unhandledrejection", record)
  return {
    rejections,
    stop: () => window.removeEventListener("unhandledrejection", record),
  }
}

// Storybook's preview logs a rejection that reaches the window with
// console.error, the event as its only argument. Anything else logged would
// be ours (or React's).
async function expectOnlyTheRejectionLogged() {
  const calls = (console.error as unknown as { mock: { calls: unknown[][] } })
    .mock.calls
  await expect(
    calls.every(
      ([first, ...rest]) =>
        first instanceof PromiseRejectionEvent && rest.length === 0
    )
  ).toBe(true)
}

let captured: ReturnType<typeof captureRejections> | undefined

export const ActionRejects: Story = {
  beforeEach: () => {
    failingRequest.mockClear()
    captured = captureRejections()
    const error = spyOn(console, "error")
    const warn = spyOn(console, "warn")
    return () => {
      captured?.stop()
      error.mockRestore()
      warn.mockRestore()
    }
  },
  render: () => (
    <AlertDialog defaultOpen>
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Archive project
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Archive this project?</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={failingRequest}>
            Archive
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findAlert()
    const cancel = within(dialog).getByRole("button", { name: "Cancel" })
    const action = within(dialog).getByRole("button", { name: "Archive" })

    await userEvent.click(action)
    await expect(action).toHaveAttribute("aria-busy", "true")
    await waitFor(() => expect(action).not.toHaveAttribute("aria-busy"))
    // Still the element it was before, during and after the request.
    await expect(within(dialog).getByRole("button", { name: "Archive" })).toBe(
      action
    )
    await expect(failingRequest).toHaveBeenCalledOnce()
    await expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    await expect(cancel).toBeEnabled()
    // The button is usable again, and keeps focus.
    await expect(action).toHaveFocus()

    // The caller's error surfaced once, untouched, and we logged nothing.
    await waitFor(() => expect(captured!.rejections).toHaveLength(1))
    await expect(captured!.rejections[0]!.reason).toEqual(
      new Error("Request failed")
    )
    await expect(console.warn).not.toHaveBeenCalled()
    await expectOnlyTheRejectionLogged()

    // The dialog is usable again: Escape closes it.
    await userEvent.keyboard("{Escape}")
    await expectClosed("alertdialog")
  }),
}

const onUnmountedOpenChange = fn()

function Unmounting({ rejects }: { rejects?: boolean }) {
  const [shown, setShown] = useState(true)
  return (
    <>
      {/* Drives the story from its play function; nobody sees or presses it. */}
      <button
        type="button"
        hidden
        data-testid="unmount"
        onClick={() => setShown(false)}
      >
        Unmount
      </button>
      {shown && (
        <AlertDialog defaultOpen onOpenChange={onUnmountedOpenChange}>
          <AlertDialogTrigger render={<Button variant="outline" />}>
            Delete file
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this file?</AlertDialogTitle>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={async () => {
                  await wait(300)
                  if (rejects) throw new Error("Delete failed")
                }}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  )
}

async function deleteThenUnmount(canvas: ReturnType<typeof within>) {
  const dialog = await findAlert()
  await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }))
  canvas.getByTestId("unmount").click()
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
  // Let the request finish after the dialog is gone.
  await wait(400)
}

export const UnmountedWhilePending: Story = {
  beforeEach: () => {
    onUnmountedOpenChange.mockClear()
    return spyOnConsole()
  },
  render: () => <Unmounting />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await deleteThenUnmount(canvas)
    // Nothing runs on the dialog that is gone: it is not asked to close.
    await expect(onUnmountedOpenChange).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
    await expect(console.warn).not.toHaveBeenCalled()
  }),
}

export const RejectedAfterUnmount: Story = {
  beforeEach: () => {
    onUnmountedOpenChange.mockClear()
    captured = captureRejections()
    const restore = spyOnConsole()
    return () => {
      captured?.stop()
      restore()
    }
  },
  render: () => <Unmounting rejects />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await deleteThenUnmount(canvas)
    // The caller's error still surfaces, once, and we add nothing to it.
    await expect(captured!.rejections).toHaveLength(1)
    await expect(captured!.rejections[0]!.reason).toEqual(
      new Error("Delete failed")
    )
    await expect(onUnmountedOpenChange).not.toHaveBeenCalled()
    await expectOnlyTheRejectionLogged()
    await expect(console.warn).not.toHaveBeenCalled()
  }),
}

// The parent closes the dialog while the action runs and opens it again
// before the request ends. The action that started it is gone when it ends,
// so its resolve does not close the new opening, and the dialog is not stuck.
const PARENT_REQUEST_MS = 1000

function ParentCloses() {
  const [open, setOpen] = useState(true)
  return (
    <>
      <div hidden>
        <button
          type="button"
          data-testid="close"
          onClick={() => setOpen(false)}
        >
          Close
        </button>
        <button
          type="button"
          data-testid="reopen"
          onClick={() => setOpen(true)}
        >
          Reopen
        </button>
      </div>
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          onUnmountedOpenChange(next)
          setOpen(next)
        }}
      >
        <AlertDialogTrigger render={<Button variant="outline" />}>
          Delete file
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this file?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => wait(PARENT_REQUEST_MS)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export const ClosedByParentWhilePending: Story = {
  beforeEach: () => {
    onUnmountedOpenChange.mockClear()
    return spyOnConsole()
  },
  render: () => <ParentCloses />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const dialog = await findAlert()
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Delete" })
    )
    canvas.getByTestId("close").click()
    await expectClosed("alertdialog")

    // Opened again while the request still runs: the new action shows it.
    canvas.getByTestId("reopen").click()
    const reopened = await findAlert()
    const action = within(reopened).getByRole("button", { name: "Delete" })
    await expect(action).toHaveAttribute("aria-busy", "true")
    await waitFor(() => expect(action).not.toHaveAttribute("aria-busy"), {
      timeout: PARENT_REQUEST_MS + 1000,
    })
    // The request ended: the new opening stays open, and nobody asked the
    // dialog to close.
    await wait(100)
    await expect(screen.getByRole("alertdialog")).toBe(reopened)
    await expect(onUnmountedOpenChange).not.toHaveBeenCalled()

    // Pending was reset, so Escape is not blocked.
    await userEvent.keyboard("{Escape}")
    await expectClosed("alertdialog")
    await expect(onUnmountedOpenChange.mock.calls).toEqual([[false]])
    await expect(console.error).not.toHaveBeenCalled()
  }),
}

export const CancelWithRef: Story = {
  render: function Example() {
    const cancel = useRef<HTMLButtonElement>(null)
    const [text, setText] = useState("")
    return (
      <AlertDialog defaultOpen>
        <AlertDialogTrigger render={<Button variant="outline" />}>
          Remove member
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this member?</AlertDialogTitle>
            <AlertDialogDescription>
              They lose access straight away.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="sm:flex-row-reverse sm:justify-start">
            <AlertDialogAction
              onClick={() => {
                setText(cancel.current?.textContent ?? "no ref")
              }}
            >
              Remove
            </AlertDialogAction>
            <AlertDialogCancel ref={cancel}>Keep</AlertDialogCancel>
          </AlertDialogFooter>
          <output>{text}</output>
        </AlertDialogContent>
      </AlertDialog>
    )
  },
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findAlert()
    // Cancel comes after Action in the DOM and still gets focus first. The
    // caller's ref must not take the place of the one that sends it there.
    await waitFor(() =>
      expect(within(dialog).getByRole("button", { name: "Keep" })).toHaveFocus()
    )
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Remove" })
    )
    await expect(within(dialog).getByRole("status")).toHaveTextContent("Keep")
  }),
}

function OwnInitialFocus() {
  const action = useRef<HTMLButtonElement>(null)
  return (
    <AlertDialog defaultOpen>
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Reset settings
      </AlertDialogTrigger>
      <AlertDialogContent initialFocus={action}>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset all settings?</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction ref={action}>Reset</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export const OwnInitialFocusWins: Story = {
  render: () => <OwnInitialFocus />,
  play: referencePlay<Story["play"]>(async () => {
    const dialog = await findAlert()
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Reset" })
      ).toHaveFocus()
    )
  }),
}

// A touch open, as Base UI sees one: a pointerdown and a click whose
// pointerType is "touch", sent to the trigger.
function openByTouch(trigger: HTMLElement) {
  const init = { bubbles: true, pointerType: "touch", isPrimary: true }
  trigger.dispatchEvent(new PointerEvent("pointerdown", init))
  trigger.dispatchEvent(
    new PointerEvent("click", { ...init, detail: 1, button: 0 })
  )
}

function TouchDialog({ cancel }: { cancel: boolean }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Open
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave this page?</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          {cancel && <AlertDialogCancel>Stay</AlertDialogCancel>}
          <AlertDialogAction>Leave</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Cancel's first focus is not for a touch open: as in upstream the popup
// takes focus, so the keyboard does not open.
export const TouchOpenWithoutCancel: Story = {
  render: () => <TouchDialog cancel={false} />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    openByTouch(canvas.getByRole("button", { name: "Open" }))
    const dialog = await findAlert()
    await waitFor(() => expect(dialog).toHaveFocus())
  }),
}

export const TouchOpenWithCancel: Story = {
  render: () => <TouchDialog cancel />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    openByTouch(canvas.getByRole("button", { name: "Open" }))
    const dialog = await findAlert()
    await waitFor(() => expect(dialog).toHaveFocus())
    await expect(
      within(dialog).getByRole("button", { name: "Stay" })
    ).not.toHaveFocus()
  }),
}

// With a mouse and no Cancel, upstream's default: the first tabbable element.
export const MouseOpenWithoutCancel: Story = {
  render: () => <TouchDialog cancel={false} />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Open" }))
    const dialog = await findAlert()
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Leave" })
      ).toHaveFocus()
    )
  }),
}

// Without a surrounding <AlertDialog> the parts do what upstream's do; ours
// add no check of their own. Not rendered: it would throw in Base UI.

// Upstream's alert dialog parts, copied from its alert-dialog.tsx
// (scripts/replicas.test.ts keeps the copy equal), to compare with.
// upstream-replica: alert-dialog AlertDialog AlertDialogPortal AlertDialogOverlay AlertDialogContent AlertDialogHeader AlertDialogFooter AlertDialogTitle AlertDialogDescription AlertDialogAction AlertDialogCancel
function UpstreamAlertDialog({ ...props }: AlertDialogPrimitive.Root.Props) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />
}

function UpstreamAlertDialogPortal({
  ...props
}: AlertDialogPrimitive.Portal.Props) {
  return (
    <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
  )
}

function UpstreamAlertDialogOverlay({
  className,
  ...props
}: AlertDialogPrimitive.Backdrop.Props) {
  return (
    <AlertDialogPrimitive.Backdrop
      data-slot="alert-dialog-overlay"
      className={cn(
        "cn-alert-dialog-overlay fixed inset-0 isolate z-50",
        className
      )}
      {...props}
    />
  )
}

function UpstreamAlertDialogContent({
  className,
  size = "default",
  ...props
}: AlertDialogPrimitive.Popup.Props & {
  size?: "default" | "sm"
}) {
  return (
    <UpstreamAlertDialogPortal>
      <UpstreamAlertDialogOverlay />
      <AlertDialogPrimitive.Popup
        data-slot="alert-dialog-content"
        data-size={size}
        className={cn(
          "cn-alert-dialog-content group/alert-dialog-content fixed top-1/2 left-1/2 z-50 grid w-full -translate-x-1/2 -translate-y-1/2 outline-none",
          className
        )}
        {...props}
      />
    </UpstreamAlertDialogPortal>
  )
}

function UpstreamAlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("cn-alert-dialog-header", className)}
      {...props}
    />
  )
}

function UpstreamAlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "cn-alert-dialog-footer flex flex-col-reverse gap-2 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

function UpstreamAlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn("cn-alert-dialog-title cn-font-heading", className)}
      {...props}
    />
  )
}

function UpstreamAlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn("cn-alert-dialog-description", className)}
      {...props}
    />
  )
}

function UpstreamAlertDialogAction({
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      data-slot="alert-dialog-action"
      className={cn("cn-alert-dialog-action", className)}
      {...props}
    />
  )
}

function UpstreamAlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  ...props
}: AlertDialogPrimitive.Close.Props &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <AlertDialogPrimitive.Close
      data-slot="alert-dialog-cancel"
      className={cn("cn-alert-dialog-cancel", className)}
      render={<Button variant={variant} size={size} />}
      {...props}
    />
  )
}
// end upstream-replica

function OursAndUpstream() {
  const [which, setWhich] = useState(0)
  return (
    <>
      {/* Drives the story from its play function; nobody sees or presses it. */}
      <button
        type="button"
        hidden
        data-testid="show-upstream"
        onClick={() => setWhich(1)}
      >
        Upstream
      </button>
      <AlertDialog open={which === 0}>
        <AlertDialogContent data-testid="ours">
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this draft?</AlertDialogTitle>
            <AlertDialogDescription>
              Your changes since the last save will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction>Discard</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <UpstreamAlertDialog open={which === 1}>
        <UpstreamAlertDialogContent data-testid="upstream">
          <UpstreamAlertDialogHeader>
            <UpstreamAlertDialogTitle>
              Discard this draft?
            </UpstreamAlertDialogTitle>
            <UpstreamAlertDialogDescription>
              Your changes since the last save will be lost.
            </UpstreamAlertDialogDescription>
          </UpstreamAlertDialogHeader>
          <UpstreamAlertDialogFooter>
            <UpstreamAlertDialogCancel>Keep editing</UpstreamAlertDialogCancel>
            <UpstreamAlertDialogAction>Discard</UpstreamAlertDialogAction>
          </UpstreamAlertDialogFooter>
        </UpstreamAlertDialogContent>
      </UpstreamAlertDialog>
    </>
  )
}

/** Waits for the first focus inside the dialog and the transitions it starts. */
async function focused(dialog: HTMLElement) {
  await waitFor(() =>
    expect(dialog).toContainElement(document.activeElement as HTMLElement)
  )
  await Promise.all(
    dialog
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished)
  )
}

// Runs in every style. With upstream's props only, the alert dialog renders
// as upstream's: the same attributes on the content plus `data-spacing`, the
// same element focused first, and the same computed style and box for the
// content and every part inside it. (AlertDialogMedia is left out: its
// aria-hidden is an a11y fix, see MediaIsDecoration.)
export const AlertDialogMatchesUpstream: Story = {
  render: () => <OursAndUpstream />,
  play: async ({ canvas }) => {
    const ours = await findAlert()
    await expect(ours).toHaveAttribute("data-testid", "ours")
    await focused(ours)
    const oursNames = ours.getAttributeNames()
    const oursFocus = document.activeElement?.textContent
    const oursSnapshot = snapshot(ours)

    canvas.getByTestId("show-upstream").click()
    await waitFor(() =>
      expect(screen.getByRole("alertdialog")).toHaveAttribute(
        "data-testid",
        "upstream"
      )
    )
    const upstream = await findAlert()
    await focused(upstream)
    await expect(new Set(oursNames)).toEqual(
      new Set([...upstream.getAttributeNames(), "data-spacing"])
    )
    await expect(oursFocus).toBe(document.activeElement?.textContent)
    await expectSameSnapshot(oursSnapshot, snapshot(upstream))
  },
}

const spacingCases = [
  { name: "default", spacing: "default", size: "default" },
  { name: "sm", spacing: "sm", size: "default" },
  { name: "size sm with sm", spacing: "sm", size: "sm" },
] as const

function FooterCases() {
  const [index, setIndex] = useState(0)
  const { spacing, size } = spacingCases[index]!
  return (
    <>
      {/* Drives the story from its play function; nobody sees or presses it. */}
      <div hidden>
        {spacingCases.map((_, next) => (
          <button
            key={next}
            type="button"
            data-testid={`case-${next}`}
            onClick={() => setIndex(next)}
          >
            {next}
          </button>
        ))}
      </div>
      <AlertDialog defaultOpen>
        <AlertDialogTrigger render={<Button variant="outline" />}>
          Leave page
        </AlertDialogTrigger>
        <AlertDialogContent size={size} spacing={spacing}>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave this page?</AlertDialogTitle>
            <AlertDialogDescription>
              Anything you have not saved will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay</AlertDialogCancel>
            <AlertDialogAction>Leave</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

// Runs in every style. Where a style's footer has its own background (nova's
// reaches the edges of the content with negative margins), it must still
// reach them when the padding is one step smaller.
export const FooterSpansTheContent: Story = {
  render: () => <FooterCases />,
  play: async ({ canvas }) => {
    const dialog = await findAlert()
    const titleDistance: number[] = []
    for (const [index, { name }] of spacingCases.entries()) {
      canvas.getByTestId(`case-${index}`).click()
      await waitFor(() =>
        expect(dialog).toHaveAttribute(
          "data-spacing",
          spacingCases[index]!.spacing
        )
      )
      // A change of padding can be animated; measure once it has settled.
      await Promise.all(
        dialog
          .getAnimations({ subtree: true })
          .map((animation) => animation.finished)
      )
      const content = dialog.getBoundingClientRect()
      const style = getComputedStyle(dialog)
      const inner = {
        left: content.left + Number.parseFloat(style.borderLeftWidth),
        right: content.right - Number.parseFloat(style.borderRightWidth),
        bottom: content.bottom - Number.parseFloat(style.borderBottomWidth),
      }
      const footer = dialog.querySelector<HTMLElement>(
        "[data-slot=alert-dialog-footer]"
      )!
      const box = footer.getBoundingClientRect()
      if (getComputedStyle(footer).backgroundColor !== "rgba(0, 0, 0, 0)") {
        await expect(
          Math.abs(box.left - inner.left),
          `${name}: left`
        ).toBeLessThanOrEqual(1)
        await expect(
          Math.abs(box.right - inner.right),
          `${name}: right`
        ).toBeLessThanOrEqual(1)
        await expect(
          Math.abs(box.bottom - inner.bottom),
          `${name}: bottom`
        ).toBeLessThanOrEqual(1)
      }
      titleDistance.push(
        within(dialog).getByRole("heading").getBoundingClientRect().top -
          content.top
      )
    }
    await expect(titleDistance[1]!).toBeLessThan(titleDistance[0]!)
    // `size="sm"` does not change the spacing.
    await expect(titleDistance[2]!).toBe(titleDistance[1]!)
  },
}

function Spaced({ size, media }: { size: "default" | "sm"; media?: boolean }) {
  return (
    <AlertDialog defaultOpen>
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Delete project
      </AlertDialogTrigger>
      <AlertDialogContent size={size} spacing="sm">
        <AlertDialogHeader>
          {media && (
            <AlertDialogMedia variant="destructive">
              <IconTrash />
            </AlertDialogMedia>
          )}
          <AlertDialogTitle>Delete this project?</AlertDialogTitle>
          <AlertDialogDescription>
            Everything in it is removed for good.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export const Matrix: Story = {
  render: () => <Spaced size="default" media />,
}

export const MatrixDark: Story = inDark(Matrix)

export const MatrixSmall: Story = {
  render: () => <Spaced size="sm" media />,
}

export const MatrixSmallDark: Story = inDark(MatrixSmall)
