"use client"

import { IconCalendar, IconChevronDown, IconX } from "@tabler/icons-react"
import { useEffect, useId, useRef, useState } from "react"
import type * as React from "react"
import type { DateRange } from "react-day-picker"

import { Button } from "@athene-x/ui/components/button"
import { Calendar } from "@athene-x/ui/components/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@athene-x/ui/components/popover"
import { TimePicker } from "@athene-x/ui/components/time-picker"
import { cn } from "@athene-x/ui/lib/utils"
import { warnOnce } from "@athene-x/ui/lib/warn"

const sizes = {
  sm: "h-8 px-2.5",
  default: "h-9 px-3",
  lg: "h-10 px-3.5",
}

type CalendarProps = React.ComponentProps<typeof Calendar>

type CalendarPassthrough<Mode extends "single" | "range"> = Omit<
  Extract<CalendarProps, { mode: Mode }>,
  "mode" | "selected" | "onSelect" | "required" | "autoFocus" | "size"
>

type CommonProps = {
  className?: string
  /** Height of the trigger, matching Input and Select. */
  size?: keyof typeof sizes
  /** Shown in the trigger while nothing is selected. */
  placeholder?: string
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
  /** Marks the trigger invalid. Inside a Field it follows the Field unless set. */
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
  /** Adds time fields under the calendar. The value then carries the time, and the popup closes with the done button. */
  withTime?: boolean
  /** Time given to a newly picked day, as `HH:mm`. */
  defaultTime?: string
  timeLabel?: string
  startTimeLabel?: string
  endTimeLabel?: string
  doneLabel?: string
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

type FieldWiring = {
  labelId?: string
  describedBy?: string
  invalid: boolean
}

const noFieldWiring: FieldWiring = { invalid: false }

// The trigger is not a Base UI form control, so Field cannot label it; read the
// enclosing Field's parts from the DOM instead and follow them as they change.
function useFieldWiring(trigger: React.RefObject<HTMLElement | null>) {
  const [wiring, setWiring] = useState(noFieldWiring)

  useEffect(() => {
    const field = trigger.current?.closest('[data-slot="field"]')
    if (!field) return
    const ownPart = (element: Element) =>
      element.closest('[data-slot="field"]') === field
    const read = () => {
      const label = Array.from(
        field.querySelectorAll('[data-slot="field-label"]')
      ).find(ownPart)
      const describedBy = Array.from(
        field.querySelectorAll(
          '[data-slot="field-description"], [data-slot="field-error"]'
        )
      )
        .filter(ownPart)
        .map((element) => element.id)
        .filter(Boolean)
        .join(" ")
      const next: FieldWiring = {
        labelId: label?.id || undefined,
        describedBy: describedBy || undefined,
        invalid: field.hasAttribute("data-invalid"),
      }
      setWiring((current) =>
        current.labelId === next.labelId &&
        current.describedBy === next.describedBy &&
        current.invalid === next.invalid
          ? current
          : next
      )
    }
    read()
    const observer = new MutationObserver(read)
    observer.observe(field, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-invalid", "id"],
    })
    return () => observer.disconnect()
  }, [trigger])

  return wiring
}

function isValidDate(date: Date | undefined | null): date is Date {
  return date instanceof Date && !Number.isNaN(date.getTime())
}

const pad = (n: number) => String(n).padStart(2, "0")

// Local calendar date, so a form never submits the previous day in UTC.
function toInputValue(date: Date, withTime: boolean) {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return withTime ? `${day}T${toTimeValue(date)}` : day
}

function toTimeValue(date: Date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function withTimeOf(date: Date, time: Date | string | undefined) {
  const next = new Date(date)
  if (time instanceof Date && isValidDate(time)) {
    next.setHours(time.getHours(), time.getMinutes(), 0, 0)
  } else if (typeof time === "string" && /^\d{2}:\d{2}$/.test(time)) {
    const [hours, minutes] = time.split(":").map(Number) as [number, number]
    next.setHours(hours, minutes, 0, 0)
  }
  return next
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
    placeholder = props.mode === "range" ? "Pick a date range" : "Pick a date",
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
    withTime = false,
    defaultTime = "09:00",
    timeLabel = "Time",
    startTimeLabel = "Start time",
    endTimeLabel = "End time",
    doneLabel = "Done",
  } = props

  const generatedId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const field = useFieldWiring(triggerRef)
  const id = idProp ?? generatedId
  const labelId = `${generatedId}label`
  const valueId = `${generatedId}value`
  // The visible value is part of the name, so assistive tech reads the label
  // and the chosen date together and the name always matches the text shown.
  const labelledBy = [
    ariaLabelledBy ?? (ariaLabel ? labelId : field.labelId),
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
      warnOnce(
        "DatePicker: the value contains an invalid Date, so the placeholder is shown instead. Check how the date is parsed."
      )
    }
  }

  const formatter = new Intl.DateTimeFormat(
    locale,
    formatOptions ??
      (withTime
        ? { dateStyle: "medium", timeStyle: "short" }
        : { dateStyle: "medium" })
  )
  const text = formatValue(formatter, value)
  const hasValue = text !== undefined

  // With time fields, picking a day must not close the popup.
  const autoClose = closeOnSelect && !withTime
  const commit = (next: Date | DateRange | undefined) => {
    if (props.value === undefined) setUncontrolledValue(next)
    if (props.mode === "range") {
      props.onValueChange?.(next as DateRange | undefined)
      if (autoClose && next && !(next instanceof Date) && next.to) {
        setOpen(false)
      }
    } else {
      props.onValueChange?.(next as Date | undefined)
      if (autoClose && next) setOpen(false)
    }
  }

  const range = value instanceof Date ? undefined : value
  const single = value instanceof Date ? value : undefined
  // A picked day keeps the time already chosen, so changing the date never resets the time.
  const pickSingle = (next: Date | undefined) =>
    commit(next && withTime ? withTimeOf(next, single ?? defaultTime) : next)
  const pickRange = (next: DateRange | undefined) =>
    commit(
      next && withTime
        ? {
            from:
              next.from && withTimeOf(next.from, range?.from ?? defaultTime),
            to: next.to && withTimeOf(next.to, range?.to ?? defaultTime),
          }
        : next
    )
  const setSingleTime = (time: string) => {
    if (single && time) commit(withTimeOf(single, time))
  }
  const setRangeTime = (edge: "from" | "to", time: string) => {
    const date = range?.[edge]
    if (range && date && time) {
      commit({ ...range, [edge]: withTimeOf(date, time) })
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
          ref={triggerRef}
          id={id}
          disabled={disabled}
          aria-labelledby={labelledBy}
          aria-describedby={ariaDescribedBy ?? field.describedBy}
          aria-invalid={(invalid ?? field.invalid) || undefined}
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
            {text ?? placeholder}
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
              min={withTime ? 0 : 1}
              {...props.calendar}
              mode="range"
              // oxlint-disable-next-line jsx-a11y/no-autofocus -- moves focus into the popup's calendar, where keyboard users expect it
              autoFocus
              size={size === "lg" ? "default" : size}
              numberOfMonths={props.numberOfMonths ?? 2}
              selected={range}
              onSelect={pickRange}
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
              selected={single}
              onSelect={pickSingle}
              defaultMonth={defaultMonth ?? props.calendar?.defaultMonth}
              className="border-0 bg-transparent shadow-none"
            />
          )}
          {withTime && (
            <div
              data-slot="date-picker-time"
              className="flex flex-wrap items-end gap-3 border-t border-border p-4"
            >
              {props.mode === "range" ? (
                <>
                  <label className="grid gap-1 text-xs text-muted-foreground">
                    {startTimeLabel}
                    <TimePicker
                      size="sm"
                      className="w-32"
                      disabled={!range?.from}
                      value={range?.from ? toTimeValue(range.from) : ""}
                      onValueChange={(time) => setRangeTime("from", time)}
                    />
                  </label>
                  <label className="grid gap-1 text-xs text-muted-foreground">
                    {endTimeLabel}
                    <TimePicker
                      size="sm"
                      className="w-32"
                      disabled={!range?.to}
                      value={range?.to ? toTimeValue(range.to) : ""}
                      onValueChange={(time) => setRangeTime("to", time)}
                    />
                  </label>
                </>
              ) : (
                <label className="grid gap-1 text-xs text-muted-foreground">
                  {timeLabel}
                  <TimePicker
                    size="sm"
                    className="w-32"
                    disabled={!single}
                    value={single ? toTimeValue(single) : ""}
                    onValueChange={setSingleTime}
                  />
                </label>
              )}
              <Button
                type="button"
                size="sm"
                className="ms-auto"
                onClick={() => setOpen(false)}
              >
                {doneLabel}
              </Button>
            </div>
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
          onClick={() => {
            commit(undefined)
            // This button unmounts with the value, which would drop focus to the page.
            triggerRef.current?.focus()
          }}
        >
          <IconX aria-hidden="true" />
        </Button>
      )}
      {name && value instanceof Date && isValidDate(value) && (
        <input
          type="hidden"
          name={name}
          value={toInputValue(value, withTime)}
          disabled={disabled}
        />
      )}
      {name && value && !(value instanceof Date) && (
        <>
          {isValidDate(value.from) && (
            <input
              type="hidden"
              name={`${name}[from]`}
              value={toInputValue(value.from, withTime)}
              disabled={disabled}
            />
          )}
          {isValidDate(value.to) && (
            <input
              type="hidden"
              name={`${name}[to]`}
              value={toInputValue(value.to, withTime)}
              disabled={disabled}
            />
          )}
        </>
      )}
    </div>
  )
}

export { DatePicker }
export type { DatePickerProps, DateRange }
