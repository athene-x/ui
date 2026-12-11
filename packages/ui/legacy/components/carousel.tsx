"use client"

import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
} from "@tabler/icons-react"
import useEmblaCarousel, {
  type UseEmblaCarouselType,
} from "embla-carousel-react"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useState,
} from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { cn } from "@athene-x/ui/lib/utils"

type CarouselApi = UseEmblaCarouselType[1]
type CarouselOptions = Parameters<typeof useEmblaCarousel>[0]
type CarouselPlugins = Parameters<typeof useEmblaCarousel>[1]
type Orientation = "horizontal" | "vertical"
type Direction = "ltr" | "rtl"

type CarouselProps = Omit<React.ComponentProps<"section">, "dir"> & {
  /** Passed to Embla. An explicit orientation or direction takes precedence. */
  opts?: CarouselOptions
  /** Embla plugins. Autoplay controls should let users pause automatic rotation. */
  plugins?: CarouselPlugins
  orientation?: Orientation
  dir?: Direction
  /** Receives the initialized Embla API. */
  setApi?: (api: CarouselApi) => void
  /** Accessible name of the region when aria-label and aria-labelledby are omitted. */
  carouselLabel?: string
  /** Accessible role description of the region. */
  carouselRoleLabel?: string
  /** Accessible role description of each slide. */
  slideRoleLabel?: string
  /** Supplies a name to slides without an explicit aria-label or aria-labelledby. */
  slidePositionLabel?: (position: number, total: number) => string
}

const slidePosition = (position: number, total: number) =>
  `${position} of ${total}`

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function getCarouselSnapshot(api?: CarouselApi) {
  return {
    canScrollPrev: api?.canScrollPrev() ?? false,
    canScrollNext: api?.canScrollNext() ?? false,
    slides: api?.slideNodes() ?? [],
    selected: api?.selectedScrollSnap() ?? 0,
    snapCount: api?.scrollSnapList().length ?? 0,
  }
}

type CarouselContextValue = ReturnType<typeof getCarouselSnapshot> & {
  api: CarouselApi
  carouselRef: UseEmblaCarouselType[0]
  orientation: Orientation
  dir: Direction
  opts: CarouselOptions
  viewportId: string
  visibleSlides: ReadonlySet<HTMLElement> | undefined
  scrollPrev: () => void
  scrollNext: () => void
  slideRoleLabel: string
  slidePositionLabel: NonNullable<CarouselProps["slidePositionLabel"]>
}

const CarouselContext = createContext<CarouselContextValue | null>(null)

function useCarousel() {
  const carousel = useContext(CarouselContext)
  if (!carousel)
    throw new Error("Carousel parts must be rendered within <Carousel>.")
  return carousel
}

function Carousel({
  opts,
  plugins,
  orientation = opts?.axis === "y" ? "vertical" : "horizontal",
  dir = opts?.direction ?? "ltr",
  setApi,
  carouselLabel = "Slides",
  carouselRoleLabel = "carousel",
  slideRoleLabel = "slide",
  slidePositionLabel = slidePosition,
  className,
  children,
  ...props
}: CarouselProps) {
  const viewportId = useId()
  const [carouselRef, api] = useEmblaCarousel(
    {
      ...opts,
      axis: orientation === "vertical" ? "y" : "x",
      direction: dir,
      breakpoints: {
        ...opts?.breakpoints,
        "(prefers-reduced-motion: reduce)": {
          ...opts?.breakpoints?.["(prefers-reduced-motion: reduce)"],
          duration: 0,
        },
      },
    },
    plugins
  )
  const [snapshot, setSnapshot] = useState(() => getCarouselSnapshot())
  const [visibleSlides, setVisibleSlides] = useState<ReadonlySet<HTMLElement>>()

  useEffect(() => {
    if (api) setApi?.(api)
  }, [api, setApi])

  useEffect(() => {
    if (!api) return

    const update = () => setSnapshot(getCarouselSnapshot(api))
    update()
    api.on("select", update).on("reInit", update)
    return () => {
      api.off("select", update).off("reInit", update)
    }
  }, [api])

  useEffect(() => {
    if (!api) return

    // Slides touching a viewport edge report isIntersecting with zero visible area.
    const inView = new Set<HTMLElement>()
    const minimumVisible = 0.01
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const slide = entry.target as HTMLElement
          if (entry.intersectionRatio >= minimumVisible) inView.add(slide)
          else inView.delete(slide)
        }
        setVisibleSlides(new Set(inView))
      },
      { root: api.rootNode(), threshold: minimumVisible }
    )

    for (const slide of snapshot.slides) observer.observe(slide)
    return () => observer.disconnect()
  }, [api, snapshot.slides])

  function scrollPrev() {
    api?.scrollPrev(prefersReducedMotion())
  }

  function scrollNext() {
    api?.scrollNext(prefersReducedMotion())
  }

  return (
    <CarouselContext.Provider
      value={{
        ...snapshot,
        api,
        carouselRef,
        orientation,
        dir,
        opts,
        viewportId,
        visibleSlides,
        scrollPrev,
        scrollNext,
        slideRoleLabel,
        slidePositionLabel,
      }}
    >
      <section
        aria-label={carouselLabel}
        aria-roledescription={carouselRoleLabel}
        {...props}
        dir={dir}
        data-slot="carousel"
        data-orientation={orientation}
        className={cn("grid min-w-0 gap-2", className)}
      >
        {children}
      </section>
    </CarouselContext.Provider>
  )
}

function CarouselContent({ className, ...props }: React.ComponentProps<"div">) {
  const { carouselRef, orientation, viewportId } = useCarousel()

  return (
    <div
      id={viewportId}
      ref={carouselRef}
      className="min-w-0 overflow-hidden"
      data-slot="carousel-content"
    >
      <div
        data-slot="carousel-track"
        {...props}
        className={cn(
          "flex",
          orientation === "vertical"
            ? "h-48 touch-pan-x flex-col"
            : "touch-pan-y",
          className
        )}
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
  const { slides, visibleSlides, slideRoleLabel, slidePositionLabel } =
    useCarousel()
  const [node, setNode] = useState<HTMLDivElement | null>(null)
  const setItemRef = useCallback(
    (element: HTMLDivElement | null) => {
      setNode(element)
      if (typeof ref === "function") return ref(element)
      if (ref) ref.current = element
    },
    [ref]
  )
  const position = node ? slides.indexOf(node) : -1
  const outside =
    node !== null && visibleSlides !== undefined && !visibleSlides.has(node)

  return (
    // A slide can contain any content, so it uses the ARIA group role.
    /* oxlint-disable jsx-a11y/prefer-tag-over-role */
    <div
      role="group"
      aria-roledescription={slideRoleLabel}
      aria-label={
        position >= 0
          ? slidePositionLabel(position + 1, slides.length)
          : undefined
      }
      {...props}
      data-slot="carousel-item"
      inert={inert || outside}
      ref={setItemRef}
      className={cn(
        "min-h-0 min-w-0 shrink-0 grow-0 basis-full p-1",
        className
      )}
    />
    /* oxlint-enable jsx-a11y/prefer-tag-over-role */
  )
}

type CarouselControlProps = React.ComponentProps<typeof Button>
type CarouselArrowProps = CarouselControlProps & {
  back?: boolean
  label: string
}

function CarouselArrow({
  back = false,
  label,
  disabled,
  variant = "outline",
  size = "icon",
  onClick,
  onKeyDownCapture,
  className,
  ...props
}: CarouselArrowProps) {
  const {
    orientation,
    dir,
    viewportId,
    canScrollPrev,
    canScrollNext,
    scrollPrev,
    scrollNext,
  } = useCarousel()
  const vertical = orientation === "vertical"
  const previousIcon = vertical
    ? IconChevronUp
    : dir === "rtl"
      ? IconChevronRight
      : IconChevronLeft
  const nextIcon = vertical
    ? IconChevronDown
    : dir === "rtl"
      ? IconChevronLeft
      : IconChevronRight
  const Arrow = back ? previousIcon : nextIcon
  const previousKey = vertical
    ? "ArrowUp"
    : dir === "rtl"
      ? "ArrowRight"
      : "ArrowLeft"
  const nextKey = vertical
    ? "ArrowDown"
    : dir === "rtl"
      ? "ArrowLeft"
      : "ArrowRight"

  return (
    <Button
      aria-controls={viewportId}
      aria-label={label}
      focusableWhenDisabled
      {...props}
      data-slot={back ? "carousel-previous" : "carousel-next"}
      variant={variant}
      size={size}
      className={cn(
        "aria-disabled:opacity-50 motion-reduce:transition-none motion-reduce:active:translate-y-0",
        className
      )}
      disabled={disabled || !(back ? canScrollPrev : canScrollNext)}
      onKeyDownCapture={(event) => {
        onKeyDownCapture?.(event)
        if (
          event.defaultPrevented ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey
        )
          return
        if (event.key === previousKey || event.key === nextKey) {
          event.preventDefault()
          if (event.key === previousKey) scrollPrev()
          else scrollNext()
        }
      }}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) {
          if (back) scrollPrev()
          else scrollNext()
        }
      }}
    >
      <Arrow aria-hidden="true" />
    </Button>
  )
}

function CarouselPrevious({
  previousLabel = "Previous slide",
  ...props
}: CarouselControlProps & {
  /** Accessible name of the previous slide control. */
  previousLabel?: string
}) {
  return <CarouselArrow back label={previousLabel} {...props} />
}

function CarouselNext({
  nextLabel = "Next slide",
  ...props
}: CarouselControlProps & {
  /** Accessible name of the next slide control. */
  nextLabel?: string
}) {
  return <CarouselArrow label={nextLabel} {...props} />
}

function CarouselStatus({
  className,
  positionLabel = slidePosition,
  ...props
}: Omit<React.ComponentProps<"output">, "children"> & {
  /** Formats the current position and number of navigation stops. */
  positionLabel?: (position: number, total: number) => string
}) {
  const { selected, snapCount } = useCarousel()
  return (
    <output
      {...props}
      data-slot="carousel-status"
      className={cn("text-sm text-muted-foreground tabular-nums", className)}
    >
      {snapCount > 0 ? positionLabel(selected + 1, snapCount) : null}
    </output>
  )
}

export {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselStatus,
  useCarousel,
}
