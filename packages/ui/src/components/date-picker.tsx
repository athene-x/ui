"use client"

import { cva } from "class-variance-authority"
import { cn } from "cn"
import { useId, useRef, useState } from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { Calendar } from "@athene-x/ui/components/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@athene-x/ui/components/popover"
import { useEnclosingField } from "@athene-x/ui/hooks/use-enclosing-field"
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
  /** Closes the popup once a value has been picked. */
  closeOnSelect?: boolean
  /** Submits the value as a hidden input, as the local date `YYYY-MM-DD`. */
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
}

type SingleProps = CommonProps & {
  mode?: "single"
  value?: Date | null
  defaultValue?: Date
  onValueChange?: (value: Date | undefined) => void
  /** Props for the calendar inside the popup, such as disabled days or month bounds. */
  calendar?: CalendarPassthrough<"single">
}

type DatePickerProps = SingleProps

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
function toInputValue(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * A button that shows a date and opens a calendar to pick one. The trigger is
 * upstream's outline `Button`, so it looks like one in every style.
 */
function DatePicker(props: DatePickerProps) {
  const {
    className,
    size = "default",
    placeholder = "Pick a date",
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
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen ?? false)
  const open = openProp ?? uncontrolledOpen
  const setOpen = (next: boolean) => {
    setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  const [uncontrolledValue, setUncontrolledValue] = useState(props.defaultValue)
  const value =
    props.value === undefined ? uncontrolledValue : (props.value ?? undefined)

  if (process.env.NODE_ENV !== "production") {
    if (value !== undefined && !isValidDate(value)) {
      warnOnce(
        "DatePicker: the value contains an invalid Date, so the placeholder is shown instead. Check how the date is parsed."
      )
    }
  }

  const formatter = new Intl.DateTimeFormat(
    locale,
    formatOptions ?? { dateStyle: "medium" }
  )
  const selected = isValidDate(value) ? value : undefined
  const text = selected ? formatter.format(selected) : undefined
  const hasValue = text !== undefined

  const commit = (next: Date | undefined) => {
    if (props.value === undefined) setUncontrolledValue(next)
    props.onValueChange?.(next)
    if (closeOnSelect && next) setOpen(false)
  }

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
            {text ?? placeholder}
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
          <Calendar
            {...props.calendar}
            mode="single"
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- moves focus into the popup's calendar, where keyboard users expect it
            autoFocus
            size={size}
            selected={selected}
            onSelect={commit}
            defaultMonth={selected ?? props.calendar?.defaultMonth}
            className="border-0 bg-transparent shadow-none"
          />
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
      {name && selected && (
        <input
          type="hidden"
          name={name}
          value={toInputValue(selected)}
          disabled={disabled}
        />
      )}
    </div>
  )
}

export { DatePicker }
export type { DatePickerProps }
