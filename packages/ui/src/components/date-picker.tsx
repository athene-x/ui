"use client"

import { IconCalendar, IconChevronDown, IconX } from "@tabler/icons-react"
import { useId, useState, type ComponentProps } from "react"
import type { DateRange } from "react-day-picker"

import { Button } from "@athene-x/ui/components/button"
import { Calendar } from "@athene-x/ui/components/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@athene-x/ui/components/popover"
import { cn } from "@athene-x/ui/lib/utils"

const sizes = {
  sm: "h-8 px-2.5",
  default: "h-9 px-3",
  lg: "h-10 px-3.5",
}

type CalendarProps = ComponentProps<typeof Calendar>

type CalendarPassthrough<Mode extends "single" | "range"> = Omit<
  Extract<CalendarProps, { mode: Mode }>,
  "mode" | "selected" | "onSelect" | "required" | "autoFocus" | "size"
>

type CommonProps = {
  className?: string
  /** Height of the trigger, matching Input and Select. */
  size?: keyof typeof sizes
  /** Shown in the trigger while nothing is selected. */
  placeholderLabel?: string
  /** Accessible name of the clear button. */
  clearLabel?: string
  /** Locale for the value shown in the trigger. Thai gets Buddhist-era years. */
  locale?: Intl.LocalesArgument
  /** Options for the value shown in the trigger. Defaults to the medium date style. */
  formatOptions?: Intl.DateTimeFormatOptions
  /** Lets the person clear the value from the trigger. */
  clearable?: boolean
  /** Closes the popup once a complete value has been picked. */
  closeOnSelect?: boolean
  /** Submits the value as hidden inputs: `name` for a date, `name[from]` and `name[to]` for a range. */
  name?: string
  disabled?: boolean
  /** Marks the trigger invalid, as a Field does for its control. */
  invalid?: boolean
  id?: string
  "aria-label"?: string
  "aria-labelledby"?: string
  "aria-describedby"?: string
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Accessible name of the popup. */
  popupLabel?: string
}

type SingleProps = CommonProps & {
  mode?: "single"
  value?: Date | null
  defaultValue?: Date
  onValueChange?: (value: Date | undefined) => void
  numberOfMonths?: never
  /** Props for the calendar inside the popup, such as disabled days or month bounds. */
  calendar?: CalendarPassthrough<"single">
}

type RangeProps = CommonProps & {
  mode: "range"
  value?: DateRange | null
  defaultValue?: DateRange
  onValueChange?: (value: DateRange | undefined) => void
  /** Months shown side by side. Two by default, so a range can span a month boundary. */
  numberOfMonths?: number
  /** Props for the calendar inside the popup. `min` defaults to 1, so the first click starts the range and the second completes it. */
  calendar?: CalendarPassthrough<"range">
}

type DatePickerProps = SingleProps | RangeProps

function isValidDate(date: Date | undefined | null): date is Date {
  return date instanceof Date && !Number.isNaN(date.getTime())
}

const pad = (n: number) => String(n).padStart(2, "0")

// Local calendar date, so a form never submits the previous day in UTC.
function toInputValue(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function formatValue(
  formatter: Intl.DateTimeFormat,
  value: Date | DateRange | undefined
) {
  if (!value) return undefined
  if (value instanceof Date) {
    return isValidDate(value) ? formatter.format(value) : undefined
  }
  if (!isValidDate(value.from)) return undefined
  if (!isValidDate(value.to)) return `${formatter.format(value.from)} –`
  return formatter.formatRange(value.from, value.to)
}

function DatePicker(props: DatePickerProps) {
  const {
    className,
    size = "default",
    placeholderLabel = props.mode === "range"
      ? "Pick a date range"
      : "Pick a date",
    clearLabel = "Clear date",
    popupLabel = "Choose a date",
    locale,
    formatOptions,
    clearable = true,
    closeOnSelect = true,
    name,
    disabled,
    invalid,
    id: idProp,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    open: openProp,
    defaultOpen,
    onOpenChange,
  } = props

  const generatedId = useId()
  const id = idProp ?? generatedId
  const labelId = `${generatedId}label`
  const valueId = `${generatedId}value`
  // The visible value is part of the name, so assistive tech reads the label
  // and the chosen date together and the name always matches the text shown.
  const labelledBy = [
    ariaLabelledBy ?? (ariaLabel ? labelId : undefined),
    valueId,
  ]
    .filter(Boolean)
    .join(" ")
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen ?? false)
  const open = openProp ?? uncontrolledOpen
  const setOpen = (next: boolean) => {
    setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  const [uncontrolledValue, setUncontrolledValue] = useState<
    Date | DateRange | undefined
  >(props.defaultValue)
  const value =
    props.value === undefined ? uncontrolledValue : (props.value ?? undefined)

  if (process.env.NODE_ENV !== "production") {
    const dates =
      value instanceof Date ? [value] : value ? [value.from, value.to] : []
    if (dates.some((date) => date !== undefined && !isValidDate(date))) {
      console.warn(
        "DatePicker: the value contains an invalid Date, so the placeholder is shown instead. Check how the date is parsed."
      )
    }
  }

  const formatter = new Intl.DateTimeFormat(
    locale,
    formatOptions ?? { dateStyle: "medium" }
  )
  const text = formatValue(formatter, value)
  const hasValue = text !== undefined

  const commit = (next: Date | DateRange | undefined) => {
    if (props.value === undefined) setUncontrolledValue(next)
    if (props.mode === "range") {
      props.onValueChange?.(next as DateRange | undefined)
      if (closeOnSelect && next && !(next instanceof Date) && next.to) {
        setOpen(false)
      }
    } else {
      props.onValueChange?.(next as Date | undefined)
      if (closeOnSelect && next) setOpen(false)
    }
  }

  const defaultMonth =
    value instanceof Date
      ? value
      : isValidDate(value?.from)
        ? value.from
        : undefined

  const showClear = clearable && hasValue && !disabled

  return (
    <div
      data-slot="date-picker"
      data-size={size}
      className={cn("relative inline-flex w-full min-w-0", className)}
    >
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          disabled={disabled}
          aria-labelledby={labelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={invalid || undefined}
          data-slot="date-picker-trigger"
          data-placeholder={hasValue ? undefined : ""}
          data-empty={hasValue ? undefined : ""}
          className={cn(
            "inline-flex w-full min-w-0 items-center gap-2 rounded-md border-(length:--control-border-width) border-input bg-background text-start text-sm/relaxed font-(weight:--control-font-weight) text-foreground shadow-(--control-shadow) outline-none data-placeholder:text-muted-foreground",
            "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 data-popup-open:border-ring motion-safe:transition-colors",
            sizes[size],
            // Leave room for the clear button, which sits over the trigger's end.
            showClear && "pe-9"
          )}
        >
          {ariaLabel && !ariaLabelledBy && (
            <span id={labelId} className="sr-only">
              {ariaLabel}
            </span>
          )}
          <IconCalendar
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
          <span
            id={valueId}
            data-slot="date-picker-value"
            className="min-w-0 flex-1 truncate"
          >
            {text ?? placeholderLabel}
          </span>
          {!showClear && (
            <IconChevronDown
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
          )}
        </PopoverTrigger>
        <PopoverContent
          aria-label={popupLabel}
          align="start"
          size="sm"
          className="w-auto p-0"
        >
          {props.mode === "range" ? (
            <Calendar
              min={1}
              {...props.calendar}
              mode="range"
              // oxlint-disable-next-line jsx-a11y/no-autofocus -- moves focus into the popup's calendar, where keyboard users expect it
              autoFocus
              size={size === "lg" ? "default" : size}
              numberOfMonths={props.numberOfMonths ?? 2}
              selected={(value as DateRange | undefined) ?? undefined}
              onSelect={(next) => commit(next)}
              defaultMonth={defaultMonth ?? props.calendar?.defaultMonth}
              className="border-0 bg-transparent shadow-none"
            />
          ) : (
            <Calendar
              {...props.calendar}
              mode="single"
              // oxlint-disable-next-line jsx-a11y/no-autofocus -- moves focus into the popup's calendar, where keyboard users expect it
              autoFocus
              size={size === "lg" ? "default" : size}
              selected={(value as Date | undefined) ?? undefined}
              onSelect={(next) => commit(next)}
              defaultMonth={defaultMonth ?? props.calendar?.defaultMonth}
              className="border-0 bg-transparent shadow-none"
            />
          )}
        </PopoverContent>
      </Popover>
      {showClear && (
        <Button
          type="button"
          variant="ghost"
          size={size === "sm" ? "icon-xs" : "icon-sm"}
          aria-label={clearLabel}
          aria-controls={id}
          data-slot="date-picker-clear"
          className={cn(
            "absolute top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground",
            size === "sm" ? "end-1" : "end-0.5"
          )}
          onClick={() => commit(undefined)}
        >
          <IconX aria-hidden="true" />
        </Button>
      )}
      {name && value instanceof Date && isValidDate(value) && (
        <input type="hidden" name={name} value={toInputValue(value)} />
      )}
      {name && value && !(value instanceof Date) && (
        <>
          {isValidDate(value.from) && (
            <input
              type="hidden"
              name={`${name}[from]`}
              value={toInputValue(value.from)}
            />
          )}
          {isValidDate(value.to) && (
            <input
              type="hidden"
              name={`${name}[to]`}
              value={toInputValue(value.to)}
            />
          )}
        </>
      )}
    </div>
  )
}

export { DatePicker }
export type { DatePickerProps, DateRange }
