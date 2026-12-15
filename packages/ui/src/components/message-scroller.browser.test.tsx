import { waitFor } from "@testing-library/dom"
import { expect, test } from "vitest"
import { userEvent } from "vitest/browser"

import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@athene-x/ui/components/message-scroller"

import { render } from "../internal/test"

// MessageScroller is a wrapper: its outline look and empty state show in
// message-scroller.examples.tsx. This test keeps the a11y fix no screenshot
// can show: upstream's primitive blurs the jump button it hides, which drops
// the focus to the page; ours hands it to the viewport. Edge cases the
// stories had were cut with the owner's scope (recipe section I).

test("a jump button that held the focus hands it to the viewport, and one that did not leaves the focus alone", async () => {
  const { canvas } = await render(
    <div className="grid w-56 gap-2">
      <MessageScrollerProvider defaultScrollPosition="end">
        <MessageScroller className="h-44">
          <MessageScrollerViewport>
            <MessageScrollerContent>
              {Array.from({ length: 8 }, (_, index) => (
                <MessageScrollerItem messageId={String(index + 1)} key={index}>
                  <p className="min-h-12">Message {index + 1}</p>
                </MessageScrollerItem>
              ))}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton direction="start" behavior="instant" />
          <MessageScrollerButton behavior="instant" />
        </MessageScroller>
      </MessageScrollerProvider>
      <button type="button">Elsewhere</button>
    </div>
  )
  const viewport = canvas.getByRole("region", { name: "Messages" })
  const toStart = canvas.getByRole("button", { name: "Scroll to start" })
  const toEnd = canvas.getByRole("button", { name: "Scroll to end" })

  // Opened at the end: only the jump to the start shows.
  await waitFor(() => expect(toStart).toHaveAttribute("data-active", "true"))
  toStart.focus()
  await userEvent.keyboard("{Enter}")
  await waitFor(() => expect(viewport.scrollTop).toBe(0))
  await waitFor(() => expect(toStart).toHaveAttribute("data-active", "false"))
  expect(viewport).toHaveFocus()

  await waitFor(() => expect(toEnd).toHaveAttribute("data-active", "true"))
  toEnd.focus()
  await userEvent.keyboard(" ")
  await waitFor(() => expect(toEnd).toHaveAttribute("data-active", "false"))
  expect(viewport).toHaveFocus()

  // A click on a button that does not hold the focus leaves it where it is.
  const elsewhere = canvas.getByRole("button", { name: "Elsewhere" })
  await waitFor(() => expect(toStart).toHaveAttribute("data-active", "true"))
  elsewhere.focus()
  toStart.click()
  await waitFor(() => expect(viewport.scrollTop).toBe(0))
  expect(elsewhere).toHaveFocus()
})
