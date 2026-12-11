import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconTrash } from "@tabler/icons-react"
import { useRef, useState } from "react"
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test"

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

const meta = {
  title: "Components/AlertDialog",
  component: AlertDialog,
} satisfies Meta<typeof AlertDialog>

export default meta
type Story = StoryObj<typeof meta>

async function openAlert(
  canvas: ReturnType<typeof within>,
  name: string
): Promise<HTMLElement> {
  await userEvent.click(canvas.getByRole("button", { name }))
  const dialog = await screen.findByRole("alertdialog")
  // Measure after the zoom-in, not halfway through it.
  await Promise.all(
    dialog.getAnimations().map((animation) => animation.finished)
  )
  return dialog
}

async function expectClosed() {
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const onDelete = fn()

export const Default: Story = {
  beforeEach: () => onDelete.mockClear(),
  render: () => (
    <AlertDialog>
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
          <AlertDialogAction onClick={onDelete}>Discard</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  play: async ({ canvas }) => {
    const dialog = await openAlert(canvas, "Discard draft")
    await expect(dialog).toHaveAccessibleName("Discard this draft?")
    await expect(dialog).toHaveAccessibleDescription(
      "Your changes since the last save will be lost."
    )

    // Cancel gets focus, so Enter right after opening is harmless.
    const cancel = within(dialog).getByRole("button", { name: "Keep editing" })
    await waitFor(() => expect(cancel).toHaveFocus())

    // Clicking the backdrop doesn't dismiss an alert dialog.
    await userEvent.click(document.body)
    await expect(screen.getByRole("alertdialog")).toBeInTheDocument()

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Discard" })
    )
    await expect(onDelete).toHaveBeenCalledOnce()
    await expectClosed()
  },
}

export const Destructive: Story = {
  render: () => (
    <AlertDialog>
      <AlertDialogTrigger
        render={<Button variant="destructive" startIcon={<IconTrash />} />}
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
          <AlertDialogAction variant="destructive">Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  play: async ({ canvas }) => {
    const dialog = await openAlert(canvas, "Delete workspace")
    const media = dialog.querySelector("[data-slot=alert-dialog-media]")!
    const title = within(dialog).getByRole("heading").getBoundingClientRect()
    const description = within(dialog)
      .getByText(/All customers/)
      .getBoundingClientRect()

    // The icon sits beside the text, which stays in one column.
    await expect(media.getBoundingClientRect().right).toBeLessThanOrEqual(
      title.left
    )
    await expect(description.left).toBe(title.left)
    await expect(media).toHaveAttribute("aria-hidden", "true")

    await userEvent.keyboard("{Escape}")
    await expectClosed()
  },
}

const deleteRequest = fn(() => wait(400))

export const AsyncAction: Story = {
  beforeEach: () => deleteRequest.mockClear(),
  render: () => (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive" />}>
        Delete customer
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Jane Cooper?</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={deleteRequest}>
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  play: async ({ canvas }) => {
    const dialog = await openAlert(canvas, "Delete customer")
    const action = within(dialog).getByRole("button", { name: "Delete" })
    const cancel = within(dialog).getByRole("button", { name: "Cancel" })

    await userEvent.click(action)
    await expect(deleteRequest).toHaveBeenCalledOnce()
    await expect(action).toHaveAttribute("aria-busy", "true")
    await expect(cancel).toBeDisabled()

    // Escape is ignored until the request settles.
    await userEvent.keyboard("{Escape}")
    await expect(screen.getByRole("alertdialog")).toBeInTheDocument()

    await expectClosed()
  },
}

function FailingAction() {
  const [error, setError] = useState<string>()

  return (
    <AlertDialog onOpenChange={() => setError(undefined)}>
      <AlertDialogTrigger render={<Button variant="destructive" />}>
        Cancel subscription
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel your subscription?</AlertDialogTitle>
          <AlertDialogDescription>
            You keep access until the end of the billing period.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Keep subscription</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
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
  play: async ({ canvas }) => {
    const dialog = await openAlert(canvas, "Cancel subscription")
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

    await userEvent.keyboard("{Escape}")
    await expectClosed()
  },
}

const onOpenChange = fn()

function SignOut() {
  const [open, setOpen] = useState(false)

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
      <AlertDialogContent width="default" size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out of every device?</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Stay signed in</AlertDialogCancel>
          <AlertDialogAction onClick={(event) => event.preventDefault()}>
            Sign out
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export const Controlled: Story = {
  beforeEach: () => onOpenChange.mockClear(),
  render: () => <SignOut />,
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Sign out everywhere" })
    const dialog = await openAlert(canvas, "Sign out everywhere")
    await expect(onOpenChange.mock.calls).toEqual([[true]])
    await expect(dialog).toHaveAttribute("data-width", "default")
    await expect(dialog).toHaveAttribute("data-size", "sm")
    await expect(getComputedStyle(dialog).maxWidth).toBe("512px")
    await expect(getComputedStyle(dialog).paddingLeft).toBe("16px")

    const cancel = within(dialog).getByRole("button", {
      name: "Stay signed in",
    })
    const action = within(dialog).getByRole("button", { name: "Sign out" })
    await waitFor(() => expect(cancel).toHaveFocus())
    await userEvent.tab()
    await expect(action).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(cancel).toHaveFocus()

    // A handler that prevents the default keeps the dialog open.
    await userEvent.click(action)
    await expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    await expect(onOpenChange).toHaveBeenCalledOnce()

    await userEvent.click(cancel)
    await expectClosed()
    await expect(onOpenChange.mock.calls).toEqual([[true], [false]])
    await waitFor(() => expect(trigger).toHaveFocus())
  },
}

const failingRequest = fn(async () => {
  await wait(100)
  throw new Error("Request failed")
})

// The rejection reaches the window on purpose; keep it out of the test run.
function ignoreRejection(event: PromiseRejectionEvent) {
  event.preventDefault()
  event.stopImmediatePropagation()
}

export const ActionRejects: Story = {
  beforeEach: () => {
    failingRequest.mockClear()
    window.addEventListener("unhandledrejection", ignoreRejection, true)
    return () =>
      window.removeEventListener("unhandledrejection", ignoreRejection, true)
  },
  render: () => (
    <AlertDialog>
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
  play: async ({ canvas }) => {
    const dialog = await openAlert(canvas, "Archive project")
    const action = within(dialog).getByRole("button", { name: "Archive" })
    const cancel = within(dialog).getByRole("button", { name: "Cancel" })

    await userEvent.click(action)
    await expect(action).toHaveAttribute("aria-busy", "true")
    await waitFor(() => expect(action).not.toHaveAttribute("aria-busy"))
    await expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    await expect(cancel).toBeEnabled()

    // The dialog is usable again: Escape closes it.
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  },
}

export const CancelWithRef: Story = {
  render: function Example() {
    const cancel = useRef<HTMLButtonElement>(null)
    const [text, setText] = useState("")
    return (
      <AlertDialog>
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
              onClick={(event) => {
                event.preventDefault()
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
  play: async ({ canvas }) => {
    const dialog = await openAlert(canvas, "Remove member")
    // The caller's ref must not take the place of the one that sends
    // focus to the safe choice.
    await waitFor(() =>
      expect(within(dialog).getByRole("button", { name: "Keep" })).toHaveFocus()
    )
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Remove" })
    )
    await expect(within(dialog).getByRole("status")).toHaveTextContent("Keep")
  },
}
