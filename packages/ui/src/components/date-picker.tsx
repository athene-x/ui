"use client"

import { cva } from "class-variance-authority"
import { cn } from "cn"
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react"
import type * as React from "react"
import type { DateRange } from "react-day-picker"

import { Button } from "@athene-x/ui/components/button"
import { Calendar } from "@athene-x/ui/components/calendar"
import { Field, FieldLabel } from "@athene-x/ui/components/field"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@athene-x/ui/components/popover"
import { TimePicker } from "@athene-x/ui/components/time-picker"
import {
  labelWithoutId,
  useEnclosingField,
} from "@athene-x/ui/hooks/use-enclosing-field"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { warnOnce } from "@athene-x/ui/lib/warn"

type CalendarProps = React.ComponentProps<typeof Calendar>

type CalendarPassthrough<Mode extends "single" | "range"> = Omit<
  Extract<CalendarProps, { mode: Mode }>,
  "mode" | "selected" | "onSelect" | "required" | "autoFocus" | "size"
>

type CommonProps = {
  className?: string
  /** Height of the trigger, as a `Button` of the same size. The calendar in the popup takes it too. */
  size?: "default" | "lg"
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
  /** Submits the value as hidden inputs, as local dates (`YYYY-MM-DD`, or `YYYY-MM-DDTHH:mm` with `withTime`): `name` for a date, `name[from]` and `name[to]` for a range. */
  name?: string
  /** Inside a Field it follows the Field unless set. */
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

// The clear button sits over the trigger's end, so the trigger leaves room
// for it: the widest the button and its inset are in any style at each size
// (sera's icon-sm is size-9, so lg needs pe-10). Button's icon
// padding (has-data-[icon=inline-start]:pl-2) is physical until the CLI's rtl
// transform makes it ps-2, and under rtl that left side is the end, so the
// rtl: twin keeps the room where that rule is still physical.
const datePickerTriggerVariants = cva(
  "w-full min-w-0 justify-start font-normal data-placeholder:text-muted-foreground",
  {
    variants: {
      clearRoom: {
        none: "",
        default: "pe-8 rtl:has-data-[icon=inline-start]:pl-8",
        lg: "pe-10 rtl:has-data-[icon=inline-start]:pl-10",
      },
    },
  }
)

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

/**
 * A TimePicker for a time the value always has. While a part of the time is
 * cleared to be typed again, the browser reports "", which can't be set on
 * a date. Holding that "" here, instead of the date's time, keeps the
 * browser from snapping the old time back mid-edit; leaving the field with
 * the time still unfinished shows the date's time again.
 */
function DraftTimePicker({
  value,
  onCommit,
  onBlur,
  ...props
}: Omit<React.ComponentProps<typeof TimePicker>, "onValueChange"> & {
  value: string
  onCommit: (time: string) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <TimePicker
      {...props}
      value={draft ?? value}
      onValueChange={(time) => {
        if (time) {
          setDraft(null)
          onCommit(time)
        } else {
          setDraft("")
        }
      }}
      onBlur={(event) => {
        setDraft(null)
        onBlur?.(event)
      }}
    />
  )
}

function sameDay(a: Date, b: Date) {
  return toInputValue(a, false) === toInputValue(b, false)
}

// On a single day the end is never before the start: the edge that was not
// just edited gives way, so the range is not inverted.
function keepOrder(range: DateRange, edited: "from" | "to"): DateRange {
  const { from, to } = range
  if (!from || !to || !sameDay(from, to) || from <= to) return range
  return edited === "from"
    ? { from, to: new Date(from) }
    : { from: new Date(to), to }
}

// ICU puts thin and narrow no-break spaces around a range's dash and before
// a time's day period, and the server's ICU and the browser's do not always
// agree on them: plain spaces read the same and hydrate without a mismatch.
// lib/gantt.ts has the same function: importing it would install the
// gantt-dates item and date-fns with this one.
function plainSpaces(text: string): string {
  return text.replace(/[\u2009\u202f]/g, " ")
}

function formatValue(
  formatter: Intl.DateTimeFormat,
  value: Date | DateRange | undefined
) {
  if (!value) return undefined
  if (value instanceof Date) {
    return isValidDate(value) ? plainSpaces(formatter.format(value)) : undefined
  }
  if (!isValidDate(value.from)) return undefined
  if (!isValidDate(value.to)) {
    return `${plainSpaces(formatter.format(value.from))} –`
  }
  return plainSpaces(formatter.formatRange(value.from, value.to))
}

function subscribeNothing() {
  return () => {}
}

/**
 * False on the server and while the page hydrates, true from then on. A
 * value formatted in the server's time zone and locale would not match the
 * browser's, so what depends on them waits for this.
 */
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  )
}

/**
 * A button that shows a date or a range and opens a calendar to pick it. The trigger is
 * upstream's outline `Button`, so it looks like one in every style.
 */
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
    disabled: disabledProp,
    invalid: invalidProp,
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
  // The trigger is not a Base UI field control, so the Field around it is
  // read from the DOM. The caller's own props come first.
  const field = useEnclosingField(triggerRef)
  const disabled = disabledProp ?? field.disabled
  const invalid = invalidProp ?? field.invalid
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
  useEffect(() => {
    if (
      labelWithoutId(triggerRef.current, {
        ariaLabel,
        ariaLabelledby: ariaLabelledBy,
      })
    ) {
      warnOnce(
        "DatePicker: its label has no `id`, so the label is not part of the trigger's name. Give `FieldLabel` an `id`."
      )
    }
  })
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
  const hydrated = useHydrated()
  // With both a locale and a time zone the text is the same everywhere, so
  // the server writes it; without them it waits for the browser's.
  const textReady =
    hydrated || (locale !== undefined && formatOptions?.timeZone !== undefined)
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
  const single = value instanceof Date && isValidDate(value) ? value : undefined
  // A picked day keeps the time already chosen, so changing the date never resets the time.
  const pickSingle = (next: Date | undefined) =>
    commit(next && withTime ? withTimeOf(next, single ?? defaultTime) : next)
  const pickRange = (next: DateRange | undefined) =>
    commit(
      next && withTime
        ? keepOrder(
            {
              from:
                next.from && withTimeOf(next.from, range?.from ?? defaultTime),
              to: next.to && withTimeOf(next.to, range?.to ?? defaultTime),
            },
            "from"
          )
        : next
    )
  const setSingleTime = (time: string) => {
    if (single && time) commit(withTimeOf(single, time))
  }
  const setRangeTime = (edge: "from" | "to", time: string) => {
    const date = range?.[edge]
    if (range && date && time) {
      commit(keepOrder({ ...range, [edge]: withTimeOf(date, time) }, edge))
    }
  }

  // Only a valid Date can open the calendar on its month.
  const defaultMonth =
    single ?? (isValidDate(range?.from) ? range.from : undefined)

  const showClear = clearable && hasValue && !disabled

  return (
    <div
      data-slot="date-picker"
      className={cn("relative inline-flex w-full min-w-0", className)}
    >
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          ref={triggerRef}
          id={id}
          disabled={disabled}
          aria-labelledby={labelledBy}
          aria-describedby={ariaDescribedBy ?? field.describedBy}
          aria-invalid={invalid || undefined}
          data-slot="date-picker-trigger"
          data-placeholder={hasValue ? undefined : ""}
          data-empty={hasValue ? undefined : ""}
          render={<Button variant="outline" size={size} />}
          className={datePickerTriggerVariants({
            clearRoom: showClear ? size : "none",
          })}
        >
          {ariaLabel && !ariaLabelledBy && (
            <span id={labelId} className="sr-only">
              {ariaLabel}
            </span>
          )}
          <IconPlaceholder
            lucide="CalendarIcon"
            tabler="IconCalendar"
            hugeicons="CalendarIcon"
            phosphor="CalendarBlankIcon"
            remixicon="RiCalendarLine"
            data-icon="inline-start"
            aria-hidden="true"
          />
          <span
            id={valueId}
            data-slot="date-picker-value"
            className="min-w-0 flex-1 truncate text-start"
          >
            {hasValue ? textReady && text : placeholder}
          </span>
          {!showClear && (
            <IconPlaceholder
              lucide="ChevronDownIcon"
              tabler="IconChevronDown"
              hugeicons="ArrowDown01Icon"
              phosphor="CaretDownIcon"
              remixicon="RiArrowDownSLine"
              data-icon="inline-end"
              aria-hidden="true"
            />
          )}
        </PopoverTrigger>
        <PopoverContent
          aria-label={popupLabel}
          align="start"
          className="w-auto p-0"
        >
          {props.mode === "range" ? (
            <Calendar
              min={withTime ? 0 : 1}
              {...props.calendar}
              mode="range"
              // oxlint-disable-next-line jsx-a11y/no-autofocus -- moves focus into the popup's calendar, where keyboard users expect it
              autoFocus
              size={size}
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
              size={size}
              selected={single}
              onSelect={pickSingle}
              defaultMonth={defaultMonth ?? props.calendar?.defaultMonth}
              className="border-0 bg-transparent shadow-none"
            />
          )}
          {withTime && (
            <div
              data-slot="date-picker-time"
              className="flex flex-wrap items-end gap-3 border-t p-3"
            >
              {props.mode === "range" ? (
                <>
                  <Field className="w-auto" invalid={false}>
                    <FieldLabel>{startTimeLabel}</FieldLabel>
                    <DraftTimePicker
                      controlSize={size}
                      className="w-32"
                      disabled={!range?.from}
                      max={
                        range?.from && range.to && sameDay(range.from, range.to)
                          ? toTimeValue(range.to)
                          : undefined
                      }
                      value={range?.from ? toTimeValue(range.from) : ""}
                      onCommit={(time) => setRangeTime("from", time)}
                    />
                  </Field>
                  <Field className="w-auto" invalid={false}>
                    <FieldLabel>{endTimeLabel}</FieldLabel>
                    <DraftTimePicker
                      controlSize={size}
                      className="w-32"
                      disabled={!range?.to}
                      min={
                        range?.from && range.to && sameDay(range.from, range.to)
                          ? toTimeValue(range.from)
                          : undefined
                      }
                      value={range?.to ? toTimeValue(range.to) : ""}
                      onCommit={(time) => setRangeTime("to", time)}
                    />
                  </Field>
                </>
              ) : (
                <Field className="w-auto" invalid={false}>
                  <FieldLabel>{timeLabel}</FieldLabel>
                  <DraftTimePicker
                    controlSize={size}
                    className="w-32"
                    disabled={!single}
                    value={single ? toTimeValue(single) : ""}
                    onCommit={setSingleTime}
                  />
                </Field>
              )}
              <Button
                type="button"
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
          size={size === "lg" ? "icon-sm" : "icon-xs"}
          aria-label={clearLabel}
          aria-controls={id}
          data-slot="date-picker-clear"
          className="absolute end-1 top-1/2 -translate-y-1/2"
          onClick={() => {
            commit(undefined)
            // This button unmounts with the value, which would drop focus to the page.
            triggerRef.current?.focus()
          }}
        >
          <IconPlaceholder
            lucide="XIcon"
            tabler="IconX"
            hugeicons="Cancel01Icon"
            phosphor="XIcon"
            remixicon="RiCloseLine"
            aria-hidden="true"
          />
        </Button>
      )}
      {/* On the server a local date is the server's zone's. The inputs wait
          for the browser, so a form sent before hydration (or without
          JavaScript) submits no date rather than the server's. */}
      {name && hydrated && value instanceof Date && isValidDate(value) && (
        <input
          type="hidden"
          name={name}
          value={toInputValue(value, withTime)}
          disabled={disabled}
        />
      )}
      {name && hydrated && value && !(value instanceof Date) && (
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
