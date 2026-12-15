import { waitFor } from "@testing-library/dom"
import syntheticUserEvent from "@testing-library/user-event"
import { useState } from "react"
import { expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import { Button } from "@athene-x/ui/components/button"

import { render, spyOnConsole } from "../internal/test"

// Button is a wrapper: its look shows in button.examples.tsx. These two tests
// keep the behaviour we add that no example can show: `loading` blocks the
// button and announces itself, and `render` keeps a link a link. Edge cases
// the stories had were cut with the owner's scope (recipe section I).

function SaveButton({ onSave }: { onSave: () => void }) {
  const [loading, setLoading] = useState(false)
  return (
    <Button
      loading={loading}
      loadingLabel="Saving"
      onClick={() => {
        onSave()
        setLoading(true)
      }}
    >
      Save changes
    </Button>
  )
}

test("loading marks the button busy, announces its label, keeps focus and takes no more clicks", async () => {
  const onSave = vi.fn()
  const { canvas, container } = await render(<SaveButton onSave={onSave} />)
  const button = canvas.getByRole("button", { name: "Save changes" })
  const announcement = container.querySelector("[aria-live]")!
  expect(announcement).toBeEmptyDOMElement()
  expect(button).not.toHaveAttribute("aria-busy")

  await userEvent.click(button)
  expect(onSave).toHaveBeenCalledOnce()
  await waitFor(() => expect(button).toHaveAttribute("aria-busy", "true"))
  expect(button).toHaveAttribute("aria-disabled", "true")
  expect(announcement).toHaveTextContent("Saving")
  expect(button).toHaveFocus()
  expect(button.querySelector(".animate-spin")).not.toBeNull()

  // No hover or press while loading: pointer events are off, so the click
  // goes through Testing Library's user-event with that check turned off.
  expect(getComputedStyle(button).pointerEvents).toBe("none")
  await syntheticUserEvent.click(button, { pointerEventsCheck: 0 })
  expect(onSave).toHaveBeenCalledOnce()
})

test("render with an anchor and href gives a link, and without href a button", async () => {
  spyOnConsole()
  const onClick = vi.fn()
  const { canvas } = await render(
    <div className="flex gap-2">
      {/* oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/control-has-associated-label */}
      <Button variant="outline" render={<a href="#dashboard" />}>
        Go to dashboard
      </Button>
      {/* oxlint-disable-next-line jsx-a11y/anchor-has-content */}
      <Button render={<a />} onClick={onClick}>
        Archive
      </Button>
    </div>
  )
  const link = canvas.getByRole("link", { name: "Go to dashboard" })
  expect(link.tagName).toBe("A")
  expect(link).toHaveAttribute("href", "#dashboard")
  expect(link).not.toHaveAttribute("type")
  expect(link).not.toHaveAttribute("role")

  // An <a> without href is not a link: as upstream's, it is a button that
  // takes focus and Enter.
  const archive = canvas.getByRole("button", { name: "Archive" })
  expect(archive.tagName).toBe("A")
  expect(archive).toHaveAttribute("tabindex", "0")
  await userEvent.tab()
  await userEvent.tab()
  expect(archive).toHaveFocus()
  await userEvent.keyboard("{Enter}")
  expect(onClick).toHaveBeenCalledOnce()

  expect(console.error).not.toHaveBeenCalled()
  expect(console.warn).not.toHaveBeenCalled()
})
