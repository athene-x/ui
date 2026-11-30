"use client"

import { useRender } from "@base-ui/react/use-render"
import { IconCheck, IconExclamationMark } from "@tabler/icons-react"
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
import { cn } from "@athene-x/ui/lib/utils"

type StepStatus = "complete" | "current" | "upcoming"

type StepperContextValue = {
  id: string
  value: number
  setValue: (value: number) => void
  reached: number
  total: number
  setTotal: (total: number) => void
  stepLabel: (current: number, total: number) => string
  linear: boolean
  orientation: "horizontal" | "vertical"
  completedLabel: string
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

type RenderProps<E extends keyof React.JSX.IntrinsicElements> = Omit<
  React.ComponentProps<E>,
  "className"
> & {
  className?: string
  /** Element to render instead of the default one. */
  render?: React.ReactElement
}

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
  orientation?: "horizontal" | "vertical"
  /** Size of the step indicators and text. */
  size?: "sm" | "default"
  /** Read by screen readers after the title of a finished step. */
  completedLabel?: string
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
 * zero-based index) and shares it with `StepperList` and `StepperContent`.
 */
function Stepper({
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  linear = true,
  orientation = "horizontal",
  size = "default",
  completedLabel = "Completed",
  errorLabel = "Needs attention",
  optionalLabel = "Optional",
  stepLabel = (current, total) => `Step ${current} of ${total}`,
  className,
  render,
  ...props
}: StepperProps) {
  const id = useId()
  const rootRef = useRef<HTMLElement>(null)
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const value = valueProp ?? uncontrolled
  const [reached, setReached] = useState(value)
  if (value > reached) setReached(value)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" &&
      !(Number.isInteger(value) && value >= 0)
    ) {
      console.warn(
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
    render,
    ref: rootRef,
    props: {
      "data-slot": "stepper",
      "data-orientation": orientation,
      "data-size": size,
      ...props,
      className: cn(
        "group/stepper flex min-w-0 flex-col gap-6 text-sm",
        size === "sm"
          ? "[--stepper-indicator-size:1.5rem]"
          : "[--stepper-indicator-size:2rem]",
        className
      ),
    },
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
        completedLabel,
        errorLabel,
        optionalLabel,
        rootRef,
      }}
    >
      {element}
    </StepperContext.Provider>
  )
}

/**
 * The ordered list of steps. Give it an `aria-label` that names the flow,
 * such as "Add customer".
 */
// From this many steps, a narrow list shows only the current one and a step
// count, since a row of indicators no longer fits on a phone.
const COMPACT_FROM = 5

function StepperList({ className, render, ...props }: RenderProps<"ol">) {
  const { orientation, total, setTotal } = useStepper("StepperList")
  const ref = useRef<HTMLOListElement>(null)

  useLayoutEffect(() => {
    setTotal(
      ref.current?.querySelectorAll(":scope > [data-slot=stepper-item]")
        .length ?? 0
    )
  })
  const labelled = Boolean(props["aria-label"] || props["aria-labelledby"])

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && !labelled) {
      console.warn(
        'StepperList: add an `aria-label` that names the flow (such as "Add customer"), so screen readers can tell what the steps are for.'
      )
    }
  }, [labelled])

  return useRender({
    render,
    defaultTagName: "ol",
    ref,
    props: {
      "data-slot": "stepper-list",
      "data-many":
        (orientation === "horizontal" && total >= COMPACT_FROM) || undefined,
      ...props,
      className: cn(
        "group/stepper-list @container/stepper-list flex min-w-0",
        orientation === "horizontal" ? "items-start gap-2" : "flex-col",
        className
      ),
    },
  })
}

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

  return (
    <StepperItemContext.Provider
      value={{ step, status, error, disabled, optional }}
    >
      <li
        data-slot="stepper-item"
        data-status={status}
        data-error={error || undefined}
        data-disabled={disabled || undefined}
        data-optional={optional || undefined}
        {...props}
        className={cn(
          "group/stepper-item relative isolate grid min-w-0 gap-x-2",
          orientation === "horizontal"
            ? cn(
                "flex-auto grid-cols-[auto_minmax(0,auto)_minmax(1rem,1fr)] items-start last:flex-none last:grid-cols-[auto_minmax(0,auto)] @max-md/stepper-list:not-data-[status=current]:flex-none",
                "@max-md/stepper-list:group-data-many/stepper-list:flex-auto @max-md/stepper-list:group-data-many/stepper-list:not-data-[status=current]:sr-only"
              )
            : "grid-cols-[auto_minmax(0,1fr)] gap-x-3 pb-6 last:pb-0",
          // Lets clicks on the indicator and description reach the
          // trigger's stretched click target underneath them.
          "[&:has(>[data-slot=stepper-trigger])>:is([data-slot=stepper-indicator],[data-slot=stepper-description],[data-slot=stepper-optional])]:pointer-events-none",
          className
        )}
      >
        {children}
        {optional && (
          // Hidden from screen readers, which hear it with the title instead.
          <span
            data-slot="stepper-optional"
            aria-hidden
            className={cn(
              "col-start-2 min-w-0 text-xs/snug text-muted-foreground",
              orientation === "horizontal" && "@max-md/stepper-list:hidden"
            )}
          >
            {optionalLabel}
          </span>
        )}
        {status === "current" && total >= COMPACT_FROM && (
          <span
            data-slot="stepper-count"
            aria-hidden
            className="col-start-3 row-start-1 hidden min-h-(--stepper-indicator-size) items-center justify-self-end text-xs whitespace-nowrap text-muted-foreground @max-md/stepper-list:group-data-many/stepper-list:flex"
          >
            {stepLabel(step + 1, total)}
          </span>
        )}
      </li>
    </StepperItemContext.Provider>
  )
}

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
  const { step, status, error } = useStepperItem("StepperIndicator")

  return (
    <span
      data-slot="stepper-indicator"
      aria-hidden
      {...props}
      className={cn(
        "col-start-1 row-start-1 inline-flex size-(--stepper-indicator-size) shrink-0 items-center justify-center rounded-full border-(length:--control-border-width) text-sm font-(weight:--control-font-weight) tabular-nums transition-colors group-data-[size=sm]/stepper:text-xs motion-reduce:transition-none",
        "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 group-data-[size=sm]/stepper:[&_svg]:size-3.5",
        status === "complete" &&
          "border-primary bg-primary text-primary-foreground",
        status === "current" &&
          "border-primary bg-background text-foreground ring-3 ring-primary/15",
        status === "upcoming" &&
          "border-border bg-background text-muted-foreground",
        error &&
          "border-destructive bg-destructive text-white ring-destructive/20",
        className
      )}
    >
      {error ? (
        <IconExclamationMark />
      ) : status === "complete" ? (
        <IconCheck />
      ) : (
        (children ?? step + 1)
      )}
    </span>
  )
}

function titleClassName(orientation: "horizontal" | "vertical") {
  return cn(
    "col-start-2 row-start-1 min-w-0 text-start leading-snug font-(weight:--control-font-weight) break-words text-foreground group-data-[status=upcoming]/stepper-item:text-muted-foreground",
    "flex min-h-(--stepper-indicator-size) items-center",
    // On a narrow list only the current step keeps its words, so the row of
    // indicators still fits.
    orientation === "horizontal" &&
      "@max-md/stepper-list:group-data-[status=complete]/stepper-item:sr-only @max-md/stepper-list:group-data-[status=upcoming]/stepper-item:sr-only"
  )
}

function StatusText() {
  const { completedLabel, errorLabel, optionalLabel } =
    useStepper("StepperTitle")
  const { status, error, optional } = useStepperItem("StepperTitle")
  const labels = [
    optional && optionalLabel,
    error ? errorLabel : status === "complete" && completedLabel,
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
    render,
    defaultTagName: "span",
    props: {
      "data-slot": "stepper-title",
      id: titleId(id, step),
      "aria-current": status === "current" ? "step" : undefined,
      ...props,
      className: cn(titleClassName(orientation), className),
      children: (
        <>
          {children}
          <StatusText />
        </>
      ),
    },
  })
}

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
      id={titleId(id, step)}
      aria-current={status === "current" ? "step" : undefined}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) setValue(step)
      }}
      {...props}
      className={cn(
        titleClassName(orientation),
        "cursor-pointer outline-none disabled:cursor-not-allowed",
        // Stretches the click target over the whole step; the ring sits on
        // it too so focus shows around the indicator as well.
        "before:absolute before:-inset-1 before:-z-1 before:rounded-md before:transition-colors focus-visible:before:ring-2 focus-visible:before:ring-ring/50 motion-reduce:before:transition-none",
        "hover:not-disabled:before:bg-muted/60",
        "group-data-[disabled]/stepper-item:opacity-50",
        className
      )}
    >
      {children}
      <StatusText />
    </button>
  )
}

function StepperDescription({
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "className"> & { className?: string }) {
  const { orientation } = useStepper("StepperDescription")

  return (
    <span
      data-slot="stepper-description"
      {...props}
      className={cn(
        "col-start-2 min-w-0 text-xs/snug break-words text-muted-foreground",
        orientation === "horizontal" && "@max-md/stepper-list:sr-only",
        className
      )}
    />
  )
}

/** The line to the next step. Leave it off the last step. */
function StepperSeparator({
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "className"> & { className?: string }) {
  const { orientation } = useStepper("StepperSeparator")
  const { status } = useStepperItem("StepperSeparator")

  return (
    <span
      data-slot="stepper-separator"
      aria-hidden
      {...props}
      className={cn(
        "rounded-full transition-colors motion-reduce:transition-none",
        status === "complete" ? "bg-primary" : "bg-border",
        orientation === "horizontal"
          ? "col-start-3 row-start-1 mt-[calc(var(--stepper-indicator-size)/2_-_var(--control-border-width)/2)] h-(--control-border-width) min-w-4 @max-md/stepper-list:group-data-many/stepper-list:hidden"
          : "absolute start-[calc(var(--stepper-indicator-size)/2_-_var(--control-border-width)/2)] top-[calc(var(--stepper-indicator-size)_+_0.25rem)] bottom-1 w-(--control-border-width)",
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
 * The panel for one step, shown while it's the current step. When the step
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
      // just hid, which drops focus to <body>.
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
    render,
    ref,
    props: {
      "data-slot": "stepper-content",
      "data-step": step,
      role: "group",
      "aria-labelledby": titleId(id, step),
      tabIndex: -1,
      hidden: !active,
      ...props,
      className: cn("min-w-0 outline-none", className),
    },
  })

  return active || keepMounted ? element : null
}

type StepperButtonProps = React.ComponentProps<typeof Button>

/**
 * Goes to the next step. Call `event.preventDefault()` in `onClick` to stay,
 * such as when the step's fields are invalid. Leave it off the last step.
 */
function StepperNext({
  children,
  nextLabel = "Next",
  onClick,
  ...props
}: StepperButtonProps & { nextLabel?: string }) {
  const { value, setValue } = useStepper("StepperNext")
  return (
    <Button
      data-slot="stepper-next"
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
      disabled={disabled || value === 0}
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
