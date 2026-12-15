import type { Meta, StoryObj } from "@storybook/react-vite"
import { Fragment, useState, type ComponentProps } from "react"
import { labelDayButton } from "react-day-picker"
import { th } from "react-day-picker/locale"
import {
  expect,
  fireEvent,
  fn,
  screen,
  userEvent,
  waitFor,
  within,
} from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import type { Calendar } from "@athene-x/ui/components/calendar"
import { DatePicker, type DateRange } from "@athene-x/ui/components/date-picker"
import { Direction } from "@athene-x/ui/components/direction"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectClosed,
  inDark,
  referencePlay,
  silenceWarnings,
  spyOnConsole,
  wait,
} from "../internal/story"

const meta = {
  title: "Components/DatePicker",
  component: DatePicker,
} satisfies Meta<typeof DatePicker>
export default meta
type Story = StoryObj<typeof meta>

const sizes = ["default", "lg"] as const

type CalendarLabels = NonNullable<ComponentProps<typeof Calendar>["labels"]>

const november = new Date(2026, 10, 1)
const day = (number: number) => new Date(2026, 10, number)

/** A day of November 2026, as the calendar names it ("November 12th"). */
const dayName = (number: number) =>
  new RegExp(`November ${number}(st|nd|rd|th)?\\b`)

// Upstream names a day button "Thursday, November 12th, 2026", which does not
// contain the visible "12" as a word, and axe reports it
// (label-content-name-mismatch) where a calendar is left open. These labels
// put the number first, as Calendar's stories do.
const dayLabels: CalendarLabels = {
  labelDayButton: (date, modifiers, options, dateLib) =>
    `${date.getDate()}, ${labelDayButton(date, modifiers, options, dateLib)}`,
}

const box = (element: Element) => element.getBoundingClientRect()
const rootOf = (trigger: HTMLElement) =>
  trigger.closest<HTMLElement>("[data-slot=date-picker]")!
const valueOf = (trigger: HTMLElement) =>
  trigger.querySelector<HTMLElement>("[data-slot=date-picker-value]")!
const clearOf = (trigger: HTMLElement) =>
  rootOf(trigger).querySelector<HTMLElement>("[data-slot=date-picker-clear]")!

/** Waits for the transitions running on `element`, so that colours are final. */
async function settled(element: Element) {
  await Promise.all(element.getAnimations().map((motion) => motion.finished))
}

/** What a trigger shows for rest, focus and invalid: borders, ring and fill. */
function look(element: Element) {
  const style = getComputedStyle(element)
  return {
    borderTopColor: style.borderTopColor,
    borderBottomColor: style.borderBottomColor,
    boxShadow: style.boxShadow,
    backgroundColor: style.backgroundColor,
  }
}

/**
 * Waits for the popup to be shown with focus in its calendar. Until then it
 * may not take a click or Escape yet: the dialog node appears before it fades
 * in and before its dismiss listeners and focus are in place.
 */
async function shownPopup(name = "Choose a date") {
  const popup = await screen.findByRole("dialog", { name })
  await waitFor(() => expect(popup).toBeVisible())
  await waitFor(() =>
    expect(popup).toContainElement(document.activeElement as HTMLElement)
  )
  return popup
}

async function openPicker(trigger: HTMLElement, name = "Choose a date") {
  await userEvent.click(trigger)
  return shownPopup(name)
}

export const Single: Story = {
  render: () => (
    <div className="w-64">
      <DatePicker
        aria-label="Invoice date"
        defaultValue={day(5)}
        calendar={{ defaultMonth: november }}
      />
    </div>
  ),
  // Starts and ends on a value: the trigger's muted placeholder
  // (data-placeholder:text-muted-foreground) on maia's outline Button is
  // under 4.5:1, which axe would report.
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Invoice date/ })
    await expect(trigger).toHaveAttribute("data-slot", "date-picker-trigger")
    await expect(trigger).toHaveTextContent("Nov 5, 2026")
    // nova: Button size default, h-8.
    await expect(getComputedStyle(trigger).height).toBe("32px")
    await userEvent.click(canvas.getByRole("button", { name: "Clear date" }))
    await expect(trigger).toHaveTextContent("Pick a date")
    await expect(trigger).toHaveAttribute("data-placeholder")
    await expect(
      canvas.queryByRole("button", { name: "Clear date" })
    ).toBeNull()
    const popup = await openPicker(trigger)
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(12) })
    )
    await expectClosed()
    await expect(trigger).toHaveTextContent("Nov 12, 2026")
    await expect(trigger).not.toHaveAttribute("data-placeholder")
    await expect(trigger).toHaveFocus()
    await expect(
      canvas.getByRole("button", { name: "Clear date" })
    ).toBeVisible()
  }),
}

export const Keyboard: Story = {
  render: () => (
    <div className="w-64">
      <DatePicker
        aria-label="Due date"
        defaultValue={day(12)}
        calendar={{ defaultMonth: november }}
      />
    </div>
  ),
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Due date/ })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    const popup = await screen.findByRole("dialog", { name: "Choose a date" })
    const selected = within(popup).getByRole("button", {
      name: dayName(12),
    })
    await waitFor(() => expect(selected).toHaveFocus())
    await userEvent.keyboard("{ArrowRight}{Enter}")
    await expectClosed()
    await expect(trigger).toHaveTextContent("Nov 13, 2026")
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await shownPopup()
    await userEvent.keyboard("{Escape}")
    await expectClosed()
    await expect(trigger).toHaveTextContent("Nov 13, 2026")
  }),
}

// A plain Field has no ids of its own: the caller's ids are read from it, the
// label's to name the trigger and the description's and error's to describe
// it, and so is the `data-invalid` the caller sets on it. The name is the
// label followed by the value shown, so the label needs an `id`; `htmlFor`
// alone names nothing, because the trigger's `aria-labelledby` always carries
// the value. A caller's own `aria-label`, `aria-describedby` and `invalid`
// win over the Field. Starts and ends valid and filled: a value in an invalid
// Field takes upstream's destructive text, under 4.5:1 in maia.
export const InField: Story = {
  render: function Plain() {
    const [date, setDate] = useState<Date | undefined>(day(5))
    const [ownInvalid, setOwnInvalid] = useState(false)
    const invalid = date === undefined
    return (
      <div className="grid w-64 gap-6">
        <Field data-invalid={invalid ? "true" : undefined}>
          <FieldLabel id="start-date-label" htmlFor="start-date">
            Start date
          </FieldLabel>
          <DatePicker
            id="start-date"
            value={date ?? null}
            onValueChange={setDate}
            calendar={{ defaultMonth: november }}
          />
          <FieldDescription id="start-date-hint">
            The first day the plan is billed.
          </FieldDescription>
          {invalid && (
            <FieldError id="start-date-error">Choose a start date.</FieldError>
          )}
        </Field>
        <Field data-invalid={ownInvalid ? "true" : undefined}>
          <FieldLabel id="own-label" htmlFor="own-date">
            Field label
          </FieldLabel>
          <DatePicker
            id="own-date"
            aria-label="Own name"
            aria-describedby="own-hint"
            invalid={false}
            defaultValue={day(5)}
          />
          <FieldDescription id="field-hint">From the Field.</FieldDescription>
          <FieldDescription id="own-hint">From the caller.</FieldDescription>
        </Field>
        <Button
          className="self-start"
          onClick={() => setOwnInvalid((current) => !current)}
        >
          Toggle invalid
        </Button>
      </div>
    )
  },
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Start date/ })
    await waitFor(() =>
      expect(trigger).toHaveAccessibleName("Start date Nov 5, 2026")
    )
    await expect(trigger).toHaveAccessibleDescription(
      "The first day the plan is billed."
    )
    await expect(trigger).not.toHaveAttribute("aria-invalid")
    await settled(trigger)
    const resting = look(trigger)

    // Clearing makes the caller mark the Field invalid, and the trigger follows.
    await userEvent.click(clearOf(trigger))
    await waitFor(() => expect(trigger).toHaveAttribute("aria-invalid", "true"))
    await expect(trigger).toHaveAccessibleName("Start date Pick a date")
    await waitFor(() =>
      expect(trigger).toHaveAccessibleDescription(
        "The first day the plan is billed. Choose a start date."
      )
    )
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Choose a start date."
    )
    trigger.blur()
    await settled(trigger)
    // The control: the same trigger before the Field was invalid.
    await expect(look(trigger)).not.toEqual(resting)

    const popup = await openPicker(trigger)
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(2) })
    )
    await expectClosed()
    await waitFor(() => expect(trigger).not.toHaveAttribute("aria-invalid"))
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
    await expect(trigger).toHaveAccessibleDescription(
      "The first day the plan is billed."
    )
    await expect(trigger).toHaveAccessibleName("Start date Nov 2, 2026")
    trigger.blur()
    await settled(trigger)
    await expect(look(trigger)).toEqual(resting)

    // Whatever the Field says, the caller's props win. The Field has a label
    // and a description, and is made invalid, and none of it reaches the
    // trigger.
    const own = canvas.getByRole("button", { name: /^Own name/ })
    const ownField = own.closest<HTMLElement>("[data-slot=field]")!
    await expect(own).toHaveAccessibleName("Own name Nov 5, 2026")
    await expect(own).toHaveAccessibleDescription("From the caller.")
    const toggle = canvas.getByRole("button", { name: "Toggle invalid" })
    await userEvent.click(toggle)
    await expect(ownField).toHaveAttribute("data-invalid", "true")
    // The first trigger followed its Field within this time.
    await wait(100)
    await expect(own).not.toHaveAttribute("aria-invalid")
    await settled(own)
    await expect(look(own)).toEqual(resting)
    await userEvent.click(toggle)
    await expect(ownField).not.toHaveAttribute("data-invalid")
  }),
}

export const Sizes: Story = {
  render: () => (
    <div className="grid w-64 gap-3">
      <DatePicker
        aria-label="Default"
        defaultValue={day(5)}
        calendar={{ defaultMonth: november }}
      />
      <DatePicker
        size="lg"
        aria-label="Large"
        defaultValue={day(5)}
        calendar={{ defaultMonth: november }}
      />
      <span data-size="lg" className="sr-only">
        control
      </span>
    </div>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    // nova: Button h-8 and h-9.
    const heights = { Default: "32px", Large: "36px" }
    for (const [name, height] of Object.entries(heights)) {
      const trigger = canvas.getByRole("button", {
        name: new RegExp(`^${name}`),
      })
      await expect(getComputedStyle(trigger).height).toBe(height)
      await expect(getComputedStyle(trigger).fontSize).toBe("14px")
      const clear = clearOf(trigger)
      await expect(box(clear).right).toBeLessThanOrEqual(box(trigger).right)
    }
    // The size is not an attribute: the one data-size is the control's.
    await expect(canvasElement.querySelectorAll("[data-size]")).toHaveLength(1)
    await expect(canvasElement.querySelector("[data-size]")?.tagName).toBe(
      "SPAN"
    )
    // The calendar in the popup takes the picker's size.
    const cells: number[] = []
    for (const name of Object.keys(heights)) {
      const popup = await openPicker(
        canvas.getByRole("button", { name: new RegExp(`^${name}`) })
      )
      cells.push(
        box(within(popup).getByRole("button", { name: dayName(5) })).height
      )
      await userEvent.keyboard("{Escape}")
      await expectClosed()
    }
    await expect(cells[1]).toBeGreaterThan(cells[0]!)
  }),
}

export const DisabledAndUnavailableDays: Story = {
  render: () => (
    <div className="grid w-64 gap-3">
      <DatePicker aria-label="Locked" defaultValue={day(5)} disabled />
      <DatePicker aria-label="Open" defaultValue={day(5)} />
      <DatePicker
        aria-label="Weekday only"
        defaultValue={day(4)}
        closeOnSelect={false}
        calendar={{
          defaultMonth: november,
          disabled: [{ dayOfWeek: [0, 6] }, { before: day(3) }],
          startMonth: november,
        }}
      />
    </div>
  ),
  play: referencePlay(async ({ canvas }) => {
    const locked = canvas.getByRole("button", { name: /^Locked/ })
    await expect(locked).toBeDisabled()
    await expect(locked).toHaveTextContent("Nov 5, 2026")
    // Dimmed as a disabled Button is; the control is the enabled one.
    await expect(getComputedStyle(locked).opacity).toBe("0.5")
    const open = canvas.getByRole("button", { name: /^Open/ })
    await expect(getComputedStyle(open).opacity).toBe("1")
    // The enabled pickers with a value offer a clear button; the disabled one
    // does not.
    await expect(
      canvas.getAllByRole("button", { name: "Clear date" })
    ).toHaveLength(2)
    await expect(clearOf(open)).not.toBeNull()
    await expect(clearOf(locked)).toBeNull()
    const trigger = canvas.getByRole("button", { name: /^Weekday only/ })
    const popup = await openPicker(trigger)
    await expect(
      within(popup).getByRole("button", { name: dayName(7) })
    ).toBeDisabled()
    await expect(
      within(popup).getByRole("button", { name: /previous month/i })
    ).toHaveAttribute("aria-disabled", "true")
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(9) })
    )
    await expect(popup).toBeVisible()
    await expect(trigger).toHaveTextContent("Nov 9, 2026")
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  }),
}

export const InvalidValueWarns: Story = {
  beforeEach: silenceWarnings,
  // Hidden: an invalid Date shows the placeholder, and the trigger's muted
  // placeholder on maia's outline Button is under 4.5:1.
  render: () => (
    <div className="w-64" hidden>
      <DatePicker
        aria-label="Parsed"
        value={new Date("not a date")}
        defaultOpen
        calendar={{ labels: dayLabels }}
      />
    </div>
  ),
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", {
      name: /^Parsed/,
      hidden: true,
    })
    await expect(trigger).toHaveTextContent("Pick a date")
    // The popup is open on the invalid value: it must render a calendar
    // (an invalid defaultMonth throws a RangeError) instead of crashing.
    await expect(
      await within(document.body).findByRole("grid")
    ).toBeInTheDocument()
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("invalid Date")
    )
    await expect(
      canvas.queryByRole("button", { name: "Clear date", hidden: true })
    ).toBeNull()
  }),
}

const valueChange = fn()
const openChange = fn()
const clearMocks = () => {
  valueChange.mockClear()
  openChange.mockClear()
}

export const ClearWithKeyboard: Story = {
  beforeEach: clearMocks,
  render: () => (
    <div className="w-64">
      <DatePicker
        aria-label="Due date"
        defaultValue={day(12)}
        onValueChange={valueChange}
      />
    </div>
  ),
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Due date/ })
    const clear = canvas.getByRole("button", { name: "Clear date" })
    await expect(clear).toHaveAttribute("aria-controls", trigger.id)
    await expect(clear).toHaveAttribute("data-slot", "date-picker-clear")
    await userEvent.tab()
    await userEvent.tab()
    await expect(clear).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(valueChange).toHaveBeenCalledTimes(1)
    await expect(valueChange).toHaveBeenLastCalledWith(undefined)
    await expect(trigger).toHaveTextContent("Pick a date")
    await expect(trigger).toHaveAttribute("data-empty")
    // The clear button is gone, so focus must land somewhere useful.
    await expect(trigger).toHaveFocus()
    await expect(screen.queryByRole("dialog")).toBeNull()
  }),
}

export const ControlledOpen: Story = {
  beforeEach: clearMocks,
  render: function Example() {
    const [open, setOpen] = useState(true)
    return (
      <div className="w-64">
        <DatePicker
          aria-label="Renewal"
          defaultValue={day(3)}
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            openChange(next)
          }}
          onValueChange={valueChange}
          // Outside nova the popup stays open for axe, which reports upstream's
          // day names that do not start with the visible number.
          calendar={{ defaultMonth: november, labels: dayLabels }}
        />
      </div>
    )
  },
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Renewal/ })
    const popup = await shownPopup()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(openChange).not.toHaveBeenCalled()
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(20) })
    )
    await expectClosed()
    await expect(valueChange).toHaveBeenCalledTimes(1)
    await expect(valueChange).toHaveBeenLastCalledWith(day(20))
    await expect(openChange).toHaveBeenCalledTimes(1)
    await expect(openChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await userEvent.keyboard("{Enter}")
    await shownPopup()
    await expect(openChange).toHaveBeenLastCalledWith(true)
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  }),
}

// Starts and ends on a value (see Single). The range is cleared first, so the
// first click starts a new range and the second completes it.
export const Range: Story = {
  render: () => (
    <div className="w-72">
      <DatePicker
        mode="range"
        aria-label="Reporting period"
        defaultValue={{ from: day(3), to: day(6) }}
        calendar={{ defaultMonth: november }}
      />
    </div>
  ),
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Reporting period/ })
    await expect(trigger).toHaveTextContent("Nov 3 – 6, 2026")
    await userEvent.click(canvas.getByRole("button", { name: "Clear date" }))
    await expect(trigger).toHaveTextContent("Pick a date range")
    const popup = await openPicker(trigger)
    await expect(within(popup).getAllByRole("grid")).toHaveLength(2)
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(10) })
    )
    await expect(popup).toBeVisible()
    await expect(trigger).toHaveTextContent("Nov 10, 2026 –")
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(14) })
    )
    await expectClosed()
    await expect(trigger).toHaveTextContent("Nov 10 – 14, 2026")
    await expect(trigger).toHaveFocus()
  }),
}

export const WithTime: Story = {
  render: () => (
    <div className="w-72">
      <DatePicker
        withTime
        aria-label="Appointment"
        defaultTime="10:00"
        defaultValue={day(5)}
        calendar={{ defaultMonth: november }}
      />
    </div>
  ),
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Appointment/ })
    await userEvent.click(canvas.getByRole("button", { name: "Clear date" }))
    const popup = await openPicker(trigger)
    const time = within(popup).getByLabelText("Time") as HTMLInputElement
    // Without a day there is no time to set.
    await expect(time).toBeDisabled()
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(12) })
    )
    await expect(popup).toBeVisible()
    await expect(time).toBeEnabled()
    await expect(time).toHaveValue("10:00")
    await expect(trigger).toHaveTextContent("Nov 12, 2026, 10:00 AM")
    await fireEvent.change(time, { target: { value: "14:30" } })
    await expect(trigger).toHaveTextContent("Nov 12, 2026, 2:30 PM")
    // Changing the day keeps the time already chosen.
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(13) })
    )
    await expect(trigger).toHaveTextContent("Nov 13, 2026, 2:30 PM")
    await userEvent.click(within(popup).getByRole("button", { name: "Done" }))
    await expectClosed()
    await expect(trigger).toHaveFocus()
  }),
}

export const RangeWithTime: Story = {
  render: function Example() {
    const [submitted, setSubmitted] = useState("")
    return (
      <form
        className="grid w-80 gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          setSubmitted(
            [...data.entries()]
              .map(([key, value]) => `${key}=${value}`)
              .join(" ")
          )
        }}
      >
        <DatePicker
          mode="range"
          withTime
          name="shift"
          aria-label="Shift"
          startTimeLabel="เริ่ม"
          endTimeLabel="สิ้นสุด"
          doneLabel="ตกลง"
          defaultValue={{ from: day(3), to: day(4) }}
          calendar={{ defaultMonth: november }}
        />
        <Button type="submit" size="sm" className="justify-self-start">
          Submit
        </Button>
        <output className="text-sm wrap-anywhere text-muted-foreground">
          {submitted}
        </output>
      </form>
    )
  },
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Shift/ })
    await userEvent.click(canvas.getByRole("button", { name: "Clear date" }))
    const popup = await openPicker(trigger)
    // A same-day range is valid once times are involved.
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(10) })
    )
    await expect(trigger).toHaveTextContent("Nov 10, 2026, 9:00 AM")
    const start = within(popup).getByLabelText("เริ่ม")
    const end = within(popup).getByLabelText("สิ้นสุด")
    await fireEvent.change(start, { target: { value: "08:00" } })
    await fireEvent.change(end, { target: { value: "17:00" } })
    await expect(trigger).toHaveTextContent("Nov 10, 2026, 8:00 AM – 5:00 PM")
    // On one day the start cannot pass the end, nor the end go before the
    // start: the other edge gives way, and the fields bound each other.
    await expect(start).toHaveAttribute("max", "17:00")
    await expect(end).toHaveAttribute("min", "08:00")
    await fireEvent.change(start, { target: { value: "18:30" } })
    await expect(trigger).toHaveTextContent("Nov 10, 2026, 6:30 PM")
    await fireEvent.change(end, { target: { value: "07:00" } })
    await expect(trigger).toHaveTextContent("Nov 10, 2026, 7:00 AM")
    await fireEvent.change(start, { target: { value: "08:00" } })
    await fireEvent.change(end, { target: { value: "17:00" } })
    await expect(trigger).toHaveTextContent("Nov 10, 2026, 8:00 AM – 5:00 PM")
    await userEvent.click(within(popup).getByRole("button", { name: "ตกลง" }))
    await expectClosed()
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "shift[from]=2026-11-10T08:00 shift[to]=2026-11-10T17:00"
    )
  }),
}

export const Controlled: Story = {
  render: function Example() {
    const [range, setRange] = useState<DateRange | undefined>({
      from: day(3),
      to: day(6),
    })
    return (
      <div className="grid w-72 gap-3">
        <DatePicker
          mode="range"
          aria-label="Trip"
          value={range ?? null}
          onValueChange={setRange}
          closeOnSelect={false}
        />
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRange({ from: day(20), to: day(27) })}
          >
            Last week of November
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRange(undefined)}
          >
            Reset
          </Button>
        </div>
        <output className="text-sm text-muted-foreground">
          {range?.from && range.to
            ? `${range.to.getDate() - range.from.getDate() + 1} days`
            : "No trip planned"}
        </output>
      </div>
    )
  },
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Trip/ })
    const output = canvas.getByRole("status")
    await expect(trigger).toHaveTextContent("Nov 3 – 6, 2026")
    await expect(output).toHaveTextContent("4 days")
    await userEvent.click(
      canvas.getByRole("button", { name: "Last week of November" })
    )
    await expect(trigger).toHaveTextContent("Nov 20 – 27, 2026")
    await expect(output).toHaveTextContent("8 days")
    const popup = await openPicker(trigger)
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(2) })
    )
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(4) })
    )
    await expect(popup).toBeVisible()
    await expect(output).toHaveTextContent("3 days")
    await userEvent.keyboard("{Escape}")
    await expectClosed()
    // Reset empties the picker, which ends on a value again below.
    await userEvent.click(canvas.getByRole("button", { name: "Reset" }))
    await expect(output).toHaveTextContent("No trip planned")
    await expect(trigger).toHaveTextContent("Pick a date range")
    await userEvent.click(
      canvas.getByRole("button", { name: "Last week of November" })
    )
    await expect(trigger).toHaveTextContent("Nov 20 – 27, 2026")
  }),
}

export const Translated: Story = {
  render: () => (
    <div className="w-72">
      <DatePicker
        mode="range"
        aria-label="ช่วงเวลารายงาน"
        locale="th"
        placeholder="เลือกช่วงวันที่"
        clearLabel="ล้างวันที่"
        popupLabel="เลือกวันที่"
        defaultValue={{ from: day(3), to: day(6) }}
        calendar={{
          locale: th,
          defaultMonth: november,
          previousMonthLabel: "เดือนก่อนหน้า",
          nextMonthLabel: "เดือนถัดไป",
        }}
      />
    </div>
  ),
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^ช่วงเวลารายงาน/ })
    await userEvent.click(canvas.getByRole("button", { name: "ล้างวันที่" }))
    await expect(trigger).toHaveTextContent("เลือกช่วงวันที่")
    const popup = await openPicker(trigger, "เลือกวันที่")
    await waitFor(() =>
      expect(
        within(popup).getByRole("button", { name: "เดือนถัดไป" })
      ).toBeVisible()
    )
    const grids = within(popup).getAllByRole("grid")
    await expect(grids[0]).toHaveAccessibleName(/พฤศจิกายน/)
    // The grids are rendered again after the first click, so they and the
    // days are looked up again.
    const dayButtons = () =>
      within(within(popup).getAllByRole("grid")[0]!).getAllByRole("button")
    await userEvent.click(dayButtons()[0]!)
    await expect(trigger).toHaveTextContent(/–/)
    await userEvent.click(dayButtons()[3]!)
    await expectClosed()
    // Thai dates use the Buddhist era, so 2026 shows as 2569.
    await expect(trigger).toHaveTextContent(/1–4 พ\.ย\. 2569$/)
  }),
}

// A Field with Base UI's Field.Root props, around a range. The Field is
// invalid while the range is incomplete, and the trigger follows it. Starts
// and ends valid and filled (see InField): clearing is what makes it invalid.
export const InFieldAutomatic: Story = {
  render: function Example() {
    const [range, setRange] = useState<DateRange | undefined>({
      from: day(3),
      to: day(6),
    })
    const invalid = !range?.to
    return (
      <Field className="w-72" name="billing" invalid={invalid}>
        <FieldLabel>Billing period</FieldLabel>
        <DatePicker
          mode="range"
          value={range ?? null}
          onValueChange={setRange}
          calendar={{ defaultMonth: november }}
        />
        <FieldDescription>Both days are billed.</FieldDescription>
        <FieldError>Choose the last day.</FieldError>
      </Field>
    )
  },
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Billing period/ })
    await waitFor(() =>
      expect(trigger).toHaveAccessibleName("Billing period Nov 3 – 6, 2026")
    )
    await expect(trigger).not.toHaveAttribute("aria-invalid")
    await expect(trigger).toHaveAccessibleDescription("Both days are billed.")
    await userEvent.click(canvas.getByRole("button", { name: "Clear date" }))
    await waitFor(() => expect(trigger).toHaveAttribute("aria-invalid", "true"))
    await expect(trigger).toHaveAccessibleName(
      "Billing period Pick a date range"
    )
    await waitFor(() =>
      expect(trigger).toHaveAccessibleDescription(
        "Both days are billed. Choose the last day."
      )
    )
    const popup = await openPicker(trigger)
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(2) })
    )
    // One end is still not a range.
    await expect(trigger).toHaveAttribute("aria-invalid", "true")
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(6) })
    )
    await expectClosed()
    await waitFor(() => expect(trigger).not.toHaveAttribute("aria-invalid"))
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
    await expect(trigger).toHaveAccessibleDescription("Both days are billed.")
    await expect(trigger).toHaveAccessibleName("Billing period Nov 2 – 6, 2026")
  }),
}

export const NarrowWidth: Story = {
  render: () => (
    <div className="w-40">
      <DatePicker
        mode="range"
        aria-label="Period"
        defaultValue={{
          from: new Date(2026, 0, 15),
          to: new Date(2027, 5, 30),
        }}
        formatOptions={{ dateStyle: "long" }}
      />
    </div>
  ),
  play: referencePlay(async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Period/ })
    const text = valueOf(trigger)
    await expect(box(trigger).width).toBe(160)
    await expect(text.scrollWidth).toBeGreaterThan(text.clientWidth)
    await expect(getComputedStyle(text).textOverflow).toBe("ellipsis")
    await expect(trigger.scrollWidth).toBe(trigger.clientWidth)
    // The value stops before the clear button.
    await expect(box(text).right).toBeLessThanOrEqual(
      box(clearOf(trigger)).left
    )
  }),
}

// The 1st at midnight and the 30th at 23:59 are the edges the runner's zone
// moves to another date in UTC: east of UTC the first, west of it the second.
// A form that took the dates from toISOString() would submit another one in
// either zone.
export const FormSubmission: Story = {
  render: function Example() {
    const [submitted, setSubmitted] = useState("")
    return (
      <form
        className="grid w-72 gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          setSubmitted(
            [...data.entries()]
              .map(([key, value]) => `${key}=${value}`)
              .join(" ")
          )
        }}
      >
        <DatePicker
          mode="range"
          name="period"
          aria-label="Period"
          defaultValue={{ from: day(1), to: new Date(2026, 10, 30, 23, 59) }}
        />
        <DatePicker
          name="issued"
          aria-label="Issued"
          defaultValue={day(9)}
          calendar={{ defaultMonth: november }}
        />
        <Button type="submit" size="sm" className="justify-self-start">
          Submit
        </Button>
        <output className="text-sm wrap-anywhere text-muted-foreground">
          {submitted}
        </output>
      </form>
    )
  },
  play: referencePlay(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "period[from]=2026-11-01 period[to]=2026-11-30 issued=2026-11-09"
    )
    await userEvent.click(
      canvas.getAllByRole("button", { name: "Clear date" })[1]!
    )
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
    await expect(canvas.getByRole("status")).toHaveTextContent(
      /^period\[from\]=2026-11-01 period\[to\]=2026-11-30$/
    )
    // The control: the hidden dates are the local ones, which the ISO ones
    // are not in any zone but UTC.
    const edge = new Date(2026, 10, 30, 23, 59)
    if (edge.getTimezoneOffset() !== 0) {
      await expect(
        [day(1), edge].map((date) => date.toISOString().slice(0, 10))
      ).not.toEqual(["2026-11-01", "2026-11-30"])
    }
    // Ends on a value: put the cleared date back.
    const popup = await openPicker(
      canvas.getByRole("button", { name: /^Issued/ })
    )
    await userEvent.click(
      within(popup).getByRole("button", { name: dayName(9) })
    )
    await expectClosed()
  }),
}

export const DisabledInForm: Story = {
  render: () => (
    <form aria-label="Plan" className="grid w-64 gap-3">
      <DatePicker
        name="start"
        aria-label="Start"
        defaultValue={day(5)}
        disabled
      />
      <DatePicker name="end" aria-label="End" defaultValue={day(9)} withTime />
      <DatePicker
        mode="range"
        name="stay"
        aria-label="Stay"
        defaultValue={{ from: day(1), to: day(2) }}
        disabled
      />
    </form>
  ),
  play: referencePlay(async ({ canvas }) => {
    const form = canvas.getByRole<HTMLFormElement>("form", { name: "Plan" })
    const data = new FormData(form)
    // A disabled picker submits nothing, like a disabled input.
    await expect(data.has("start")).toBe(false)
    await expect(data.has("stay[from]")).toBe(false)
    await expect(data.has("stay[to]")).toBe(false)
    await expect(data.get("end")).toBe("2026-11-09T00:00")
    // A disabled button takes no pointer events, so the click is forced.
    await userEvent.click(canvas.getByRole("button", { name: /^Start/ }), {
      pointerEventsCheck: 0,
    })
    await expect(screen.queryByRole("dialog")).toBeNull()
  }),
}

// withTime inside a Field with Base UI's props: the popup is portaled, but the
// Field's context reaches it. The time fields keep their own labels and ids,
// and the form holds the picker's values only.
export const WithTimeInConnectedField: Story = {
  beforeEach: spyOnConsole,
  render: () => (
    <form className="w-72" data-testid="time-form">
      <Field name="shift" invalid={false}>
        <FieldLabel>Shift</FieldLabel>
        <DatePicker
          mode="range"
          withTime
          name="window"
          defaultValue={{
            from: new Date(2026, 10, 3, 9, 0),
            to: new Date(2026, 10, 6, 17, 0),
          }}
          calendar={{ defaultMonth: november }}
        />
        <FieldError>Choose a window.</FieldError>
      </Field>
    </form>
  ),
  play: async ({ canvas }) => {
    const trigger = await canvas.findByRole("button", { name: /^Shift/ })
    const form = canvas.getByTestId("time-form") as HTMLFormElement
    const entries = () => [...new FormData(form).entries()]
    await expect(entries()).toEqual([
      ["window[from]", "2026-11-03T09:00"],
      ["window[to]", "2026-11-06T17:00"],
    ])
    const popup = await openPicker(trigger)
    const start = within(popup).getByLabelText("Start time") as HTMLInputElement
    const end = within(popup).getByLabelText("End time") as HTMLInputElement
    await expect(start).toHaveValue("09:00")
    await expect(end).toHaveValue("17:00")
    // Each field has its own label, whatever Field surrounds the picker.
    await expect(start.id).not.toBe(end.id)
    await expect(start.labels?.[0]).toHaveTextContent("Start time")
    await expect(end.labels?.[0]).toHaveTextContent("End time")
    await expect(start.id).not.toBe(trigger.id)
    await expect(start.name).toBe("")
    await expect(end.name).toBe("")
    await fireEvent.change(start, { target: { value: "10:15" } })
    await expect(entries()).toEqual([
      ["window[from]", "2026-11-03T10:15"],
      ["window[to]", "2026-11-06T17:00"],
    ])
    await userEvent.click(within(popup).getByRole("button", { name: "Done" }))
    await expectClosed()
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
    await expect(console.error).not.toHaveBeenCalled()
    await expect(console.warn).not.toHaveBeenCalled()
  },
}

// Runs in every style. The time fields in the popup are as high as a Button
// of the picker's size, and their labels are a Field's, at both sizes.
export const TimeFieldsFollowStyle: Story = {
  render: () => (
    <div className="grid w-72 gap-3">
      {sizes.map((size) => (
        <Fragment key={size}>
          <DatePicker
            size={size}
            withTime
            aria-label={`Time ${size}`}
            defaultValue={new Date(2026, 10, 5, 9, 0)}
            calendar={{ defaultMonth: november }}
          />
          <Button variant="outline" size={size} data-reference={size}>
            Reference
          </Button>
        </Fragment>
      ))}
      <Field>
        <FieldLabel data-reference="label">Reference label</FieldLabel>
      </Field>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const reference = canvasElement.querySelector<HTMLElement>(
      "[data-reference=label]"
    )!
    const labelStyle = (element: Element) => {
      const style = getComputedStyle(element)
      return {
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        lineHeight: style.lineHeight,
      }
    }
    const heights: number[] = []
    for (const size of sizes) {
      const button = canvasElement.querySelector<HTMLElement>(
        `[data-reference=${size}]`
      )!
      const popup = await openPicker(
        canvas.getByRole("button", { name: new RegExp(`^Time ${size}`) })
      )
      // The popup zooms in, which scales what is measured until it is done.
      await settled(popup)
      const time = popup.querySelector<HTMLElement>("[data-slot=input-group]")!
      await expect(box(time).height, size).toBe(box(button).height)
      const label = within(popup).getByText("Time", { selector: "label" })
      await expect(labelStyle(label), size).toEqual(labelStyle(reference))
      heights.push(box(time).height)
      await userEvent.keyboard("{Escape}")
      await expectClosed()
    }
    // Guards against a size that reaches neither.
    await expect(heights[1]).toBeGreaterThan(heights[0]!)
  },
}

const CalendarIcon = () => (
  <IconPlaceholder
    lucide="CalendarIcon"
    tabler="IconCalendar"
    hugeicons="CalendarIcon"
    phosphor="CalendarBlankIcon"
    remixicon="RiCalendarLine"
    data-icon="inline-start"
  />
)

const ChevronIcon = () => (
  <IconPlaceholder
    lucide="ChevronDownIcon"
    tabler="IconChevronDown"
    hugeicons="ArrowDown01Icon"
    phosphor="CaretDownIcon"
    remixicon="RiArrowDownSLine"
    data-icon="inline-end"
  />
)

// Runs in every style. The trigger is upstream's outline Button: beside one
// with the same icons, at either size, valid and invalid, the box, padding,
// radius, border and the invalid look are the same.
export const DatePickerMatchesButton: Story = {
  render: () => (
    <div className="grid w-64 gap-3">
      {sizes.map((size) => (
        <Fragment key={size}>
          {[false, true].map((invalid) => (
            <Fragment key={String(invalid)}>
              <DatePicker
                size={size}
                invalid={invalid}
                clearable={false}
                aria-label={`picker ${size} ${invalid}`}
                defaultValue={day(5)}
              />
              <Button
                variant="outline"
                size={size}
                aria-invalid={invalid || undefined}
                className="w-full justify-start font-normal"
              >
                <CalendarIcon />
                <span className="min-w-0 flex-1 truncate text-start">
                  {`button ${size} ${invalid}`}
                </span>
                <ChevronIcon />
              </Button>
            </Fragment>
          ))}
        </Fragment>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const picker = (label: string) =>
      canvas.getByRole("button", { name: new RegExp(`^picker ${label}`) })
    const button = (label: string) =>
      canvas.getByRole("button", { name: `button ${label}` })
    const shape = (element: HTMLElement) => {
      const style = getComputedStyle(element)
      return {
        height: box(element).height,
        width: box(element).width,
        paddingTop: style.paddingTop,
        paddingRight: style.paddingRight,
        paddingBottom: style.paddingBottom,
        paddingLeft: style.paddingLeft,
        borderWidth: style.borderWidth,
        borderRadius: style.borderRadius,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
      }
    }
    for (const size of sizes) {
      for (const invalid of [false, true]) {
        const label = `${size} ${invalid}`
        const ours = picker(label)
        const theirs = button(label)
        await settled(ours)
        await settled(theirs)
        await expect(shape(ours), label).toEqual(shape(theirs))
        await expect(look(ours), label).toEqual(look(theirs))
      }
      // Guards against `invalid` reaching neither of them.
      await expect(look(picker(`${size} true`))).not.toEqual(
        look(picker(`${size} false`))
      )
    }
    // Guards against a `size` that reaches neither of them.
    await expect(box(picker("lg false")).height).toBeGreaterThan(
      box(picker("default false")).height
    )
  },
}

// Runs in every style. The root fills a flex row, where it would otherwise be
// as wide as its content, and the caller's width wins over its `w-full`.
export const DatePickerClassNameWins: Story = {
  render: () => (
    <div className="grid gap-3">
      <div className="flex w-72">
        <DatePicker aria-label="Fills" defaultValue={day(5)} />
      </div>
      <div className="flex w-72">
        <DatePicker aria-label="Sized" defaultValue={day(5)} className="w-40" />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = (name: string) =>
      canvas.getByRole("button", { name: new RegExp(`^${name}`) })
    await expect(box(rootOf(trigger("Fills"))).width).toBe(288)
    await expect(box(rootOf(trigger("Sized"))).width).toBe(160)
    await expect(box(trigger("Sized")).width).toBe(160)
  },
}

// Runs in every style. The clear button sits on the end side of the trigger,
// the left in rtl, and the value stops before it.
export const RightToLeft: Story = {
  render: () => (
    <div className="grid w-64 gap-3">
      <Direction direction="rtl">
        <DatePicker
          aria-label="تاريخ الفاتورة"
          clearLabel="مسح التاريخ"
          defaultValue={day(5)}
          formatOptions={{ dateStyle: "full" }}
        />
      </Direction>
      <DatePicker
        aria-label="Invoice date"
        defaultValue={day(5)}
        formatOptions={{ dateStyle: "full" }}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const rtl = canvas.getByRole("button", { name: /^تاريخ الفاتورة/ })
    const rtlClear = canvas.getByRole("button", { name: "مسح التاريخ" })
    await expect(box(rtlClear).left).toBeLessThan(box(rtl).left + 8)
    await expect(box(valueOf(rtl)).left).toBeGreaterThanOrEqual(
      box(rtlClear).right
    )
    // The control: in ltr the button is on the right.
    const ltr = canvas.getByRole("button", { name: /^Invoice date/ })
    const ltrClear = canvas.getByRole("button", { name: "Clear date" })
    await expect(box(ltrClear).right).toBeGreaterThan(box(ltr).right - 8)
    await expect(box(valueOf(ltr)).right).toBeLessThanOrEqual(
      box(ltrClear).left
    )
  },
}

// Runs in every style. A flex item is by default no narrower than its
// content; the root is, so beside a fixed sibling it takes only the room left,
// and the row doesn't overflow.
export const InFlexRow: Story = {
  render: () => (
    <div className="flex w-64 gap-2">
      <Button className="w-40 shrink-0">Today</Button>
      <DatePicker
        aria-label="Squeezed"
        defaultValue={day(12)}
        formatOptions={{ dateStyle: "full" }}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Squeezed/ })
    const root = rootOf(trigger)
    const row = root.parentElement!
    const value = valueOf(trigger)
    // The value is wider than the room left, and is cut.
    await expect(value.scrollWidth).toBeGreaterThan(value.clientWidth)
    // 256px less the button and the gap.
    await expect(box(root).width).toBe(256 - 160 - 8)
    await expect(box(root).right).toBeLessThanOrEqual(box(row).right)
    await expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth)
  },
}

// Runs in every style, at both sizes: the value, however long, stops before
// the clear button.
export const ClearDoesNotCoverValue: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      {sizes.map((size) => (
        <DatePicker
          key={size}
          size={size}
          aria-label={`Long ${size}`}
          defaultValue={day(12)}
          formatOptions={{ dateStyle: "full" }}
        />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const size of sizes) {
      const trigger = canvas.getByRole("button", {
        name: new RegExp(`^Long ${size}`),
      })
      const value = valueOf(trigger)
      const clear = clearOf(trigger)
      // The value is long enough to reach the button if nothing stopped it.
      await expect(value.scrollWidth, size).toBeGreaterThan(value.clientWidth)
      await expect(box(value).right, size).toBeLessThanOrEqual(box(clear).left)
      await expect(box(clear).right, size).toBeLessThanOrEqual(
        box(trigger).right
      )
    }
  },
}

// Runs in every style. In a Field with Base UI's Field.Root props, the label,
// description, error, invalid and disabled arrive by themselves. The trigger
// is not a Base UI control, so the Field's `name` is not the picker's: the
// date is submitted under the picker's `name` only. The play ends valid.
// November 5th at the edge of the day that UTC puts on another date in the
// runner's zone: midnight east of UTC, 23:59 west of it. A form that took the
// date from toISOString() would submit the 4th or the 6th. (In UTC itself the
// two agree, and nothing tells them apart.)
const zoneEdge =
  day(5).getTimezoneOffset() > 0 ? new Date(2026, 10, 5, 23, 59) : day(5)

export const InConnectedField: Story = {
  beforeEach: spyOnConsole,
  render: function Connected() {
    const [invalid, setInvalid] = useState(false)
    return (
      <form className="grid w-64 gap-4" data-testid="connected-form">
        <Field name="start" invalid={invalid}>
          <FieldLabel htmlFor="connected-start">Start date</FieldLabel>
          <DatePicker
            id="connected-start"
            name="startDate"
            defaultValue={zoneEdge}
            calendar={{ defaultMonth: november }}
          />
          <FieldDescription>The first day the plan is billed.</FieldDescription>
          <FieldError>Choose a weekday.</FieldError>
        </Field>
        <Button
          type="button"
          className="self-start"
          onClick={() => setInvalid((current) => !current)}
        >
          Toggle invalid
        </Button>
        <Field name="end" disabled>
          <FieldLabel>End date</FieldLabel>
          <DatePicker name="endDate" defaultValue={day(9)} />
        </Field>
      </form>
    )
  },
  play: async ({ canvas, canvasElement }) => {
    const trigger = await canvas.findByRole("button", {
      name: /^Start date/,
    })
    const label = canvas.getByText("Start date", { selector: "label" })
    // The label points at the trigger with the caller's `htmlFor`, not at an
    // id Base UI made, and names it with its own id and the value.
    await expect(label).toHaveAttribute("for", trigger.id)
    await expect(trigger.id).toBe("connected-start")
    await expect(label.id).not.toBe("")
    await waitFor(() =>
      expect(trigger).toHaveAccessibleName("Start date Nov 5, 2026")
    )
    await waitFor(() =>
      expect(trigger).toHaveAccessibleDescription(
        "The first day the plan is billed."
      )
    )
    const ids = [...canvasElement.querySelectorAll("[id]")].map(({ id }) => id)
    await expect(new Set(ids).size).toBe(ids.length)

    // The disabled Field disables its picker, which offers no clear button.
    const end = canvas.getByRole("button", { name: /^End date/ })
    await waitFor(() => expect(end).toBeDisabled())
    await expect(clearOf(end)).toBeNull()
    await expect(clearOf(trigger)).not.toBeNull()

    // The picker's name alone is submitted. The disabled Field's date is not.
    const form = canvas.getByTestId("connected-form") as HTMLFormElement
    const data = new FormData(form)
    // The local date, whatever the runner's zone.
    await expect([...data.entries()]).toEqual([["startDate", "2026-11-05"]])
    if (zoneEdge.getTimezoneOffset() !== 0) {
      // Guards against a value toISOString() would give as well.
      await expect(zoneEdge.toISOString().slice(0, 10)).not.toBe("2026-11-05")
    }

    // A click on the label reaches the trigger, which opens the popup.
    await userEvent.click(label)
    await shownPopup()
    await userEvent.keyboard("{Escape}")
    await expectClosed()
    await expect(trigger).toHaveFocus()
    trigger.blur()
    await settled(trigger)
    const resting = look(trigger)

    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle invalid" })
    )
    await waitFor(() => expect(trigger).toHaveAttribute("aria-invalid", "true"))
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Choose a weekday."
    )
    await expect(trigger).toHaveAccessibleDescription(
      "The first day the plan is billed. Choose a weekday."
    )
    await settled(trigger)
    await expect(look(trigger)).not.toEqual(resting)

    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle invalid" })
    )
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
    await waitFor(() => expect(trigger).not.toHaveAttribute("aria-invalid"))
    await settled(trigger)
    await expect(look(trigger)).toEqual(resting)
    await expect(console.error).not.toHaveBeenCalled()
    await expect(console.warn).not.toHaveBeenCalled()
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      {sizes.map((size) => (
        <Fragment key={size}>
          {/* No empty picker: the trigger's muted placeholder on maia's
              outline Button is under 4.5:1 (see Single). */}
          <DatePicker
            size={size}
            aria-label={`${size} filled`}
            defaultValue={day(5)}
          />
          <DatePicker
            size={size}
            aria-label={`${size} not clearable`}
            defaultValue={day(5)}
            clearable={false}
          />
          <DatePicker
            size={size}
            aria-label={`${size} invalid`}
            defaultValue={day(5)}
            invalid
          />
          <DatePicker
            size={size}
            aria-label={`${size} disabled`}
            defaultValue={day(5)}
            disabled
          />
          <DatePicker
            size={size}
            mode="range"
            aria-label={`${size} range`}
            defaultValue={{ from: day(3), to: day(6) }}
          />
          <DatePicker
            size={size}
            withTime
            aria-label={`${size} time`}
            defaultValue={new Date(2026, 10, 5, 9, 0)}
          />
          <DatePicker
            size={size}
            mode="range"
            withTime
            aria-label={`${size} range time`}
            defaultValue={{
              from: new Date(2026, 10, 3, 9, 0),
              to: new Date(2026, 10, 6, 17, 0),
            }}
          />
          <DatePicker
            size={size}
            aria-label={`${size} long`}
            defaultValue={day(12)}
            formatOptions={{ dateStyle: "full" }}
            locale="th"
          />
        </Fragment>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// The label's id is what puts the label into the trigger's name. Same story,
// same query: a field with the id does not warn; once a field without one is
// added (hidden: its name is the date alone), it does.
export const LabelIdOrWarning: Story = {
  beforeEach: silenceWarnings,
  render: function Example() {
    const [bare, setBare] = useState(false)
    return (
      <div className="flex w-64 flex-col gap-3">
        <Field>
          <FieldLabel id="with-id-date-label" htmlFor="with-id-date">
            Due date
          </FieldLabel>
          <DatePicker id="with-id-date" defaultValue={day(12)} />
        </Field>
        <Button className="self-start" onClick={() => setBare(true)}>
          Add a field without a label id
        </Button>
        {bare && (
          <div hidden>
            <Field>
              <FieldLabel htmlFor="no-id-date">Start date</FieldLabel>
              <DatePicker id="no-id-date" defaultValue={day(12)} />
            </Field>
          </div>
        )}
      </div>
    )
  },
  play: referencePlay(async ({ canvas }) => {
    await expect(
      await canvas.findByRole("button", { name: /^Due date/ })
    ).toBeVisible()
    await expect(console.warn).not.toHaveBeenCalled()
    await userEvent.click(
      canvas.getByRole("button", { name: "Add a field without a label id" })
    )
    await waitFor(() =>
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining("label has no `id`")
      )
    )
  }),
}
