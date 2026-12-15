import { waitFor, within } from "@testing-library/dom"
import { expect, test } from "vitest"
import { userEvent } from "vitest/browser"

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@athene-x/ui/components/carousel"

import { render } from "../internal/test"

// Carousel is a wrapper: its status and labels show in carousel.examples.tsx.
// This test keeps the a11y fix no screenshot can show: upstream disables an
// arrow once it cannot scroll, so the browser drops its focus to the page,
// where the carousel's arrow keys no longer reach. Ours stays focusable
// (aria-disabled) and looks as disabled as upstream's. Edge cases the stories
// had were cut with the owner's scope (recipe section I).

/** Whether most of the slide is inside the carousel's viewport. */
function inView(slide: Element) {
  const viewport = slide.closest('[data-slot="carousel-content"]')!
  const box = slide.getBoundingClientRect()
  const frame = viewport.getBoundingClientRect()
  const width =
    Math.min(box.right, frame.right) - Math.max(box.left, frame.left)
  return width > box.width / 2
}

test("an arrow that can no longer scroll keeps the focus, so the arrow keys still move the carousel", async () => {
  const { canvas } = await render(
    <Carousel
      aria-label="Featured products"
      opts={{ duration: 0 }}
      className="mx-12 w-56"
    >
      <CarouselContent>
        {["Bags", "Coats", "Shoes"].map((name) => (
          <CarouselItem key={name}>
            <div className="grid min-h-24 place-items-center rounded-md bg-muted p-4">
              {name}
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  )
  const carousel = canvas.getByRole("region", { name: "Featured products" })
  const next = within(carousel).getByRole("button", { name: "Next slide" })
  const previous = within(carousel).getByRole("button", {
    name: "Previous slide",
  })
  const slides = [...carousel.querySelectorAll('[data-slot="carousel-item"]')]
  // Embla has measured the slides once the next arrow can scroll.
  await waitFor(() => expect(next).not.toHaveAttribute("aria-disabled"))

  await userEvent.click(next)
  await waitFor(() => expect(inView(slides[1]!)).toBe(true))
  await userEvent.click(next)
  await waitFor(() => expect(inView(slides[2]!)).toBe(true))
  // The last slide: next cannot scroll, yet it holds the focus and is dimmed
  // as upstream's disabled arrow is, without the `disabled` attribute.
  await waitFor(() => expect(next).toHaveAttribute("aria-disabled", "true"))
  expect(next).not.toHaveAttribute("disabled")
  expect(next).toHaveFocus()
  await waitFor(() => expect(getComputedStyle(next).opacity).toBe("0.5"))
  expect(getComputedStyle(previous).opacity).toBe("1")
  await userEvent.keyboard("{ArrowLeft}")
  await waitFor(() => expect(inView(slides[1]!)).toBe(true))

  // The same at the first slide, from the previous arrow.
  await userEvent.click(previous)
  await waitFor(() => expect(inView(slides[0]!)).toBe(true))
  await waitFor(() => expect(previous).toHaveAttribute("aria-disabled", "true"))
  expect(previous).toHaveFocus()
  await userEvent.keyboard("{ArrowRight}")
  await waitFor(() => expect(inView(slides[1]!)).toBe(true))
})
