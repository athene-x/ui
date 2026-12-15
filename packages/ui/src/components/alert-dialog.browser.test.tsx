import { screen, waitFor, within } from "@testing-library/dom"
import { act } from "react"
import { expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@athene-x/ui/components/alert-dialog"
import { Button } from "@athene-x/ui/components/button"

import { expectClosed, render } from "../internal/test"

// AlertDialog is a wrapper: its look shows in alert-dialog.examples.tsx. This
// test keeps the behaviour we add that no example can show: an action whose
// onClick returns a promise holds the dialog open, loading, until it settles.
// Edge cases the stories had were cut with the owner's scope (recipe
// section I).

test("an action that returns a promise loads and blocks Cancel and Escape until it resolves, then closes", async () => {
  let finish = () => {}
  const deleteRequest = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve
      })
  )
  await render(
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
  )
  const dialog = await screen.findByRole("alertdialog")
  const cancel = within(dialog).getByRole("button", { name: "Cancel" })
  const action = within(dialog).getByRole("button", { name: "Delete" })
  await waitFor(() => expect(cancel).toHaveFocus())
  expect(action).not.toHaveAttribute("aria-busy")

  await userEvent.click(action)
  expect(deleteRequest).toHaveBeenCalledOnce()
  await waitFor(() => expect(action).toHaveAttribute("aria-busy", "true"))
  expect(action).toHaveFocus()
  expect(cancel).toBeDisabled()

  // A second press and Escape do nothing while the request runs.
  await userEvent.keyboard("{Enter}")
  expect(deleteRequest).toHaveBeenCalledOnce()
  await userEvent.keyboard("{Escape}")
  expect(screen.getByRole("alertdialog")).toBe(dialog)

  await act(async () => finish())
  await expectClosed("alertdialog")
})
