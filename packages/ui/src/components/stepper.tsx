"use client"

import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { warnOnce } from "@athene-x/ui/lib/warn"

type StepStatus = "complete" | "current" | "upcoming"
type StepperOrientation = "horizontal" | "vertical"
type StepperSize = "default" | "sm"

type StepperContextValue = {
  id: string
  value: number
  setValue: (value: number) => void
  reached: number
  total: number
  setTotal: (total: number) => void
  stepLabel: (current: number, total: number) => string
  linear: boolean
  orientation: StepperOrientation
  size: StepperSize
  /** A horizontal list with so many steps that a narrow one is compacted. */
  many: boolean
  completeLabel: string
  errorLabel: string
  optionalLabel: string
  rootRef: React.RefObject<HTMLElement | null>
}

const StepperContext = createContext<StepperContextValue | null>(null)

function useStepper(part: string) {
  const context = useContext(StepperContext)
  if (!context) {
    throw new Error(`${part} must be used inside <Stepper>.`)
  }
  return context
}

type StepperItemContextValue = {
  step: number
  status: StepStatus
  error: boolean
  disabled: boolean
  optional: boolean
}

const StepperItemContext = createContext<StepperItemContextValue | null>(null)

function useStepperItem(part: string) {
  const context = useContext(StepperItemContext)
  if (!context) {
    throw new Error(`${part} must be used inside <StepperItem>.`)
  }
  return context
}

const titleId = (id: string, step: number) => `${id}-title-${step}`

// From this many steps, a narrow list shows only the current one and a step
// count, since a row of indicators no longer fits on a phone.
const COMPACT_FROM = 5

type RenderProps<E extends keyof React.JSX.IntrinsicElements> = Omit<
  useRender.ComponentProps<E>,
  "className"
> & { className?: string }

// Every root sets the indicator size, so a nested stepper inherits none.
const stepperVariants = cva("cn-stepper flex min-w-0 flex-col gap-6", {
  variants: {
    size: {
      default: "[--stepper-indicator-size:2rem]",
      sm: "[--stepper-indicator-size:1.5rem]",
    },
  },
  defaultVariants: {
    size: "default",
  },
})

type StepperProps = RenderProps<"div"> & {
  /** Index of the current step, starting at 0. Use with `onValueChange`. */
  value?: number
  /** Index of the step to start on when uncontrolled. */
  defaultValue?: number
  /** Called with the new step index when a step is chosen in the list. */
  onValueChange?: (value: number) => void
  /**
   * When true, people move forward only through your own Next button (where
   * you can validate). Steps up to the furthest one reached stay clickable,
   * and the ones before it show as finished. To start the flow over, change
   * the Stepper's `key`.
   *
   * When false, any step can be chosen, and a step shows as finished only
   * when its `StepperItem` has `completed`.
   */
  linear?: boolean
  /** Lay steps out in a row or a column. */
  orientation?: StepperOrientation
  /** Size of the step indicators. */
  size?: StepperSize
  /** Read by screen readers after the title of a finished step. */
  completeLabel?: string
  /** Read by screen readers after the title of a step with `error`. */
  errorLabel?: string
  /** Shown under the title of a step with `optional`. */
  optionalLabel?: string
  /**
   * The step count shown when a long list is too narrow for every step,
   * such as "Step 2 of 6".
   */
  stepLabel?: (current: number, total: number) => string
}

/**
 * Shows where someone is in a multi-step flow. Holds the current step (a
 * zero-based index) and shares it with `StepperList`.
 */
function Stepper({
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  linear = true,
  orientation = "horizontal",
  size = "default",
  completeLabel = "Completed",
  errorLabel = "Needs attention",
  optionalLabel = "Optional",
  stepLabel = (current, total) => `Step ${current} of ${total}`,
  className,
  render,
  ...props
}: StepperProps) {
  const id = useId()
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const value = valueProp ?? uncontrolled
  const [reached, setReached] = useState(value)
  if (value > reached) setReached(value)
  const [total, setTotal] = useState(0)
  const rootRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!(Number.isInteger(value) && value >= 0)) {
      warnOnce(
        `Stepper: \`value\` must be a whole number of 0 or more (the index of the current step), but got ${String(value)}.`
      )
    }
  }, [value])

  const setValue = (next: number) => {
    if (next === value) return
    if (valueProp === undefined) setUncontrolled(next)
    onValueChange?.(next)
  }

  const element = useRender({
    defaultTagName: "div",
    render,
    ref: rootRef,
    state: { slot: "stepper" },
    props: mergeProps<"div">(
      {
        className: cn(stepperVariants({ size }), className),
      },
      props
    ),
  })

  return (
    <StepperContext.Provider
      value={{
        id,
        value,
        setValue,
        reached,
        total,
        setTotal,
        stepLabel,
        linear,
        orientation,
        size,
        many: orientation === "horizontal" && total >= COMPACT_FROM,
        completeLabel,
        errorLabel,
        optionalLabel,
        rootRef,
      }}
    >
      {element}
    </StepperContext.Provider>
  )
}

const stepperListVariants = cva("@container/stepper-list flex min-w-0", {
  variants: {
    orientation: {
      horizontal: "items-start gap-2",
      vertical: "flex-col",
    },
  },
})

/**
 * The ordered list of steps. Give it an `aria-label` that names the flow,
 * such as "Add customer".
 */
function StepperList({ className, render, ...props }: RenderProps<"ol">) {
  const { orientation, many, setTotal } = useStepper("StepperList")
  const ref = useRef<HTMLOListElement>(null)

  useLayoutEffect(() => {
    // The list's own steps, not those of a stepper nested in one.
    setTotal(
      [...(ref.current?.children ?? [])].filter(
        (child) => child.getAttribute("data-slot") === "stepper-item"
      ).length
    )
  })
  const labelled = Boolean(props["aria-label"] || props["aria-labelledby"])

  useEffect(() => {
    if (!labelled) {
      warnOnce(
        'StepperList: add an `aria-label` that names the flow (such as "Add customer"), so screen readers can tell what the steps are for.'
      )
    }
  }, [labelled])

  return useRender({
    defaultTagName: "ol",
    render,
    ref,
    state: { slot: "stepper-list", many },
    props: mergeProps<"ol">(
      {
        className: cn(stepperListVariants({ orientation }), className),
      },
      props
    ),
  })
}

// On a narrow horizontal list, the steps that are not current shrink to their
// indicator; with many steps, only the current one stays, with the count.
const stepperItemVariants = cva(
  "relative isolate grid min-w-0 gap-x-2 [:where(&:has(>[data-slot=stepper-trigger])>:is([data-slot=stepper-indicator],[data-slot=stepper-description],[data-slot=stepper-optional]))]:pointer-events-none",
  {
    variants: {
      orientation: {
        horizontal:
          "items-start [:where(&:last-child)]:flex-none [:where(&:last-child)]:grid-cols-[auto_minmax(0,auto)] [:where(&:not(:last-child))]:flex-auto [:where(&:not(:last-child))]:grid-cols-[auto_minmax(0,auto)_minmax(1rem,1fr)]",
        vertical:
          "grid-cols-[auto_minmax(0,1fr)] gap-x-3 [:where(&:not(:last-child))]:pb-6",
      },
      narrow: {
        none: "",
        shrink: "@max-md/stepper-list:flex-none @max-md/stepper-list:gap-x-0",
        grow: "@max-md/stepper-list:flex-auto",
        // Not sr-only: its trigger would stay in the tab order with no box to show
        // a focus ring on.
        hide: "@max-md/stepper-list:hidden @max-md/stepper-list:flex-auto",
      },
    },
  }
)

const stepperOptionalVariants = cva(
  "col-start-2 min-w-0 text-xs/snug text-muted-foreground",
  {
    variants: {
      orientation: {
        horizontal: "@max-md/stepper-list:hidden",
        vertical: "",
      },
    },
  }
)

type StepperItemProps = Omit<React.ComponentProps<"li">, "className"> & {
  className?: string
  /** Index of this step, starting at 0. */
  step: number
  /** Marks the step as needing attention, such as when its fields are invalid. */
  error?: boolean
  /** Stops the step from being chosen in the list. */
  disabled?: boolean
  /**
   * Whether the step is finished. Without it, a linear stepper counts the
   * steps before the furthest one reached as finished, and a non-linear
   * stepper counts none.
   */
  completed?: boolean
  /**
   * Marks a step people can skip, with `optionalLabel` under its title. It
   * only informs: it doesn't change which steps can be chosen.
   */
  optional?: boolean
}

/**
 * One step. Put a `StepperIndicator`, then a `StepperTrigger` (people can
 * click it to go to the step) or a `StepperTitle` (status only), an optional
 * `StepperDescription`, and a `StepperSeparator` on every step but the last.
 */
function StepperItem({
  step,
  error = false,
  disabled = false,
  completed,
  optional = false,
  className,
  children,
  ...props
}: StepperItemProps) {
  const {
    value,
    reached,
    linear,
    orientation,
    many,
    total,
    stepLabel,
    optionalLabel,
  } = useStepper("StepperItem")
  const status: StepStatus =
    step === value
      ? "current"
      : (completed ?? (linear && step < reached))
        ? "complete"
        : "upcoming"
  const current = status === "current"
  const narrow =
    orientation === "vertical"
      ? "none"
      : many
        ? current
          ? "grow"
          : "hide"
        : current
          ? "none"
          : "shrink"

  return (
    <StepperItemContext.Provider
      value={{ step, status, error, disabled, optional }}
    >
      <li
        data-slot="stepper-item"
        data-step-status={status}
        data-error={error || undefined}
        data-optional={optional || undefined}
        {...props}
        className={cn(stepperItemVariants({ orientation, narrow }), className)}
      >
        {children}
        {optional && (
          // Hidden from screen readers, which hear it with the title instead.
          <span
            data-slot="stepper-optional"
            aria-hidden
            className={cn(stepperOptionalVariants({ orientation }))}
          >
            {optionalLabel}
          </span>
        )}
        {current && many && (
          <span
            data-slot="stepper-count"
            aria-hidden
            className="col-start-3 row-start-1 hidden min-h-(--stepper-indicator-size) items-center justify-self-end text-xs whitespace-nowrap text-muted-foreground @max-md/stepper-list:flex"
          >
            {stepLabel(step + 1, total)}
          </span>
        )}
      </li>
    </StepperItemContext.Provider>
  )
}

const stepperIndicatorVariants = cva(
  "col-start-1 row-start-1 inline-flex size-(--stepper-indicator-size) shrink-0 items-center justify-center rounded-full border font-medium tabular-nums transition-colors motion-reduce:transition-none [:where(&_svg)]:pointer-events-none [:where(&_svg)]:shrink-0",
  {
    variants: {
      size: {
        default: "text-sm [:where(&_svg)]:size-4",
        sm: "text-xs [:where(&_svg)]:size-3.5",
      },
      status: {
        complete: "border-primary bg-primary text-primary-foreground",
        current:
          "border-primary bg-background text-foreground ring-3 ring-primary/15",
        upcoming: "border-border bg-background text-muted-foreground",
      },
      // The icon is drawn in --background, as a solid destructive Badge's text
      // is: white on the light theme's red, and dark on the dark theme's
      // lighter red, where white is under 3:1.
      error: {
        true: "border-destructive bg-destructive text-background ring-destructive/20",
        false: "",
      },
    },
  }
)

type StepperIndicatorProps = Omit<React.ComponentProps<"span">, "className"> & {
  className?: string
  /** Replaces the step number, such as with an icon. Finished and error steps still show their own icon. */
  children?: React.ReactNode
}

/** The circle with the step number, or a check once the step is finished. */
function StepperIndicator({
  className,
  children,
  ...props
}: StepperIndicatorProps) {
  const { size } = useStepper("StepperIndicator")
  const { step, status, error } = useStepperItem("StepperIndicator")

  return (
    <span
      data-slot="stepper-indicator"
      aria-hidden
      {...props}
      className={cn(
        stepperIndicatorVariants({ size, status, error }),
        className
      )}
    >
      {error ? (
        <IconPlaceholder
          lucide="CircleAlertIcon"
          tabler="IconExclamationCircle"
          hugeicons="AlertCircleIcon"
          phosphor="WarningCircleIcon"
          remixicon="RiErrorWarningLine"
        />
      ) : status === "complete" ? (
        <IconPlaceholder
          lucide="CheckIcon"
          tabler="IconCheck"
          hugeicons="Tick02Icon"
          phosphor="CheckIcon"
          remixicon="RiCheckLine"
        />
      ) : (
        (children ?? step + 1)
      )}
    </span>
  )
}

// On a narrow horizontal list only the current step keeps its words, so the
// row of indicators still fits.
const stepperTitleVariants = cva(
  "cn-stepper-title col-start-2 row-start-1 flex min-h-(--stepper-indicator-size) min-w-0 items-center text-start break-words",
  {
    variants: {
      status: {
        complete: "text-foreground",
        current: "text-foreground",
        upcoming: "text-muted-foreground",
      },
      narrow: {
        true: "@max-md/stepper-list:sr-only",
        false: "",
      },
    },
  }
)

function StatusText() {
  const { completeLabel, errorLabel, optionalLabel } =
    useStepper("StepperTitle")
  const { status, error, optional } = useStepperItem("StepperTitle")
  const labels = [
    optional && optionalLabel,
    error ? errorLabel : status === "complete" && completeLabel,
  ].filter(Boolean)
  return labels.length > 0 ? (
    <span className="sr-only"> {labels.join(", ")}</span>
  ) : null
}

/** The name of a step that people can't click, as in a status flow. */
function StepperTitle({
  className,
  render,
  children,
  ...props
}: RenderProps<"span">) {
  const { id, orientation } = useStepper("StepperTitle")
  const { step, status } = useStepperItem("StepperTitle")

  return useRender({
    defaultTagName: "span",
    render,
    state: { slot: "stepper-title" },
    props: mergeProps<"span">(
      {
        "aria-current": status === "current" ? "step" : undefined,
        className: cn(
          stepperTitleVariants({
            status,
            narrow: orientation === "horizontal" && status !== "current",
          }),
          className
        ),
        children: (
          <>
            {children}
            <StatusText />
          </>
        ),
      },
      props,
      // Last: the panel's `aria-labelledby` points at this id.
      { id: titleId(id, step) }
    ),
  })
}

// The whole step is the click target: the trigger's ::before is stretched
// over it, and the focus ring sits on it too, around the indicator as well.
const stepperTriggerVariants = cva(
  "cursor-pointer outline-none before:absolute before:-inset-1 before:-z-1 before:rounded-md before:transition-colors hover:not-disabled:before:bg-muted/60 focus-visible:before:ring-3 focus-visible:before:ring-ring/50 disabled:cursor-not-allowed motion-reduce:before:transition-none",
  {
    variants: {
      disabled: {
        true: "opacity-50",
        false: "",
      },
      // On a narrow row the ends of the list must not overflow by the bleed.
      orientation: {
        horizontal: "@max-md/stepper-list:before:inset-x-0",
        vertical: "",
      },
    },
  }
)

type StepperTriggerProps = Omit<
  React.ComponentProps<"button">,
  "className" | "value"
> & { className?: string }

/**
 * The name of a step as a button that goes to it. The whole step, indicator
 * included, is the click target. With `linear`, steps past the furthest one
 * reached are disabled.
 */
function StepperTrigger({
  className,
  children,
  disabled: disabledProp,
  onClick,
  ...props
}: StepperTriggerProps) {
  const { id, reached, setValue, linear, orientation } =
    useStepper("StepperTrigger")
  const {
    step,
    status,
    disabled: itemDisabled,
  } = useStepperItem("StepperTrigger")
  const disabled = disabledProp || itemDisabled || (linear && step > reached)

  return (
    <button
      data-slot="stepper-trigger"
      type="button"
      aria-current={status === "current" ? "step" : undefined}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) setValue(step)
      }}
      {...props}
      // After the spread: the panel's `aria-labelledby` points at this id.
      id={titleId(id, step)}
      className={cn(
        stepperTitleVariants({ status, narrow: false }),
        stepperTriggerVariants({ disabled: itemDisabled, orientation }),
        className
      )}
    >
      {/* Only the words are hidden on a narrow list, so the button keeps its
          place and its ::before still covers the step as click target and
          focus ring. */}
      {orientation === "horizontal" && status !== "current" ? (
        <span className="@max-md/stepper-list:sr-only">{children}</span>
      ) : (
        children
      )}
      <StatusText />
    </button>
  )
}

const stepperDescriptionVariants = cva(
  "cn-stepper-description col-start-2 min-w-0 break-words",
  {
    variants: {
      orientation: {
        horizontal: "@max-md/stepper-list:sr-only",
        vertical: "",
      },
    },
  }
)

/** More about the step, under its title. */
function StepperDescription({
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "className"> & { className?: string }) {
  const { orientation } = useStepper("StepperDescription")

  return (
    <span
      data-slot="stepper-description"
      {...props}
      className={cn(stepperDescriptionVariants({ orientation }), className)}
    />
  )
}

const stepperSeparatorVariants = cva(
  "rounded-full transition-colors motion-reduce:transition-none",
  {
    variants: {
      complete: {
        true: "bg-primary",
        false: "bg-border",
      },
      orientation: {
        horizontal:
          "col-start-3 row-start-1 mt-[calc(var(--stepper-indicator-size)/2_-_0.5px)] h-px min-w-4",
        vertical:
          "absolute start-[calc(var(--stepper-indicator-size)/2_-_0.5px)] top-[calc(var(--stepper-indicator-size)_+_0.25rem)] bottom-1 w-px",
      },
      many: {
        true: "@max-md/stepper-list:hidden",
        false: "",
      },
    },
  }
)

/** The line to the next step. Leave it off the last step. */
function StepperSeparator({
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "className"> & { className?: string }) {
  const { orientation, many } = useStepper("StepperSeparator")
  const { status } = useStepperItem("StepperSeparator")

  return (
    <span
      data-slot="stepper-separator"
      aria-hidden
      {...props}
      className={cn(
        stepperSeparatorVariants({
          complete: status === "complete",
          orientation,
          many,
        }),
        className
      )}
    />
  )
}

type StepperContentProps = RenderProps<"div"> & {
  /** Index of the step this panel belongs to. */
  step: number
  /**
   * Keep the panel in the page while hidden, so form fields keep their values
   * and still submit with the form.
   */
  keepMounted?: boolean
}

/**
 * The panel for one step, shown while it is the current step. When the step
 * changes from inside the stepper, focus moves to the new panel so keyboard
 * and screen-reader users land at its start.
 */
function StepperContent({
  step,
  keepMounted = true,
  className,
  render,
  ...props
}: StepperContentProps) {
  const { id, value, rootRef } = useStepper("StepperContent")
  const active = step === value
  const ref = useRef<HTMLElement>(null)
  const wasActive = useRef(active)

  useLayoutEffect(() => {
    if (active && !wasActive.current) {
      const focused = document.activeElement
      // The Next button that changed the step is usually in the panel that
      // just hid: it is still the active element now, inside the stepper, and
      // the browser would drop focus to <body> once it is hidden.
      if (
        focused === document.body ||
        (focused && rootRef.current?.contains(focused))
      ) {
        ref.current?.focus({ preventScroll: true })
      }
    }
    wasActive.current = active
  }, [active, rootRef])

  const element = useRender({
    defaultTagName: "div",
    render,
    ref,
    state: { slot: "stepper-content" },
    props: mergeProps<"div">(
      {
        // A number is not a state, so it is not left to `state`.
        "data-step": step,
        role: "group",
        "aria-labelledby": titleId(id, step),
        tabIndex: -1,
        hidden: !active,
        className: cn("min-w-0 outline-none", className),
      } as React.ComponentProps<"div">,
      props
    ),
  })

  return active || keepMounted ? element : null
}

type StepperButtonProps = React.ComponentProps<typeof Button>

/**
 * Goes to the next step. Call `event.preventDefault()` in `onClick` to stay,
 * such as when the step's fields are invalid. Disabled on the last step, so
 * put the form's submit button there instead.
 */
function StepperNext({
  children,
  nextLabel = "Next",
  disabled,
  onClick,
  ...props
}: StepperButtonProps & { nextLabel?: string }) {
  const { value, total, setValue } = useStepper("StepperNext")
  return (
    <Button
      data-slot="stepper-next"
      disabled={disabled || total === 0 || value >= total - 1}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) setValue(value + 1)
      }}
      {...props}
    >
      {children ?? nextLabel}
    </Button>
  )
}

/** Goes back one step. Disabled on the first step. */
function StepperPrevious({
  children,
  previousLabel = "Back",
  variant = "outline",
  disabled,
  onClick,
  ...props
}: StepperButtonProps & { previousLabel?: string }) {
  const { value, setValue } = useStepper("StepperPrevious")
  return (
    <Button
      data-slot="stepper-previous"
      variant={variant}
      disabled={disabled || value <= 0}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) setValue(value - 1)
      }}
      {...props}
    >
      {children ?? previousLabel}
    </Button>
  )
}

export {
  Stepper,
  StepperContent,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPrevious,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
}
