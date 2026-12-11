import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { th } from "react-day-picker/locale"
import {
  expect,
  fireEvent,
  fn,
  screen,
  spyOn,
  userEvent,
  waitFor,
  within,
} from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { DatePicker, type DateRange } from "@athene-x/ui/components/date-picker"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"

const meta = {
  title: "Components/DatePicker",
  component: DatePicker,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to route keyboard focus around the portal.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof DatePicker>
export default meta
type Story = StoryObj<typeof meta>

const november = new Date(2026, 10, 1)
const day = (number: number) => new Date(2026, 10, number)

async function openPicker(trigger: HTMLElement, name = "Choose a date") {
  await userEvent.click(trigger)
  const popup = await screen.findByRole("dialog", { name })
  // The popup fades in, so wait until it is visible before acting on it.
  await waitFor(() => expect(popup).toBeVisible())
  return popup
}

async function closed() {
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
}

export const Single: Story = {
  render: () => (
    <div className="w-64">
      <DatePicker
        aria-label="Invoice date"
        calendar={{ defaultMonth: november }}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Invoice date/ })
    await expect(trigger).toHaveTextContent("Pick a date")
    await expect(trigger).toHaveAttribute("data-placeholder")
    await expect(getComputedStyle(trigger).height).toBe("36px")
    const popup = await openPicker(trigger)
    await userEvent.click(
      within(popup).getByRole("button", { name: /November 12\b/ })
    )
    await closed()
    await expect(trigger).toHaveTextContent("Nov 12, 2026")
    await expect(trigger).not.toHaveAttribute("data-placeholder")
    await expect(trigger).toHaveFocus()
    const clear = canvas.getByRole("button", { name: "Clear date" })
    await userEvent.click(clear)
    await expect(trigger).toHaveTextContent("Pick a date")
    await expect(
      canvas.queryByRole("button", { name: "Clear date" })
    ).toBeNull()
  },
}

export const Range: Story = {
  render: () => (
    <div className="w-72">
      <DatePicker
        mode="range"
        aria-label="Reporting period"
        calendar={{ defaultMonth: november }}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Reporting period/ })
    await expect(trigger).toHaveTextContent("Pick a date range")
    const popup = await openPicker(trigger)
    await expect(within(popup).getAllByRole("grid")).toHaveLength(2)
    await userEvent.click(
      within(popup).getByRole("button", { name: /November 10\b/ })
    )
    await expect(popup).toBeVisible()
    await expect(trigger).toHaveTextContent("Nov 10, 2026 –")
    await userEvent.click(
      within(popup).getByRole("button", { name: /November 14\b/ })
    )
    await closed()
    await expect(trigger).toHaveTextContent("Nov 10 – 14, 2026")
    await expect(trigger).toHaveFocus()
  },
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
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Due date/ })
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    const popup = await screen.findByRole("dialog", { name: "Choose a date" })
    const selected = within(popup).getByRole("button", {
      name: /November 12\b/,
    })
    await waitFor(() => expect(selected).toHaveFocus())
    await userEvent.keyboard("{ArrowRight}{Enter}")
    await closed()
    await expect(trigger).toHaveTextContent("Nov 13, 2026")
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await screen.findByRole("dialog")
    await userEvent.keyboard("{Escape}")
    await closed()
    await expect(trigger).toHaveTextContent("Nov 13, 2026")
  },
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
  play: async ({ canvas }) => {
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
      within(popup).getByRole("button", { name: /November 2\b/ })
    )
    await userEvent.click(
      within(popup).getByRole("button", { name: /November 4\b/ })
    )
    await expect(popup).toBeVisible()
    await expect(output).toHaveTextContent("3 days")
    await userEvent.keyboard("{Escape}")
    await closed()
    await userEvent.click(canvas.getByRole("button", { name: "Reset" }))
    await expect(output).toHaveTextContent("No trip planned")
    await expect(trigger).toHaveTextContent("Pick a date range")
  },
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
        calendar={{
          locale: th,
          defaultMonth: november,
          previousMonthLabel: "เดือนก่อนหน้า",
          nextMonthLabel: "เดือนถัดไป",
        }}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^ช่วงเวลารายงาน/ })
    await expect(trigger).toHaveTextContent("เลือกช่วงวันที่")
    const popup = await openPicker(trigger, "เลือกวันที่")
    await waitFor(() =>
      expect(
        within(popup).getByRole("button", { name: "เดือนถัดไป" })
      ).toBeVisible()
    )
    const grids = within(popup).getAllByRole("grid")
    await expect(grids[0]).toHaveAccessibleName(/พฤศจิกายน/)
    const days = within(grids[0]!).getAllByRole("button")
    await userEvent.click(days[0]!)
    await userEvent.click(days[3]!)
    await closed()
    // Thai dates use the Buddhist era, so 2026 shows as 2569.
    await expect(trigger).toHaveTextContent(/2569/)
    await expect(trigger).toHaveTextContent(/พ\.ย\./)
    await userEvent.click(canvas.getByRole("button", { name: "ล้างวันที่" }))
    await expect(trigger).toHaveTextContent("เลือกช่วงวันที่")
  },
}

export const InField: Story = {
  render: function Example() {
    const [date, setDate] = useState<Date>()
    const invalid = date === undefined
    return (
      <Field className="w-64" invalid={invalid}>
        <FieldLabel id="start-date-label" htmlFor="start-date">
          Start date
        </FieldLabel>
        <DatePicker
          id="start-date"
          aria-labelledby="start-date-label"
          value={date ?? null}
          onValueChange={setDate}
          invalid={invalid}
          aria-describedby="start-date-hint"
          calendar={{ defaultMonth: november }}
        />
        <FieldDescription id="start-date-hint">
          The first day the plan is billed.
        </FieldDescription>
        <FieldError
          errors={invalid ? [{ message: "Choose a start date." }] : []}
        />
      </Field>
    )
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Start date/ })
    await expect(trigger).toHaveAccessibleDescription(/billed/)
    await expect(trigger).toHaveAccessibleName("Start date Pick a date")
    await expect(trigger).toHaveAttribute("aria-invalid", "true")
    const invalidBorder = getComputedStyle(trigger).borderTopColor
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Choose a start date."
    )
    const popup = await openPicker(trigger)
    await userEvent.click(
      within(popup).getByRole("button", { name: /November 2\b/ })
    )
    await closed()
    await expect(trigger).not.toHaveAttribute("aria-invalid")
    await expect(getComputedStyle(trigger).borderTopColor).not.toBe(
      invalidBorder
    )
    await expect(canvas.queryByRole("alert")).toBeNull()
  },
}

export const InFieldAutomatic: Story = {
  render: function Example() {
    const [range, setRange] = useState<DateRange>()
    const invalid = !range?.to
    return (
      <Field className="w-72" invalid={invalid}>
        <FieldLabel>Billing period</FieldLabel>
        <DatePicker
          mode="range"
          value={range ?? null}
          onValueChange={setRange}
          calendar={{ defaultMonth: november }}
        />
        <FieldDescription>Both days are billed.</FieldDescription>
        <FieldError
          errors={invalid ? [{ message: "Choose the last day." }] : []}
        />
      </Field>
    )
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Billing period/ })
    await waitFor(() =>
      expect(trigger).toHaveAccessibleName("Billing period Pick a date range")
    )
    await waitFor(() => expect(trigger).toHaveAttribute("aria-invalid", "true"))
    await expect(trigger).toHaveAccessibleDescription(
      "Both days are billed. Choose the last day."
    )
    const popup = await openPicker(trigger, "Choose a date")
    await userEvent.click(
      within(popup).getByRole("button", { name: /November 2\b/ })
    )
    await userEvent.click(
      within(popup).getByRole("button", { name: /November 6\b/ })
    )
    await closed()
    await waitFor(() => expect(trigger).not.toHaveAttribute("aria-invalid"))
    await expect(trigger).toHaveAccessibleDescription("Both days are billed.")
    await expect(trigger).toHaveAccessibleName(/^Billing period Nov 2/)
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="grid w-64 gap-3">
      <DatePicker size="sm" aria-label="Small" defaultValue={day(5)} />
      <DatePicker aria-label="Default" defaultValue={day(5)} />
      <DatePicker size="lg" aria-label="Large" defaultValue={day(5)} />
    </div>
  ),
  play: async ({ canvas }) => {
    const heights = { Small: "32px", Default: "36px", Large: "40px" }
    for (const [name, height] of Object.entries(heights)) {
      const trigger = canvas.getByRole("button", {
        name: new RegExp(`^${name}`),
      })
      await expect(getComputedStyle(trigger).height).toBe(height)
      await expect(getComputedStyle(trigger).fontSize).toBe("14px")
      const clear = trigger.parentElement!.querySelector<HTMLElement>(
        "[data-slot=date-picker-clear]"
      )!
      await expect(clear.getBoundingClientRect().right).toBeLessThanOrEqual(
        trigger.getBoundingClientRect().right
      )
    }
    const small = canvas.getByRole("button", { name: /^Small/ })
    const popup = await openPicker(small)
    await expect(
      getComputedStyle(
        within(popup).getByRole("button", { name: /November 5\b/ })
      ).height
    ).toBe("32px")
    await userEvent.keyboard("{Escape}")
    await closed()
  },
}

export const DisabledAndUnavailableDays: Story = {
  render: () => (
    <div className="grid w-64 gap-3">
      <DatePicker aria-label="Locked" defaultValue={day(5)} disabled />
      <DatePicker
        aria-label="Weekday only"
        closeOnSelect={false}
        calendar={{
          defaultMonth: november,
          disabled: [{ dayOfWeek: [0, 6] }, { before: day(3) }],
          startMonth: november,
        }}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const locked = canvas.getByRole("button", { name: /^Locked/ })
    await expect(locked).toBeDisabled()
    await expect(locked).toHaveTextContent("Nov 5, 2026")
    await expect(getComputedStyle(locked).cursor).toBe("not-allowed")
    await expect(
      canvas.queryByRole("button", { name: "Clear date" })
    ).toBeNull()
    const trigger = canvas.getByRole("button", { name: /^Weekday only/ })
    const popup = await openPicker(trigger)
    await expect(
      within(popup).getByRole("button", { name: /November 7\b/ })
    ).toBeDisabled()
    await expect(
      within(popup).getByRole("button", { name: /previous month/i })
    ).toHaveAttribute("aria-disabled", "true")
    await userEvent.click(
      within(popup).getByRole("button", { name: /November 9\b/ })
    )
    await expect(popup).toBeVisible()
    await expect(trigger).toHaveTextContent("Nov 9, 2026")
    await userEvent.keyboard("{Escape}")
    await closed()
  },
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
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Period/ })
    const text = trigger.querySelector<HTMLElement>(
      "[data-slot=date-picker-value]"
    )!
    await expect(trigger.getBoundingClientRect().width).toBe(160)
    await expect(text.scrollWidth).toBeGreaterThan(text.clientWidth)
    await expect(getComputedStyle(text).textOverflow).toBe("ellipsis")
    await expect(trigger.scrollWidth).toBe(trigger.clientWidth)
  },
}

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
          defaultValue={{ from: day(1), to: day(30) }}
        />
        <DatePicker name="issued" aria-label="Issued" defaultValue={day(9)} />
        <Button type="submit" size="sm" className="justify-self-start">
          Submit
        </Button>
        <output className="text-sm wrap-anywhere text-muted-foreground">
          {submitted}
        </output>
      </form>
    )
  },
  play: async ({ canvas }) => {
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
  },
}

export const WithTime: Story = {
  render: () => (
    <div className="w-72">
      <DatePicker
        withTime
        aria-label="Appointment"
        defaultTime="10:00"
        calendar={{ defaultMonth: november }}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Appointment/ })
    const popup = await openPicker(trigger)
    const time = within(popup).getByLabelText("Time") as HTMLInputElement
    await expect(time).toBeDisabled()
    await userEvent.click(
      within(popup).getByRole("button", { name: /November 12\b/ })
    )
    await expect(popup).toBeVisible()
    await expect(time).toBeEnabled()
    await expect(time).toHaveValue("10:00")
    await expect(trigger).toHaveTextContent("Nov 12, 2026, 10:00 AM")
    await fireEvent.change(time, { target: { value: "14:30" } })
    await expect(trigger).toHaveTextContent("Nov 12, 2026, 2:30 PM")
    await userEvent.click(
      within(popup).getByRole("button", { name: /November 13\b/ })
    )
    await expect(trigger).toHaveTextContent("Nov 13, 2026, 2:30 PM")
    await userEvent.click(within(popup).getByRole("button", { name: "Done" }))
    await closed()
    await expect(trigger).toHaveFocus()
  },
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
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Shift/ })
    const popup = await openPicker(trigger)
    // A same-day range is valid once times are involved.
    await userEvent.click(
      within(popup).getByRole("button", { name: /November 10\b/ })
    )
    await expect(trigger).toHaveTextContent("Nov 10, 2026, 9:00 AM")
    const start = within(popup).getByLabelText("เริ่ม")
    const end = within(popup).getByLabelText("สิ้นสุด")
    await fireEvent.change(start, { target: { value: "08:00" } })
    await fireEvent.change(end, { target: { value: "17:00" } })
    await expect(trigger).toHaveTextContent("Nov 10, 2026, 8:00 AM – 5:00 PM")
    await userEvent.click(within(popup).getByRole("button", { name: "ตกลง" }))
    await closed()
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "shift[from]=2026-11-10T08:00 shift[to]=2026-11-10T17:00"
    )
  },
}

export const InvalidValueWarns: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <div className="w-64">
      <DatePicker aria-label="Parsed" value={new Date("not a date")} />
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Parsed/ })
    await expect(trigger).toHaveTextContent("Pick a date")
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("invalid Date")
    )
    await expect(
      canvas.queryByRole("button", { name: "Clear date" })
    ).toBeNull()
  },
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
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Due date/ })
    const clear = canvas.getByRole("button", { name: "Clear date" })
    await expect(clear).toHaveAttribute("aria-controls", trigger.id)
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
  },
}

export const ControlledOpen: Story = {
  beforeEach: clearMocks,
  render: function Example() {
    const [open, setOpen] = useState(true)
    return (
      <div className="w-64">
        <DatePicker
          aria-label="Renewal"
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            openChange(next)
          }}
          onValueChange={valueChange}
          calendar={{ defaultMonth: november }}
        />
      </div>
    )
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^Renewal/ })
    const popup = await screen.findByRole("dialog", { name: "Choose a date" })
    await waitFor(() => expect(popup).toBeVisible())
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await expect(openChange).not.toHaveBeenCalled()
    await userEvent.click(
      within(popup).getByRole("button", { name: /November 20\b/ })
    )
    await closed()
    await expect(valueChange).toHaveBeenCalledTimes(1)
    await expect(valueChange).toHaveBeenLastCalledWith(day(20))
    await expect(openChange).toHaveBeenCalledTimes(1)
    await expect(openChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await userEvent.keyboard("{Enter}")
    await screen.findByRole("dialog")
    await expect(openChange).toHaveBeenLastCalledWith(true)
    await userEvent.keyboard("{Escape}")
    await closed()
  },
}

export const DisabledInForm: Story = {
  render: () => (
    <form aria-label="Plan" className="w-64">
      <DatePicker
        name="start"
        aria-label="Start"
        defaultValue={day(5)}
        disabled
      />
      <DatePicker name="end" aria-label="End" defaultValue={day(9)} withTime />
    </form>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByRole<HTMLFormElement>("form", { name: "Plan" })
    const data = new FormData(form)
    // A disabled picker submits nothing, like a disabled input.
    await expect(data.has("start")).toBe(false)
    await expect(data.get("end")).toBe("2026-11-09T00:00")
    await userEvent.click(canvas.getByRole("button", { name: /^Start/ }))
    await expect(screen.queryByRole("dialog")).toBeNull()
  },
}

function documentTheme(theme: "bold" | "soft" | "editorial") {
  return () => {
    const html = document.documentElement
    const previous = html.dataset.theme
    html.dataset.theme = theme
    return () => {
      if (previous === undefined) delete html.dataset.theme
      else html.dataset.theme = previous
    }
  }
}

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => (
    <div className="w-72">
      <DatePicker
        mode="range"
        aria-label="ช่วงเวลา"
        defaultValue={{ from: day(2), to: day(6) }}
        calendar={{ defaultMonth: november }}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: /^ช่วงเวลา/ })
    const html = document.documentElement
    const style = getComputedStyle(html)
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(trigger).borderTopWidth).toBe(
      style.getPropertyValue("--control-border-width").trim()
    )
    await expect(getComputedStyle(trigger).fontWeight).toBe(
      style.getPropertyValue("--control-font-weight").trim()
    )
    const popup = await openPicker(trigger)
    await waitFor(() =>
      expect(getComputedStyle(popup).boxShadow).not.toBe("none")
    )
    const calendar = popup.querySelector<HTMLElement>("[data-slot=calendar]")!
    await expect(getComputedStyle(calendar).borderTopWidth).toBe("0px")
    const middle = within(popup).getByRole("button", { name: /November 4\b/ })
    await expect(getComputedStyle(middle).borderTopLeftRadius).toBe("0px")
    await userEvent.keyboard("{Escape}")
    await closed()
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
