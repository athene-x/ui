import { expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardLink,
  CardTitle,
} from "@athene-x/ui/components/card"

import { render } from "../internal/test"

// Card is a wrapper: its variants and CardLink show in card.examples.tsx.
// This test keeps the behaviour of CardLink that no screenshot can show: its
// cover makes the whole card the link while the card's own buttons stay on
// top and clickable, and the card, not the link, shows keyboard focus. Edge
// cases the stories had were cut with the owner's scope (recipe section I).

test("a card link covers the whole card, leaves the action button clickable and puts its focus ring on the card", async () => {
  const onMore = vi.fn()
  const { canvas } = await render(
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>
          <CardLink href="#customer-42">Jane Cooper</CardLink>
        </CardTitle>
        <CardDescription>jane@example.com · Example Ltd.</CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="More actions"
            onClick={onMore}
          >
            …
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>Customer since March 2024. 12 open invoices.</CardContent>
    </Card>
  )
  const link = canvas.getByRole("link", { name: "Jane Cooper" })
  const card = link.closest<HTMLElement>("[data-slot=card]")!
  const more = canvas.getByRole("button", { name: "More actions" })

  // A point in the card's body, far from the title, hits the link's cover.
  const cardBox = card.getBoundingClientRect()
  expect(
    document.elementFromPoint(cardBox.left + 20, cardBox.bottom - 20)
  ).toBe(link)
  // The button's centre hits the button, above the cover, and it clicks.
  const moreBox = more.getBoundingClientRect()
  expect(
    document
      .elementFromPoint(
        moreBox.left + moreBox.width / 2,
        moreBox.top + moreBox.height / 2
      )
      ?.closest("button")
  ).toBe(more)
  await userEvent.click(more)
  expect(onMore).toHaveBeenCalledOnce()

  // No ring while the button has focus; Shift+Tab moves keyboard focus to
  // the link, and the ring shows on the card.
  expect(more).toHaveFocus()
  expect(getComputedStyle(card).outlineStyle).toBe("none")
  await userEvent.tab({ shift: true })
  expect(link).toHaveFocus()
  expect(getComputedStyle(card).outlineStyle).toBe("solid")
  expect(getComputedStyle(card).outlineWidth).toBe("2px")
  expect(getComputedStyle(link).outlineStyle).toBe("none")
})
