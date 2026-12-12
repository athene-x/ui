import { Slider as SliderPrimitive } from "@base-ui/react/slider"
import { cva } from "class-variance-authority"
import { cn } from "cn"

// Ours: the size goes through cva because the style transform only resolves a
// cn-* name that is a plain string, not one behind a condition. It sits on the
// Control, next to upstream's name, and reaches the track and thumb with
// selectors in the style files.
const sliderVariants = cva("", {
  variants: {
    size: {
      default: "",
      lg: "cn-slider-size-lg",
    },
  },
})

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  size = "default",
  valueLabel,
  minimumLabel,
  maximumLabel,
  getAriaLabel,
  getAriaValueText,
  ...props
}: SliderPrimitive.Root.Props & {
  /** Size of the thumb and the track. `lg` sets the thumb two spacing steps and the track half a step larger. */
  size?: "default" | "lg"
  /** Name of a single thumb; `<valueLabel> N` for each of three or more. */
  valueLabel?: string
  /** Name of the first thumb of a range. */
  minimumLabel?: string
  /** Name of the second thumb of a range. */
  maximumLabel?: string
  /** Name of each thumb, by index. Wins over the labels above. */
  getAriaLabel?: SliderPrimitive.Thumb.Props["getAriaLabel"]
  /** Text of each thumb's value, by value and index. */
  getAriaValueText?: SliderPrimitive.Thumb.Props["getAriaValueText"]
}) {
  // A number, or no value at all, is one thumb (a11y fix: upstream makes two
  // of it, from [min, max], and both read the one value).
  const _values = Array.isArray(value)
    ? value
    : typeof value === "number"
      ? [value]
      : Array.isArray(defaultValue)
        ? defaultValue
        : typeof defaultValue === "number"
          ? [defaultValue]
          : [min]

  const thumbLabel = (index: number): string | undefined => {
    if (getAriaLabel) return undefined
    if (_values.length === 1) return valueLabel
    if (_values.length === 2) return index === 0 ? minimumLabel : maximumLabel
    return valueLabel === undefined ? undefined : `${valueLabel} ${index + 1}`
  }

  return (
    <SliderPrimitive.Root
      className={cn("data-horizontal:w-full data-vertical:h-full", className)}
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      thumbAlignment="edge"
      {...props}
    >
      <SliderPrimitive.Control
        className={cn(
          "cn-slider relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:w-auto data-vertical:flex-col",
          sliderVariants({ size })
        )}
      >
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="cn-slider-track relative grow overflow-hidden select-none"
        >
          <SliderPrimitive.Indicator
            data-slot="slider-range"
            className="cn-slider-range select-none data-horizontal:h-full data-vertical:w-full"
          />
        </SliderPrimitive.Track>
        {Array.from({ length: _values.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={index}
            aria-label={thumbLabel(index)}
            getAriaLabel={getAriaLabel}
            getAriaValueText={getAriaValueText}
            className="cn-slider-thumb block shrink-0 select-none disabled:pointer-events-none disabled:opacity-50"
          />
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { Slider }
