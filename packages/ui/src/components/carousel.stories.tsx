import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import useEmblaCarousel from "embla-carousel-react"
import * as React from "react"
import { expect, fn, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
} from "@athene-x/ui/components/card"
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselStatus,
  useCarousel,
} from "@athene-x/ui/components/carousel"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  releasePointer,
  snapshot,
  underVitest,
} from "../internal/story"

const meta = {
  title: "Components/Carousel",
  component: Carousel,
} satisfies Meta<typeof Carousel>
export default meta
type Story = StoryObj<typeof meta>

type RealEvents = {
  click: (element: Element) => Promise<void>
  keyboard: (text: string) => Promise<void>
}

/**
 * The real pointer and keyboard of Vitest's browser mode. Testing-library's
 * events are dispatched to `document.activeElement` whatever the browser
 * would do, so they cannot show where a real key press goes once a focused
 * button is disabled.
 */
async function real(): Promise<RealEvents> {
  try {
    return (await import("vitest/browser")).userEvent as RealEvents
  } catch (error) {
    // Storybook's UI has no real input: testing-library's events stand in.
    if (underVitest()) throw error
    return {
      click: (element) => userEvent.click(element),
      keyboard: async (text) => {
        await userEvent.keyboard(text)
      },
    }
  }
}

/** Whether most of the slide is inside the carousel's viewport. */
function inView(slide: Element) {
  const viewport = slide.closest('[data-slot="carousel-content"]')!
  const box = slide.getBoundingClientRect()
  const frame = viewport.getBoundingClientRect()
  const width =
    Math.min(box.right, frame.right) - Math.max(box.left, frame.left)
  const height =
    Math.min(box.bottom, frame.bottom) - Math.max(box.top, frame.top)
  return width > box.width / 2 && height > box.height / 2
}

const slidesOf = (carousel: HTMLElement) => [
  ...carousel.querySelectorAll<HTMLElement>('[data-slot="carousel-item"]'),
]

/** Waits until Embla has measured the slides and set the arrows. */
async function ready(carousel: HTMLElement) {
  const next = carousel.querySelector('[data-slot="carousel-next"]')!
  await waitFor(() => expect(next).not.toHaveAttribute("aria-disabled"))
}

function Features({
  vertical = false,
  inertSlides = false,
}: {
  vertical?: boolean
  inertSlides?: boolean
}) {
  return (
    <Carousel
      carouselLabel="Featured products"
      inertSlides={inertSlides}
      orientation={vertical ? "vertical" : "horizontal"}
      opts={{ duration: 0 }}
      className={vertical ? "my-12 w-56" : "mx-12 w-56"}
    >
      <CarouselContent className={vertical ? "h-32" : undefined}>
        {["Bags", "Coats", "Shoes"].map((name) => (
          <CarouselItem key={name} aria-label={name}>
            <div className="grid h-full min-h-24 place-items-center rounded-md bg-muted p-4">
              <a
                href={`#${name.toLowerCase()}`}
                className="rounded-sm focus-visible:ring-2"
              >
                {name}
              </a>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
      <CarouselStatus />
    </Carousel>
  )
}

export const Keyboard: Story = {
  render: () => <Features inertSlides />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const carousel = canvas.getByRole("region", { name: "Featured products" })
    const next = within(carousel).getByRole("button", { name: "Next slide" })
    const previous = within(carousel).getByRole("button", {
      name: "Previous slide",
    })
    const status = within(carousel).getByRole("status")
    await ready(carousel)
    await expect(previous).toHaveAttribute("aria-disabled", "true")
    await expect(getComputedStyle(carousel).width).toBe("224px")
    await expect(status).toHaveTextContent("1 of 3")
    const coats = within(carousel).getByRole("link", { name: "Coats" })
    const coatSlide = coats.closest('[data-slot="carousel-item"]')
    await waitFor(() => expect(coatSlide).toHaveAttribute("inert"))
    await userEvent.tab()
    await expect(
      within(carousel).getByRole("link", { name: "Bags" })
    ).toHaveFocus()
    coats.focus()
    await expect(coats).not.toHaveFocus()
    await userEvent.click(next)
    await expect(status).toHaveTextContent("2 of 3")
    await waitFor(() => expect(coatSlide).not.toHaveAttribute("inert"))
    await userEvent.keyboard("{ArrowRight}")
    await expect(status).toHaveTextContent("3 of 3")
    await expect(next).toHaveAttribute("aria-disabled", "true")
    await expect(next).toHaveFocus()
    await userEvent.keyboard("{ArrowLeft}")
    await expect(status).toHaveTextContent("2 of 3")
  }),
}

/**
 * The a11y fix, with upstream's props only. Upstream's arrow is `disabled`
 * once it cannot scroll, so the browser drops its focus to the page, where
 * the carousel's arrow keys no longer reach (this story fails on upstream's
 * file at the focus check, and at ArrowLeft without it). The arrows are now
 * `aria-disabled`, focusable and look as disabled as upstream's.
 */
export const DisabledArrowKeepsFocus: Story = {
  beforeEach: () => releasePointer,
  render: () => (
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
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const carousel = canvas.getByRole("region", { name: "Featured products" })
    const next = within(carousel).getByRole("button", { name: "Next slide" })
    const previous = within(carousel).getByRole("button", {
      name: "Previous slide",
    })
    const slides = slidesOf(carousel)
    const events = await real()
    await ready(carousel)
    await events.click(next)
    await waitFor(() => expect(inView(slides[1]!)).toBe(true))
    await events.click(next)
    await waitFor(() => expect(inView(slides[2]!)).toBe(true))
    // The last slide: next can no longer scroll, yet holds focus, and the
    // carousel's arrow keys still reach it.
    await expect(next).toHaveFocus()
    await events.keyboard("{ArrowLeft}")
    await waitFor(() => expect(inView(slides[1]!)).toBe(true))
    // Disabled: aria-disabled, not disabled, and dimmed like upstream's.
    await events.click(next)
    await waitFor(() => expect(inView(slides[2]!)).toBe(true))
    await expect(next).toHaveAttribute("aria-disabled", "true")
    await expect(next).not.toHaveAttribute("disabled")
    await waitFor(() => expect(getComputedStyle(next).opacity).toBe("0.5"))
    await waitFor(() => expect(getComputedStyle(previous).opacity).toBe("1"))
    await events.keyboard("{ArrowLeft}")
    await waitFor(() => expect(inView(slides[1]!)).toBe(true))
    // The same at the first slide, from the previous arrow.
    await events.click(previous)
    await waitFor(() => expect(inView(slides[0]!)).toBe(true))
    await expect(previous).toHaveAttribute("aria-disabled", "true")
    await expect(previous).toHaveFocus()
    await events.keyboard("{ArrowRight}")
    await waitFor(() => expect(inView(slides[1]!)).toBe(true))
  }),
}

export const Vertical: Story = {
  render: () => <Features vertical />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const carousel = canvas.getByRole("region")
    const track = carousel.querySelector(
      '[data-slot="carousel-content"] > div'
    )!
    const next = within(carousel).getByRole("button", { name: "Next slide" })
    const status = within(carousel).getByRole("status")
    await ready(carousel)
    await expect(getComputedStyle(track).flexDirection).toBe("column")
    await userEvent.click(next)
    await expect(status).toHaveTextContent("2 of 3")
    // Upstream's keys are ArrowLeft and ArrowRight in both orientations.
    await userEvent.keyboard("{ArrowDown}")
    await expect(status).toHaveTextContent("2 of 3")
    await userEvent.keyboard("{ArrowRight}")
    await expect(status).toHaveTextContent("3 of 3")
    await userEvent.keyboard("{ArrowLeft}")
    await expect(status).toHaveTextContent("2 of 3")
  }),
}

/**
 * Right to left is upstream's: `dir` on the root and `direction` in Embla's
 * options. ArrowRight still means next, as in upstream.
 */
export const RightToLeft: Story = {
  render: () => (
    <Carousel
      carouselLabel="معرض الصور"
      carouselRoleLabel="معرض"
      slideRoleLabel="صورة"
      dir="rtl"
      opts={{ direction: "rtl", duration: 0 }}
      className="mx-12 w-56"
    >
      <CarouselContent>
        <CarouselItem>
          <p>شوارع</p>
        </CarouselItem>
        <CarouselItem>
          <p>أسواق</p>
        </CarouselItem>
      </CarouselContent>
      <CarouselPrevious previousLabel="السابق" />
      <CarouselNext nextLabel="التالي" />
      <CarouselStatus
        positionLabel={(position, total) => `${position} من ${total}`}
      />
    </Carousel>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const carousel = canvas.getByRole("region", { name: "معرض الصور" })
    const next = canvas.getByRole("button", { name: "التالي" })
    const status = canvas.getByRole("status")
    const slides = slidesOf(carousel)
    await ready(carousel)
    await expect(getComputedStyle(carousel).direction).toBe("rtl")
    await expect(carousel).toHaveAttribute("aria-roledescription", "معرض")
    await expect(slides[0]).toHaveAttribute("aria-roledescription", "صورة")
    await expect(inView(slides[0]!)).toBe(true)
    // The second slide lies to the left of the first.
    await expect(slides[1]!.getBoundingClientRect().right).toBeLessThanOrEqual(
      slides[0]!.getBoundingClientRect().left + 1
    )
    // The disabled previous arrow is in the Tab order (the a11y fix).
    await userEvent.tab()
    await userEvent.tab()
    await expect(next).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(status).toHaveTextContent("2 من 2")
    await waitFor(() => expect(inView(slides[1]!)).toBe(true))
    await expect(inView(slides[0]!)).toBe(false)
    await userEvent.keyboard("{ArrowLeft}")
    await expect(status).toHaveTextContent("1 من 2")
  }),
}

export const Empty: Story = {
  render: () => (
    <div className="grid gap-16">
      <Carousel aria-label="Saved products" className="mx-12">
        <CarouselContent />
        <p>No saved products</p>
        <CarouselPrevious />
        <CarouselNext />
        <CarouselStatus />
      </Carousel>
      <Carousel aria-label="Recent products" className="mx-12">
        <CarouselContent>
          <CarouselItem>One product</CarouselItem>
        </CarouselContent>
        <CarouselStatus />
      </Carousel>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const empty = canvas.getByRole("region", { name: "Saved products" })
    const filled = canvas.getByRole("region", { name: "Recent products" })
    const next = within(empty).getByRole("button", { name: "Next slide" })
    await expect(next).toHaveAttribute("aria-disabled", "true")
    await expect(getComputedStyle(next).opacity).toBe("0.5")
    // One slide: a status and a slide. No slide: neither.
    await waitFor(() =>
      expect(within(filled).getByRole("status")).toHaveTextContent("1 of 1")
    )
    await expect(within(filled).getAllByRole("group")).toHaveLength(1)
    await expect(within(empty).getByRole("status")).toBeEmptyDOMElement()
    await expect(within(empty).queryByRole("group")).toBeNull()
  }),
}

/** Every label is opt-in or upstream's text, and a caller's own wins. */
export const Labels: Story = {
  render: () => (
    <div className="grid gap-16">
      <Carousel
        data-testid="plain"
        aria-labelledby="plain-title"
        opts={{ duration: 0 }}
        className="mx-12 w-56"
      >
        <h3 id="plain-title">Plain</h3>
        <CarouselContent>
          <CarouselItem>Streets</CarouselItem>
          <CarouselItem>Markets</CarouselItem>
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
      <Carousel
        data-testid="labelled"
        carouselLabel="Photos"
        carouselRoleLabel="gallery"
        slideRoleLabel="photo"
        slidePositionLabel={(position, total) => `${position} / ${total}`}
        opts={{ duration: 0 }}
        className="mx-12 w-56"
      >
        <CarouselContent>
          <CarouselItem>Streets</CarouselItem>
          <CarouselItem>Markets</CarouselItem>
        </CarouselContent>
        <CarouselPrevious previousLabel="Back" />
        <CarouselNext nextLabel="Forward" />
      </Carousel>
      <Carousel
        data-testid="own"
        carouselLabel="Photos"
        aria-label="Trips"
        aria-roledescription="album"
        opts={{ duration: 0 }}
        className="mx-12 w-56"
      >
        <CarouselContent>
          <CarouselItem>Streets</CarouselItem>
        </CarouselContent>
      </Carousel>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const plain = canvas.getByTestId("plain")
    const labelled = canvas.getByTestId("labelled")
    await ready(labelled)
    // Without our props: upstream's names and role descriptions.
    await expect(plain).not.toHaveAttribute("aria-label")
    await expect(plain).toHaveAttribute("aria-roledescription", "carousel")
    await expect(
      within(plain).getByRole("button", { name: "Next slide" })
    ).toBeVisible()
    await expect(
      within(plain).getByRole("button", { name: "Previous slide" })
    ).toBeVisible()
    for (const slide of slidesOf(plain)) {
      await expect(slide).not.toHaveAttribute("aria-label")
      await expect(slide).toHaveAttribute("aria-roledescription", "slide")
    }
    // With them.
    await expect(labelled).toHaveAttribute("aria-label", "Photos")
    await expect(labelled).toHaveAttribute("aria-roledescription", "gallery")
    await expect(
      within(labelled).getByRole("button", { name: "Forward" })
    ).toBeVisible()
    await expect(
      within(labelled).getByRole("button", { name: "Back" })
    ).toBeVisible()
    await expect(
      slidesOf(labelled).map((slide) => [
        slide.getAttribute("aria-label"),
        slide.getAttribute("aria-roledescription"),
      ])
    ).toEqual([
      ["1 / 2", "photo"],
      ["2 / 2", "photo"],
    ])
    // A caller's aria-label and aria-roledescription win.
    const own = canvas.getByTestId("own")
    await expect(own).toHaveAttribute("aria-label", "Trips")
    await expect(own).toHaveAttribute("aria-roledescription", "album")
  }),
}

const onApi = fn()

export const SlideNamesAndApi: Story = {
  beforeEach: () => onApi.mockClear(),
  render: () => (
    <Carousel
      aria-label="Trip photos"
      setApi={onApi}
      opts={{ duration: 0 }}
      slidePositionLabel={(position, total) => `Photo ${position} of ${total}`}
      className="mx-12 w-56"
    >
      <h3 id="temples">Temples</h3>
      <CarouselContent>
        <CarouselItem>
          <p>Streets</p>
        </CarouselItem>
        <CarouselItem aria-label="Night markets">
          <p>Markets</p>
        </CarouselItem>
        <CarouselItem aria-labelledby="temples">
          <p>Wat Pho</p>
        </CarouselItem>
      </CarouselContent>
      <CarouselPrevious onClick={(event) => event.preventDefault()} />
      <CarouselNext />
      <CarouselStatus />
    </Carousel>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const carousel = canvas.getByRole("region", { name: "Trip photos" })
    const previous = canvas.getByRole("button", { name: "Previous slide" })
    const status = canvas.getByRole("status")
    await ready(carousel)

    // Slides are named by position unless they bring their own name.
    await expect(
      slidesOf(carousel).map((slide) => slide.getAttribute("aria-label"))
    ).toEqual(["Photo 1 of 3", "Night markets", null])
    await expect(
      canvas.getByRole("group", { name: "Photo 1 of 3" })
    ).toHaveAttribute("aria-roledescription", "slide")
    await expect(canvas.getByRole("group", { name: "Temples" })).toBe(
      slidesOf(carousel)[2]
    )

    await expect(onApi).toHaveBeenCalledOnce()
    const api = onApi.mock.calls[0]![0] as NonNullable<CarouselApi>
    api.scrollTo(2, true)
    await waitFor(() => expect(status).toHaveTextContent("3 of 3"))

    // A caller's onClick replaces the arrow's own, as in upstream.
    await userEvent.click(previous)
    await expect(status).toHaveTextContent("3 of 3")
    await userEvent.keyboard("{ArrowLeft}")
    await expect(status).toHaveTextContent("2 of 3")
  }),
}

/**
 * `inertSlides` makes the slides out of view inert, never the one holding
 * focus: focus stays where it is while its slide scrolls away, and the slide
 * becomes inert once focus leaves it.
 */
export const InertSlides: Story = {
  render: () => (
    <div className="grid gap-16">
      <Features inertSlides />
      <Carousel
        aria-label="Without inertSlides"
        opts={{ duration: 0 }}
        className="mx-12 w-56"
      >
        <CarouselContent>
          <CarouselItem>One</CarouselItem>
          <CarouselItem>Two</CarouselItem>
          <CarouselItem inert data-testid="own-inert">
            Three
          </CarouselItem>
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const carousel = canvas.getByRole("region", { name: "Featured products" })
    const plain = canvas.getByRole("region", { name: "Without inertSlides" })
    const slides = slidesOf(carousel)
    const events = await real()
    await ready(carousel)
    await ready(plain)
    const inert = (root: HTMLElement) =>
      [...root.querySelectorAll('[data-slot="carousel-item"]')].map((slide) =>
        slide.hasAttribute("inert")
      )
    await waitFor(() => expect(inert(carousel)).toEqual([false, true, true]))
    // Without the prop, only a caller's own `inert` applies.
    await expect(inert(plain)).toEqual([false, false, true])
    await expect(canvas.getByTestId("own-inert")).toHaveAttribute("inert")

    // Focus in the first slide stays there while the slide scrolls away.
    const bags = within(carousel).getByRole("link", { name: "Bags" })
    bags.focus()
    await expect(bags).toHaveFocus()
    await events.keyboard("{ArrowRight}")
    await waitFor(() => expect(inView(slides[1]!)).toBe(true))
    await expect(inView(slides[0]!)).toBe(false)
    await waitFor(() => expect(inert(carousel)).toEqual([false, false, true]))
    await expect(bags).toHaveFocus()
    await events.keyboard("{ArrowLeft}")
    await waitFor(() => expect(inView(slides[0]!)).toBe(true))
    await expect(bags).toHaveFocus()

    // Once focus leaves it, the slide out of view becomes inert.
    await events.keyboard("{ArrowRight}")
    await waitFor(() => expect(inView(slides[1]!)).toBe(true))
    await events.keyboard("{Tab}")
    await expect(
      within(carousel).getByRole("link", { name: "Coats" })
    ).toHaveFocus()
    await waitFor(() => expect(inert(carousel)).toEqual([true, false, true]))
    await expect(document.activeElement).not.toBe(document.body)
  }),
}

let switchInertSlides: (on: boolean) => void = () => {}

function Switchable() {
  const [on, setOn] = React.useState(false)
  React.useEffect(() => {
    switchInertSlides = setOn
  }, [])
  return <Features inertSlides={on} />
}

/**
 * `inertSlides` switched on while focus sits in a slide out of view: that
 * slide is never committed inert, so focus stays.
 */
export const InertSlidesSwitchedOn: Story = {
  render: () => <Switchable />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const carousel = canvas.getByRole("region", { name: "Featured products" })
    const slides = slidesOf(carousel)
    const events = await real()
    await ready(carousel)
    const bags = within(carousel).getByRole("link", { name: "Bags" })
    bags.focus()
    await events.keyboard("{ArrowRight}")
    await waitFor(() => expect(inView(slides[1]!)).toBe(true))
    await expect(slides.some((slide) => slide.hasAttribute("inert"))).toBe(
      false
    )
    let inertWhileFocused = false
    const observer = new MutationObserver(() => {
      if (slides[0]!.hasAttribute("inert")) inertWhileFocused = true
    })
    observer.observe(slides[0]!, { attributes: true })
    switchInertSlides(true)
    // The slide after the one in view becomes inert: the prop took effect.
    await waitFor(() => expect(slides[2]).toHaveAttribute("inert"))
    await new Promise((resolve) => setTimeout(resolve, 100))
    observer.disconnect()
    await expect(inertWhileFocused).toBe(false)
    await expect(slides[0]).not.toHaveAttribute("inert")
    await expect(bags).toHaveFocus()
  }),
}

/** What `useCarousel` adds: the selected position and the slide count. */
function Position() {
  const { selectedIndex, slideCount } = useCarousel()
  return (
    <p data-testid="position">
      {selectedIndex} {slideCount}
    </p>
  )
}

/**
 * `CarouselStatus` counts scroll positions, which are fewer than the slides
 * when several slides fit in the view.
 */
export const Status: Story = {
  render: () => (
    <Carousel
      aria-label="Products"
      opts={{ align: "start", duration: 0 }}
      className="mx-12 w-72"
    >
      <CarouselContent>
        {Array.from({ length: 5 }, (_, index) => (
          <CarouselItem key={index} className="basis-1/3">
            {index + 1}
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
      <CarouselStatus data-testid="status" />
      <CarouselStatus
        data-testid="custom"
        positionLabel={(position, total) => `Page ${position} of ${total}`}
      />
      <Position />
    </Carousel>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const carousel = canvas.getByRole("region", { name: "Products" })
    const status = canvas.getByTestId("status")
    const next = canvas.getByRole("button", { name: "Next slide" })
    await ready(carousel)
    await expect(status.tagName).toBe("OUTPUT")
    await expect(status).toHaveAttribute("data-slot", "carousel-status")
    await expect(status).toHaveTextContent("1 of 3")
    await expect(canvas.getByTestId("custom")).toHaveTextContent("Page 1 of 3")
    await expect(canvas.getByTestId("position")).toHaveTextContent("0 5")
    await userEvent.click(next)
    await userEvent.click(next)
    await expect(status).toHaveTextContent("3 of 3")
    await expect(canvas.getByTestId("position")).toHaveTextContent("2 5")
    await expect(next).toHaveAttribute("aria-disabled", "true")
  }),
}

export const Matrix: Story = {
  render: () => (
    <div className="grid gap-16 p-12">
      {(["horizontal", "vertical"] as const).map((orientation) => (
        <Carousel
          key={orientation}
          carouselLabel={`${orientation} carousel`}
          orientation={orientation}
          slidePositionLabel={(position, total) => `${position} of ${total}`}
          inertSlides
          opts={{ duration: 0 }}
          className="w-56"
        >
          <CarouselContent
            className={orientation === "vertical" ? "h-32" : undefined}
          >
            {[1, 2, 3].map((index) => (
              <CarouselItem key={index}>
                <div className="grid min-h-24 place-items-center rounded-md bg-muted">
                  {index}
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
          <CarouselStatus />
        </Carousel>
      ))}
    </div>
  ),
}

export const MatrixDark: Story = inDark(Matrix)

type CarouselOptions = Parameters<typeof useEmblaCarousel>[0]
type CarouselPlugin = Parameters<typeof useEmblaCarousel>[1]
type CarouselProps = {
  opts?: CarouselOptions
  plugins?: CarouselPlugin
  orientation?: "horizontal" | "vertical"
  setApi?: (api: CarouselApi) => void
}
type CarouselContextProps = {
  carouselRef: ReturnType<typeof useEmblaCarousel>[0]
  api: ReturnType<typeof useEmblaCarousel>[1]
  scrollPrev: () => void
  scrollNext: () => void
  canScrollPrev: boolean
  canScrollNext: boolean
} & CarouselProps

/* oxlint-disable react-hooks/rules-of-hooks -- a replica's hook is named
   `upstreamUseCarousel`, the form scripts/replicas.test.ts maps to
   `useCarousel`. */
// upstream-replica: carousel CarouselContext useCarousel Carousel CarouselContent CarouselItem CarouselPrevious CarouselNext
const UpstreamCarouselContext =
  React.createContext<CarouselContextProps | null>(null)

function upstreamUseCarousel() {
  const context = React.useContext(UpstreamCarouselContext)

  if (!context) {
    throw new Error(
      "upstreamUseCarousel must be used within a <UpstreamCarousel />"
    )
  }

  return context
}

function UpstreamCarousel({
  orientation = "horizontal",
  opts,
  setApi,
  plugins,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & CarouselProps) {
  const [carouselRef, api] = useEmblaCarousel(
    {
      ...opts,
      axis: orientation === "horizontal" ? "x" : "y",
    },
    plugins
  )
  const [canScrollPrev, setCanScrollPrev] = React.useState(false)
  const [canScrollNext, setCanScrollNext] = React.useState(false)

  const onSelect = React.useCallback((api: CarouselApi) => {
    if (!api) return
    setCanScrollPrev(api.canScrollPrev())
    setCanScrollNext(api.canScrollNext())
  }, [])

  const scrollPrev = React.useCallback(() => {
    api?.scrollPrev()
  }, [api])

  const scrollNext = React.useCallback(() => {
    api?.scrollNext()
  }, [api])

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault()
        scrollPrev()
      } else if (event.key === "ArrowRight") {
        event.preventDefault()
        scrollNext()
      }
    },
    [scrollPrev, scrollNext]
  )

  React.useEffect(() => {
    if (!api || !setApi) return
    setApi(api)
  }, [api, setApi])

  React.useEffect(() => {
    if (!api) return
    onSelect(api)
    api.on("reInit", onSelect)
    api.on("select", onSelect)

    return () => {
      api?.off("select", onSelect)
    }
  }, [api, onSelect])

  return (
    <UpstreamCarouselContext.Provider
      value={{
        carouselRef,
        api: api,
        opts,
        orientation:
          orientation || (opts?.axis === "y" ? "vertical" : "horizontal"),
        scrollPrev,
        scrollNext,
        canScrollPrev,
        canScrollNext,
      }}
    >
      <div
        onKeyDownCapture={handleKeyDown}
        className={cn("relative", className)}
        role="region"
        aria-roledescription="carousel"
        data-slot="carousel"
        {...props}
      >
        {children}
      </div>
    </UpstreamCarouselContext.Provider>
  )
}

function UpstreamCarouselContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { carouselRef, orientation } = upstreamUseCarousel()

  return (
    <div
      ref={carouselRef}
      className="overflow-hidden"
      data-slot="carousel-content"
    >
      <div
        className={cn(
          "flex",
          orientation === "horizontal" ? "-ml-4" : "-mt-4 flex-col",
          className
        )}
        {...props}
      />
    </div>
  )
}

function UpstreamCarouselItem({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { orientation } = upstreamUseCarousel()

  return (
    <div
      role="group"
      aria-roledescription="slide"
      data-slot="carousel-item"
      className={cn(
        "min-w-0 shrink-0 grow-0 basis-full",
        orientation === "horizontal" ? "pl-4" : "pt-4",
        className
      )}
      {...props}
    />
  )
}

function UpstreamCarouselPrevious({
  className,
  variant = "outline",
  size = "icon-sm",
  ...props
}: React.ComponentProps<typeof Button>) {
  const { orientation, scrollPrev, canScrollPrev } = upstreamUseCarousel()

  return (
    <Button
      data-slot="carousel-previous"
      variant={variant}
      size={size}
      className={cn(
        "cn-carousel-previous absolute touch-manipulation",
        orientation === "horizontal"
          ? "inset-y-0 -left-12 my-auto"
          : "-top-12 left-1/2 -translate-x-1/2 rotate-90",
        className
      )}
      disabled={!canScrollPrev}
      onClick={scrollPrev}
      {...props}
    >
      <IconPlaceholder
        lucide="ChevronLeftIcon"
        tabler="IconChevronLeft"
        hugeicons="ArrowLeft01Icon"
        phosphor="CaretLeftIcon"
        remixicon="RiArrowLeftSLine"
        className="cn-rtl-flip"
      />
      <span className="sr-only">Previous slide</span>
    </Button>
  )
}

function UpstreamCarouselNext({
  className,
  variant = "outline",
  size = "icon-sm",
  ...props
}: React.ComponentProps<typeof Button>) {
  const { orientation, scrollNext, canScrollNext } = upstreamUseCarousel()

  return (
    <Button
      data-slot="carousel-next"
      variant={variant}
      size={size}
      className={cn(
        "cn-carousel-next absolute touch-manipulation",
        orientation === "horizontal"
          ? "inset-y-0 -right-12 my-auto"
          : "-bottom-12 left-1/2 -translate-x-1/2 rotate-90",
        className
      )}
      disabled={!canScrollNext}
      onClick={scrollNext}
      {...props}
    >
      <IconPlaceholder
        lucide="ChevronRightIcon"
        tabler="IconChevronRight"
        hugeicons="ArrowRight01Icon"
        phosphor="CaretRightIcon"
        remixicon="RiArrowRightSLine"
        className="cn-rtl-flip"
      />
      <span className="sr-only">Next slide</span>
    </Button>
  )
}
// end upstream-replica
/* oxlint-enable react-hooks/rules-of-hooks */

const OURS = {
  Root: Carousel,
  Content: CarouselContent,
  Item: CarouselItem,
  Previous: CarouselPrevious,
  Next: CarouselNext,
}
const THEIRS: typeof OURS = {
  Root: UpstreamCarousel,
  Content: UpstreamCarouselContent,
  Item: UpstreamCarouselItem,
  Previous: UpstreamCarouselPrevious,
  Next: UpstreamCarouselNext,
}

/** Attributes per element, the names of the regions left out. */
const attributes = (root: HTMLElement) =>
  [...root.querySelectorAll("*")].map((part) =>
    Object.fromEntries(
      [...part.attributes].map(({ name, value }) => [
        name,
        name === "aria-label" ? "" : value,
      ])
    )
  )

/** Upstream's example: five numbered cards. */
function Cards({
  parts,
  size,
  itemClassName,
}: {
  parts: typeof OURS
  size: string
  itemClassName?: string
}) {
  return Array.from({ length: 5 }, (_, index) => (
    <parts.Item key={index} className={itemClassName}>
      <div className="style-luma:p-2.5 p-1">
        <Card>
          <CardContent className="flex aspect-square items-center justify-center p-6">
            <span className={cn(size, "font-semibold")}>{index + 1}</span>
          </CardContent>
        </Card>
      </div>
    </parts.Item>
  ))
}

/**
 * Upstream's examples (basic, several slides per view, a narrower gap), the
 * vertical carousel of shadcn's docs, and a disabled arrow with a caller's
 * plain class, which loses to the disabled look as it does in upstream.
 */
function Placements({ parts, side }: { parts: typeof OURS; side: string }) {
  return (
    <div data-testid={side} className="grid w-[30rem] gap-20 px-12 py-16">
      <parts.Root
        aria-label={`basic ${side}`}
        className="mx-auto max-w-xs sm:max-w-sm"
      >
        <parts.Content>
          <Cards parts={parts} size="text-4xl" />
        </parts.Content>
        <parts.Previous className="hidden sm:inline-flex" />
        <parts.Next className="hidden sm:inline-flex" />
      </parts.Root>
      <parts.Root
        aria-label={`multiple ${side}`}
        className="mx-auto max-w-xs sm:max-w-sm"
        opts={{ align: "start" }}
      >
        <parts.Content>
          <Cards
            parts={parts}
            size="text-3xl"
            itemClassName="sm:basis-1/2 lg:basis-1/3"
          />
        </parts.Content>
        <parts.Previous className="hidden sm:inline-flex" />
        <parts.Next className="hidden sm:inline-flex" />
      </parts.Root>
      <parts.Root
        aria-label={`gap ${side}`}
        className="mx-auto max-w-xs sm:max-w-sm"
      >
        <parts.Content className="-ml-1">
          <Cards
            parts={parts}
            size="text-2xl"
            itemClassName="pl-1 md:basis-1/2"
          />
        </parts.Content>
        <parts.Previous className="hidden sm:inline-flex" />
        <parts.Next className="hidden sm:inline-flex" />
      </parts.Root>
      <parts.Root
        aria-label={`vertical ${side}`}
        opts={{ align: "start" }}
        orientation="vertical"
        className="w-full max-w-xs"
      >
        <parts.Content className="-mt-1 h-[200px]">
          {Array.from({ length: 5 }, (_, index) => (
            <parts.Item key={index} className="pt-1 md:basis-1/2">
              <div className="p-1">
                <Card>
                  <CardContent className="flex items-center justify-center p-6">
                    <span className="text-3xl font-semibold">{index + 1}</span>
                  </CardContent>
                </Card>
              </div>
            </parts.Item>
          ))}
        </parts.Content>
        <parts.Previous />
        <parts.Next />
      </parts.Root>
      <parts.Root aria-label={`plain class ${side}`} className="w-56">
        <parts.Content>
          <parts.Item>One</parts.Item>
          <parts.Item>Two</parts.Item>
        </parts.Content>
        <parts.Previous className="opacity-80" />
        <parts.Next />
      </parts.Root>
    </div>
  )
}

/**
 * A caller's `disabled` keeps upstream's meaning: `true` is natively
 * disabled, and `false` or `undefined` passed is enabled with no
 * aria-disabled, even where the arrow cannot scroll. Without it the arrow that cannot scroll is aria-disabled (the a11y
 * fix), so a caller styles it with `aria-disabled:`, which wins over ours.
 */
export const ArrowCallerDisabled: Story = {
  render: () => (
    <div className="grid gap-16">
      {(
        [
          ["default", {}],
          ["disabled", { disabled: true }],
          ["enabled", { disabled: false }],
          ["undefined", { disabled: undefined }],
          ["styled", { className: "aria-disabled:opacity-30" }],
        ] as const
      ).map(([name, arrow]) => (
        <Carousel
          key={name}
          aria-label={name}
          opts={{ duration: 0 }}
          className="mx-12 w-56"
        >
          <CarouselContent>
            <CarouselItem>One</CarouselItem>
            <CarouselItem>Two</CarouselItem>
          </CarouselContent>
          <CarouselPrevious {...arrow} />
          <CarouselNext />
        </Carousel>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const previous = (name: string) =>
      within(canvas.getByRole("region", { name })).getByRole("button", {
        name: "Previous slide",
      })
    for (const name of [
      "default",
      "disabled",
      "enabled",
      "undefined",
      "styled",
    ]) {
      await ready(canvas.getByRole("region", { name }))
    }
    // Without `disabled`: the a11y fix.
    await expect(previous("default")).toHaveAttribute("aria-disabled", "true")
    await expect(previous("default")).not.toHaveAttribute("disabled")
    await waitFor(() =>
      expect(getComputedStyle(previous("default")).opacity).toBe("0.5")
    )
    // `disabled`: natively disabled, as in upstream.
    await expect(previous("disabled")).toHaveAttribute("disabled")
    await expect(previous("disabled")).not.toHaveAttribute("aria-disabled")
    // `disabled={false}`, or `undefined` passed: enabled, as in upstream.
    for (const name of ["enabled", "undefined"]) {
      await expect(previous(name)).not.toHaveAttribute("disabled")
      await expect(previous(name)).not.toHaveAttribute("aria-disabled")
    }
    // A caller's aria-disabled: class wins over our disabled look.
    await waitFor(() =>
      expect(getComputedStyle(previous("styled")).opacity).toBe("0.3")
    )
  },
}

/**
 * Upstream's props only, in both orientations. The look is upstream's; the
 * DOM differs only by the a11y fix on the disabled arrows.
 */
export const CarouselMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col">
      <Placements parts={OURS} side="ours" />
      <Placements parts={THEIRS} side="theirs" />
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    // Every carousel measured: each next arrow can scroll.
    await waitFor(() => {
      for (const next of document.querySelectorAll(
        '[data-slot="carousel-next"]'
      )) {
        expect(next).not.toHaveAttribute("disabled")
        expect(next).not.toHaveAttribute("aria-disabled")
      }
    })
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    const mine = attributes(ours)
    const upstreams = attributes(theirs)
    await expect(mine.length).toBe(upstreams.length)
    const differing = mine.flatMap((part, at) => {
      const other = upstreams[at]!
      return Object.keys({ ...part, ...other })
        .filter((name) => part[name] !== other[name])
        .map((name) => {
          if (name !== "class") {
            return `${part["data-slot"]} ${name}=${part[name]}`
          }
          const theirClasses = other.class!.split(" ")
          const ourClasses = part.class!.split(" ")
          const added = ourClasses.filter((c) => !theirClasses.includes(c))
          const lost = theirClasses.filter((c) => !ourClasses.includes(c))
          return `${part["data-slot"]} class +${added.join(" +")} -${lost.join(" -")}`
        })
    })
    // Only the disabled previous arrow of each carousel differs, only by the
    // a11y fix: aria-disabled in place of disabled, and the disabled look.
    const fix = [
      "carousel-previous aria-disabled=true",
      "carousel-previous class +aria-disabled:pointer-events-none +aria-disabled:opacity-50 -",
      "carousel-previous disabled=undefined",
    ]
    await expect(differing).toEqual(Array.from({ length: 5 }, () => fix).flat())
  },
}

/**
 * In every style, the status has the text of the style's card description,
 * and a caller's class wins.
 */
export const CarouselStatusInEveryStyle: Story = {
  render: () => (
    <div className="grid gap-4">
      <CardDescription data-testid="description">Description</CardDescription>
      <Carousel aria-label="Status" opts={{ duration: 0 }}>
        <CarouselContent>
          <CarouselItem>One</CarouselItem>
          <CarouselItem>Two</CarouselItem>
        </CarouselContent>
        <CarouselStatus data-testid="status" />
        <CarouselStatus data-testid="own" className="text-lg/9" />
      </Carousel>
    </div>
  ),
  play: async ({ canvas }) => {
    const description = getComputedStyle(canvas.getByTestId("description"))
    const status = getComputedStyle(canvas.getByTestId("status"))
    const own = getComputedStyle(canvas.getByTestId("own"))
    await waitFor(() =>
      expect(canvas.getByTestId("status")).toHaveTextContent("1 of 2")
    )
    for (const name of ["font-size", "line-height", "color"] as const) {
      await expect(status.getPropertyValue(name)).toBe(
        description.getPropertyValue(name)
      )
    }
    await expect(status.fontVariantNumeric).toBe("tabular-nums")
    await expect(own.fontSize).toBe("18px")
    await expect(own.lineHeight).toBe("36px")
    await expect(own.fontSize).not.toBe(status.fontSize)
  },
}
