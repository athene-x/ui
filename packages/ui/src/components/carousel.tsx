"use client"

import { cn } from "cn"
import useEmblaCarousel, {
  type UseEmblaCarouselType,
} from "embla-carousel-react"
import * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

type CarouselApi = UseEmblaCarouselType[1]
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>
type CarouselOptions = UseCarouselParameters[0]
type CarouselPlugin = UseCarouselParameters[1]

type CarouselProps = {
  opts?: CarouselOptions
  plugins?: CarouselPlugin
  orientation?: "horizontal" | "vertical"
  setApi?: (api: CarouselApi) => void
}

// Ours: every prop is opt-in or defaults to upstream's text.
type CarouselAddedProps = {
  /** Accessible name of the region. A caller's `aria-label` wins. */
  carouselLabel?: string
  /** Role description of the region (upstream's `"carousel"`). */
  carouselRoleLabel?: string
  /** Role description of each slide (upstream's `"slide"`). */
  slideRoleLabel?: string
  /**
   * Names each slide by its position. A slide's own `aria-label` or
   * `aria-labelledby` wins.
   */
  slidePositionLabel?: (position: number, total: number) => string
  /**
   * Makes the slides outside the viewport `inert`, so Tab skips them. A slide
   * holding focus stays reachable until focus leaves it.
   */
  inertSlides?: boolean
}

type CarouselContextProps = {
  carouselRef: ReturnType<typeof useEmblaCarousel>[0]
  api: ReturnType<typeof useEmblaCarousel>[1]
  scrollPrev: () => void
  scrollNext: () => void
  canScrollPrev: boolean
  canScrollNext: boolean
  // Ours: the selected scroll position and the number of slides.
  selectedIndex: number
  slideCount: number
} & CarouselProps

const CarouselContext = React.createContext<CarouselContextProps | null>(null)

function useCarousel() {
  const context = React.useContext(CarouselContext)

  if (!context) {
    throw new Error("useCarousel must be used within a <Carousel />")
  }

  return context
}

// Ours, kept out of `useCarousel`'s value: what the slides and the status
// read from the root.
type CarouselSlidesContextProps = {
  slides: HTMLElement[]
  snapCount: number
  slideRoleLabel: string
  slidePositionLabel?: (position: number, total: number) => string
  inertSlides: boolean
  hiddenSlides?: ReadonlySet<Element>
}

const CarouselSlidesContext = React.createContext<CarouselSlidesContextProps>({
  slides: [],
  snapCount: 0,
  slideRoleLabel: "slide",
  inertSlides: false,
})

function carouselPosition(position: number, total: number) {
  return `${position} of ${total}`
}

function Carousel({
  orientation = "horizontal",
  opts,
  setApi,
  plugins,
  className,
  children,
  carouselLabel,
  carouselRoleLabel = "carousel",
  slideRoleLabel = "slide",
  slidePositionLabel,
  inertSlides = false,
  ...props
}: React.ComponentProps<"div"> & CarouselProps & CarouselAddedProps) {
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

  const [selectedIndex, setSelectedIndex] = React.useState(0)
  const [slides, setSlides] = React.useState<HTMLElement[]>([])
  const [snapCount, setSnapCount] = React.useState(0)

  React.useEffect(() => {
    if (!api) return
    const update = () => {
      setSelectedIndex(api.selectedScrollSnap())
      setSlides(api.slideNodes())
      setSnapCount(api.scrollSnapList().length)
    }
    update()
    api.on("select", update).on("reInit", update)
    return () => {
      api.off("select", update).off("reInit", update)
    }
  }, [api])

  const [hiddenSlides, setHiddenSlides] = React.useState<Set<Element>>()

  React.useEffect(() => {
    if (!api || !inertSlides) return
    // Not Embla's slidesInView(): it counts a slide that only touches the
    // viewport's edge (no visible area), which is where the next slide of a
    // full-width carousel sits. A slide not reported yet is not hidden.
    const minimumVisible = 0.01
    const hidden = new Set<Element>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio >= minimumVisible) {
            hidden.delete(entry.target)
          } else {
            hidden.add(entry.target)
          }
        }
        setHiddenSlides(new Set(hidden))
      },
      { root: api.rootNode(), threshold: minimumVisible }
    )
    for (const slide of slides) observer.observe(slide)
    return () => {
      observer.disconnect()
      setHiddenSlides(undefined)
    }
  }, [api, inertSlides, slides])

  return (
    <CarouselContext.Provider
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
        selectedIndex,
        slideCount: slides.length,
      }}
    >
      <CarouselSlidesContext.Provider
        value={{
          slides,
          snapCount,
          slideRoleLabel,
          slidePositionLabel,
          inertSlides,
          hiddenSlides: inertSlides ? hiddenSlides : undefined,
        }}
      >
        <div
          onKeyDownCapture={handleKeyDown}
          className={cn("relative", className)}
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- upstream: a <section> would change its DOM
          role="region"
          aria-roledescription={carouselRoleLabel}
          aria-label={carouselLabel}
          data-slot="carousel"
          {...props}
        >
          {children}
        </div>
      </CarouselSlidesContext.Provider>
    </CarouselContext.Provider>
  )
}

function CarouselContent({ className, ...props }: React.ComponentProps<"div">) {
  const { carouselRef, orientation } = useCarousel()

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

function CarouselItem({
  className,
  ref,
  inert,
  ...props
}: React.ComponentProps<"div">) {
  const { orientation } = useCarousel()
  const {
    slides,
    slideRoleLabel,
    slidePositionLabel,
    inertSlides,
    hiddenSlides,
  } = React.useContext(CarouselSlidesContext)
  const [node, setNode] = React.useState<HTMLDivElement | null>(null)
  const [holdsFocus, setHoldsFocus] = React.useState(false)

  const itemRef = React.useCallback(
    (element: HTMLDivElement | null) => {
      setNode(element)
      if (typeof ref === "function") return ref(element)
      if (ref) ref.current = element
    },
    [ref]
  )

  // With `inertSlides`, a slide holding focus is never made inert, even out
  // of view, so focus cannot drop to the page. During `focusout` the next
  // element is not focused yet, and when the window loses focus the element
  // stays active, so the check waits a task. The first check is a layout
  // effect from the moment `inertSlides` is on, before the slides out of view
  // are known, so a slide already holding focus is never committed inert.
  React.useLayoutEffect(() => {
    if (!node || !inertSlides) return
    let timer: ReturnType<typeof setTimeout> | undefined
    // The node's own root: inside a shadow root, the document's
    // activeElement is the shadow host.
    const check = () => {
      const root = node.getRootNode()
      const active =
        root instanceof Document || root instanceof ShadowRoot
          ? root.activeElement
          : null
      setHoldsFocus(node.contains(active))
    }
    const onFocusIn = () => {
      clearTimeout(timer)
      setHoldsFocus(true)
    }
    const onFocusOut = () => {
      clearTimeout(timer)
      timer = setTimeout(check)
    }
    check()
    node.addEventListener("focusin", onFocusIn)
    node.addEventListener("focusout", onFocusOut)
    return () => {
      clearTimeout(timer)
      node.removeEventListener("focusin", onFocusIn)
      node.removeEventListener("focusout", onFocusOut)
    }
  }, [node, inertSlides])

  const position = node ? slides.indexOf(node) : -1
  const hidden = node !== null && Boolean(hiddenSlides?.has(node))

  return (
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- upstream: a slide holds any content
      role="group"
      aria-roledescription={slideRoleLabel}
      aria-label={
        slidePositionLabel && position >= 0 && !props["aria-labelledby"]
          ? slidePositionLabel(position + 1, slides.length)
          : undefined
      }
      inert={inert || (hidden && !holdsFocus)}
      ref={itemRef}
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

// a11y fix: with `focusableWhenDisabled` the button is `aria-disabled`, not
// `disabled`, so Button's `disabled:` look is restated under the same kind of
// variant, only while the arrow cannot scroll. A caller's plain class loses
// to it as it does to upstream's.
const DISABLED_LOOK =
  "aria-disabled:pointer-events-none aria-disabled:opacity-50"

function CarouselPrevious({
  className,
  variant = "outline",
  size = "icon-sm",
  previousLabel = "Previous slide",
  ...props
}: React.ComponentProps<typeof Button> & {
  /** Accessible name of the button (upstream's `"Previous slide"`). */
  previousLabel?: string
}) {
  const { orientation, scrollPrev, canScrollPrev } = useCarousel()
  // a11y fix only where the arrow decides: a caller's `disabled` (even
  // `undefined`) replaces ours, as in upstream, and keeps its meaning.
  const keepsFocus = !("disabled" in props) && !canScrollPrev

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
        keepsFocus && DISABLED_LOOK,
        className
      )}
      disabled={!canScrollPrev}
      // a11y fix: a disabled button holding focus would drop it to the page,
      // out of reach of the carousel's arrow keys. Only while disabled, so an
      // enabled arrow has upstream's DOM (no aria-disabled="false").
      focusableWhenDisabled={keepsFocus}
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
      <span className="sr-only">{previousLabel}</span>
    </Button>
  )
}

function CarouselNext({
  className,
  variant = "outline",
  size = "icon-sm",
  nextLabel = "Next slide",
  ...props
}: React.ComponentProps<typeof Button> & {
  /** Accessible name of the button (upstream's `"Next slide"`). */
  nextLabel?: string
}) {
  const { orientation, scrollNext, canScrollNext } = useCarousel()
  // a11y fix only where the arrow decides: a caller's `disabled` (even
  // `undefined`) replaces ours, as in upstream, and keeps its meaning.
  const keepsFocus = !("disabled" in props) && !canScrollNext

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
        keepsFocus && DISABLED_LOOK,
        className
      )}
      disabled={!canScrollNext}
      // a11y fix: a disabled button holding focus would drop it to the page,
      // out of reach of the carousel's arrow keys. Only while disabled, so an
      // enabled arrow has upstream's DOM (no aria-disabled="false").
      focusableWhenDisabled={keepsFocus}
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
      <span className="sr-only">{nextLabel}</span>
    </Button>
  )
}

function CarouselStatus({
  className,
  positionLabel = carouselPosition,
  ...props
}: Omit<React.ComponentProps<"output">, "children"> & {
  /** Formats the selected position and the number of positions. */
  positionLabel?: (position: number, total: number) => string
}) {
  const { selectedIndex, slideCount } = useCarousel()
  const { snapCount } = React.useContext(CarouselSlidesContext)

  return (
    <output
      data-slot="carousel-status"
      className={cn("cn-carousel-status tabular-nums", className)}
      {...props}
    >
      {slideCount > 0 && snapCount > 0
        ? positionLabel(selectedIndex + 1, snapCount)
        : null}
    </output>
  )
}

export {
  type CarouselApi,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  CarouselStatus,
  useCarousel,
}
