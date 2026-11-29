import { Slider as SliderPrimitive } from "@base-ui/react/slider"

import { cn } from "@athene-x/ui/lib/utils"

const sizes = {
  sm: "[--slider-thumb:1rem] [--slider-control:2rem]",
  default: "[--slider-thumb:1.25rem] [--slider-control:2.25rem]",
  lg: "[--slider-thumb:1.5rem] [--slider-control:2.5rem]",
}

type SliderValue = number | readonly number[]

type SliderProps<Value extends SliderValue> = Omit<
  SliderPrimitive.Root.Props<Value>,
  "className" | "children"
> &
  Pick<SliderPrimitive.Thumb.Props, "getAriaLabel" | "getAriaValueText"> & {
    className?: string
    /** Size of the thumb and track hit area. */
    size?: keyof typeof sizes
    /** Accessible name when a single slider has no associated field label. */
    valueLabel?: string
    /** Default accessible names for a two-thumb range. */
    minimumLabel?: string
    maximumLabel?: string
  }

function Slider<Value extends SliderValue = number>({
  className,
  size = "default",
  value,
  defaultValue,
  valueLabel,
  minimumLabel = "Minimum value",
  maximumLabel = "Maximum value",
  getAriaLabel,
  getAriaValueText,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  thumbAlignment = "edge",
  ...props
}: SliderProps<Value>) {
  const initial = value ?? defaultValue
  const count = Array.isArray(initial) ? initial.length : 1
  const single = count === 1
  const thumbLabel =
    getAriaLabel ??
    (single
      ? undefined
      : (index: number) => {
          if (count === 2) return index === 0 ? minimumLabel : maximumLabel
          return `${ariaLabel ?? valueLabel ?? "Value"} ${index + 1}`
        })

  return (
    <SliderPrimitive.Root<Value>
      data-slot="slider"
      value={value}
      defaultValue={defaultValue}
      thumbAlignment={thumbAlignment}
      role={!single && (ariaLabel || labelledBy) ? "group" : undefined}
      aria-label={single ? undefined : ariaLabel}
      aria-labelledby={single ? undefined : labelledBy}
      {...props}
      className={cn(
        "min-w-0 data-horizontal:w-full data-vertical:h-40",
        sizes[size],
        className
      )}
    >
      <SliderPrimitive.Control
        data-slot="slider-control"
        className="relative flex touch-none items-center justify-center select-none data-disabled:opacity-50 data-horizontal:h-(--slider-control) data-horizontal:w-full data-vertical:h-full data-vertical:w-(--slider-control)"
      >
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative overflow-hidden rounded-full bg-muted-foreground/70 data-horizontal:h-1.5 data-horizontal:w-full data-vertical:h-full data-vertical:w-1.5"
        >
          <SliderPrimitive.Indicator
            data-slot="slider-range"
            className="bg-primary data-horizontal:h-full data-vertical:w-full"
          />
        </SliderPrimitive.Track>
        {Array.from({ length: count }, (_, index) => (
          <SliderPrimitive.Thumb
            key={index}
            data-slot="slider-thumb"
            aria-labelledby={single ? labelledBy : undefined}
            aria-label={single ? (ariaLabel ?? valueLabel) : undefined}
            aria-describedby={describedBy}
            getAriaLabel={thumbLabel}
            getAriaValueText={getAriaValueText}
            className="relative grid size-(--slider-thumb) place-items-center rounded-full border-(length:--control-border-width) border-primary bg-background shadow-(--control-shadow) transition-shadow outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50 motion-reduce:transition-none data-disabled:cursor-not-allowed"
          />
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { Slider }
