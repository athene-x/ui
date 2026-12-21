import { fireEvent, screen, waitFor, within } from "@testing-library/dom"
import { useState } from "react"
import { hydrateRoot } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { beforeEach, describe, expect, onTestFinished, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import { Button } from "@athene-x/ui/components/button"
import { DatePicker } from "@athene-x/ui/components/date-picker"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"

import { expectClosed, render, spyOnConsole } from "../internal/test"

// The main behaviour of the date picker: a click or the keyboard picks a
// date, a range or a date and time in the popup, the clear button empties
// it, a form submits the local dates, and a connected Field names and
// describes it. Edge cases were cut with the owner's scope
// (recipe section I).
//
// The trigger holds more than the value, so its text is matched with
// toMatchTextContent (a part of it), not toHaveTextContent (all of it).

const november = new Date(2026, 10, 1)
const day = (number: number) => new Date(2026, 10, number)

/** A day of November 2026, as the calendar names it ("November 12th"). */
const dayName = (number: number) =>
  new RegExp(`November ${number}(st|nd|rd|th)?\\b`)

const clearOf = (trigger: HTMLElement) =>
  trigger
    .closest<HTMLElement>("[data-slot=date-picker]")!
    .querySelector<HTMLElement>("[data-slot=date-picker-clear]")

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

/**
 * Renders `ui` to HTML as a server would, then hydrates that HTML in a new
 * element under `<body>`, with React's recoverable errors (a mismatched text)
 * caught by a spy. Mismatched attributes go to `console.error`.
 */
function serverRenderAndHydrate(ui: React.ReactElement) {
  const html = renderToString(ui)
  const container = document.createElement("div")
  container.innerHTML = html
  document.body.append(container)
  const onRecoverableError = vi.fn()
  const root = hydrateRoot(container, ui, { onRecoverableError })
  onTestFinished(() => root.unmount())
  return { html, container, onRecoverableError }
}

async function openPicker(trigger: HTMLElement) {
  await userEvent.click(trigger)
  return shownPopup()
}

test("a click on a day picks it and closes the popup, and the clear button empties the picker", async () => {
  const { canvas } = await render(
    <div className="w-64">
      <DatePicker
        aria-label="Invoice date"
        defaultValue={day(5)}
        calendar={{ defaultMonth: november }}
      />
    </div>
  )

  const trigger = canvas.getByRole("button", { name: /^Invoice date/ })
  expect(trigger).toMatchTextContent("Nov 5, 2026")
  // nova: Button size default, h-8.
  expect(getComputedStyle(trigger).height).toBe("32px")
  await userEvent.click(canvas.getByRole("button", { name: "Clear date" }))
  expect(trigger).toMatchTextContent("Pick a date")
  expect(trigger).toHaveAttribute("data-placeholder")
  expect(canvas.queryByRole("button", { name: "Clear date" })).toBeNull()
  // The clear button is gone, so focus lands on the trigger.
  expect(trigger).toHaveFocus()

  const popup = await openPicker(trigger)
  await userEvent.click(
    within(popup).getByRole("button", { name: dayName(12) })
  )
  await expectClosed()
  expect(trigger).toMatchTextContent("Nov 12, 2026")
  expect(trigger).not.toHaveAttribute("data-placeholder")
  expect(trigger).toHaveFocus()
  expect(canvas.getByRole("button", { name: "Clear date" })).toBeVisible()
})

test("Enter opens the popup on the selected day, the arrows move, Enter picks and Escape closes", async () => {
  const { canvas } = await render(
    <div className="w-64">
      <DatePicker
        aria-label="Due date"
        defaultValue={day(12)}
        calendar={{ defaultMonth: november }}
      />
    </div>
  )

  const trigger = canvas.getByRole("button", { name: /^Due date/ })
  await userEvent.tab()
  expect(trigger).toHaveFocus()
  await userEvent.keyboard("{Enter}")
  const popup = await screen.findByRole("dialog", { name: "Choose a date" })
  const selected = within(popup).getByRole("button", { name: dayName(12) })
  await waitFor(() => expect(selected).toHaveFocus())
  await userEvent.keyboard("{ArrowRight}{Enter}")
  await expectClosed()
  expect(trigger).toMatchTextContent("Nov 13, 2026")
  expect(trigger).toHaveFocus()
  await userEvent.keyboard("{Enter}")
  await shownPopup()
  await userEvent.keyboard("{Escape}")
  await expectClosed()
  expect(trigger).toMatchTextContent("Nov 13, 2026")
})

test("in range mode two clicks pick the start and the end over two months", async () => {
  const { canvas } = await render(
    <div className="w-72">
      <DatePicker
        mode="range"
        aria-label="Reporting period"
        defaultValue={{ from: day(3), to: day(6) }}
        calendar={{ defaultMonth: november }}
      />
    </div>
  )

  const trigger = canvas.getByRole("button", { name: /^Reporting period/ })
  expect(trigger).toMatchTextContent("Nov 3 – 6, 2026")
  await userEvent.click(canvas.getByRole("button", { name: "Clear date" }))
  expect(trigger).toMatchTextContent("Pick a date range")
  const popup = await openPicker(trigger)
  expect(within(popup).getAllByRole("grid")).toHaveLength(2)
  await userEvent.click(
    within(popup).getByRole("button", { name: dayName(10) })
  )
  expect(popup).toBeVisible()
  expect(trigger).toMatchTextContent("Nov 10, 2026 –")
  await userEvent.click(
    within(popup).getByRole("button", { name: dayName(14) })
  )
  await expectClosed()
  expect(trigger).toMatchTextContent("Nov 10 – 14, 2026")
  expect(trigger).toHaveFocus()
})

test("withTime adds a time field that a day enables, and a new day keeps the time", async () => {
  const { canvas } = await render(
    <div className="w-72">
      <DatePicker
        withTime
        aria-label="Appointment"
        defaultTime="10:00"
        defaultValue={day(5)}
        calendar={{ defaultMonth: november }}
      />
    </div>
  )

  const trigger = canvas.getByRole("button", { name: /^Appointment/ })
  await userEvent.click(canvas.getByRole("button", { name: "Clear date" }))
  const popup = await openPicker(trigger)
  const time = within(popup).getByLabelText<HTMLInputElement>("Time")
  // Without a day there is no time to set.
  expect(time).toBeDisabled()
  await userEvent.click(
    within(popup).getByRole("button", { name: dayName(12) })
  )
  expect(popup).toBeVisible()
  expect(time).toBeEnabled()
  expect(time).toHaveValue("10:00")
  expect(trigger).toMatchTextContent("Nov 12, 2026, 10:00 AM")
  fireEvent.change(time, { target: { value: "14:30" } })
  expect(trigger).toMatchTextContent("Nov 12, 2026, 2:30 PM")
  await userEvent.click(
    within(popup).getByRole("button", { name: dayName(13) })
  )
  expect(trigger).toMatchTextContent("Nov 13, 2026, 2:30 PM")
  await userEvent.click(within(popup).getByRole("button", { name: "Done" }))
  await expectClosed()
  expect(trigger).toHaveFocus()
})

test("clearing part of the time to type it again keeps it cleared, and leaving it unfinished shows the day's time again", async () => {
  const { canvas } = await render(
    <div className="w-72">
      <DatePicker
        withTime
        aria-label="Appointment"
        defaultValue={new Date(2026, 10, 12, 14, 30)}
        calendar={{ defaultMonth: november }}
      />
    </div>
  )
  const trigger = canvas.getByRole("button", { name: /^Appointment/ })
  const popup = await openPicker(trigger)
  const time = within(popup).getByLabelText<HTMLInputElement>("Time")
  expect(time).toHaveValue("14:30")
  // A browser reports "" while a part of the time is cleared.
  fireEvent.change(time, { target: { value: "" } })
  expect(time).toHaveValue("")
  expect(trigger).toMatchTextContent("Nov 12, 2026, 2:30 PM")
  fireEvent.change(time, { target: { value: "15:45" } })
  expect(trigger).toMatchTextContent("Nov 12, 2026, 3:45 PM")
  fireEvent.change(time, { target: { value: "" } })
  // React's onBlur listens for focusout, which @testing-library/dom's blur
  // does not fire, and the update it makes renders after the event.
  fireEvent.focusOut(time)
  await waitFor(() => expect(time).toHaveValue("15:45"))
})

function Form() {
  const [submitted, setSubmitted] = useState("")
  return (
    <form
      className="grid w-72 gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setSubmitted(
          [...data.entries()].map(([key, value]) => `${key}=${value}`).join(" ")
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
      <output>{submitted}</output>
    </form>
  )
}

// The 1st at midnight and the 30th at 23:59 are the edges the runner's zone
// moves to another date in UTC: east of UTC the first, west of it the second.
// A form that took the dates from toISOString() would submit another one in
// either zone.
test("a form submits the local dates under the picker's name, and nothing for a cleared one", async () => {
  const { canvas } = await render(<Form />)

  await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
  expect(canvas.getByRole("status")).toHaveTextContent(
    "period[from]=2026-11-01 period[to]=2026-11-30 issued=2026-11-09"
  )
  await userEvent.click(
    canvas.getAllByRole("button", { name: "Clear date" })[1]!
  )
  await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
  expect(canvas.getByRole("status")).toHaveTextContent(
    "period[from]=2026-11-01 period[to]=2026-11-30"
  )
  // The control: the hidden dates are the local ones, which the ISO ones
  // are not. In UTC the two agree and nothing tells them apart, so the test
  // must run off UTC.
  const edge = new Date(2026, 10, 30, 23, 59)
  expect(
    edge.getTimezoneOffset(),
    "run the browser tests in a zone other than UTC"
  ).not.toBe(0)
  expect(
    [day(1), edge].map((date) => date.toISOString().slice(0, 10))
  ).not.toEqual(["2026-11-01", "2026-11-30"])
})

function Connected() {
  const [invalid, setInvalid] = useState(false)
  return (
    <form className="grid w-64 gap-4">
      <Field name="start" invalid={invalid}>
        <FieldLabel htmlFor="connected-start">Start date</FieldLabel>
        <DatePicker
          id="connected-start"
          name="startDate"
          defaultValue={day(5)}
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
}

describe("with the console watched", () => {
  beforeEach(spyOnConsole)

  test("in a connected Field the label, description, error, invalid and disabled arrive by themselves", async () => {
    const { canvas } = await render(<Connected />)

    const trigger = await canvas.findByRole("button", { name: /^Start date/ })
    const label = canvas.getByText("Start date", { selector: "label" })
    expect(label).toHaveAttribute("for", trigger.id)
    await waitFor(() =>
      expect(trigger).toHaveAccessibleName("Start date Nov 5, 2026")
    )
    await waitFor(() =>
      expect(trigger).toHaveAccessibleDescription(
        "The first day the plan is billed."
      )
    )
    const end = canvas.getByRole("button", { name: /^End date/ })
    await waitFor(() => expect(end).toBeDisabled())
    expect(clearOf(end)).toBeNull()
    expect(clearOf(trigger)).not.toBeNull()

    // The picker's name alone is submitted. The disabled Field's date is not.
    const data = new FormData(trigger.closest("form")!)
    expect([...data.entries()]).toEqual([["startDate", "2026-11-05"]])

    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle invalid" })
    )
    await waitFor(() => expect(trigger).toHaveAttribute("aria-invalid", "true"))
    expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Choose a weekday."
    )
    expect(trigger).toHaveAccessibleDescription(
      "The first day the plan is billed. Choose a weekday."
    )
    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle invalid" })
    )
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
    await waitFor(() => expect(trigger).not.toHaveAttribute("aria-invalid"))
    expect(console.error).not.toHaveBeenCalled()
    expect(console.warn).not.toHaveBeenCalled()
  })

  test("a valued picker hydrates without a mismatch: its value shows after hydration, or in the server HTML when locale and timeZone are set", async () => {
    // Without locale and timeZone the server's text and the hidden date are
    // those of the server's zone and locale, so both wait for hydration.
    const single = serverRenderAndHydrate(
      <DatePicker name="due" defaultValue={new Date(2026, 11, 3)} />
    )
    const serverValue = new DOMParser()
      .parseFromString(single.html, "text/html")
      .querySelector("[data-slot=date-picker-value]")
    expect(serverValue).not.toBeNull()
    expect(serverValue).toBeEmptyDOMElement()
    expect(single.html).not.toContain("Pick a date")
    expect(single.html).not.toContain("2026-12-03")
    const trigger = single.container.querySelector<HTMLElement>(
      "[data-slot=date-picker-trigger]"
    )!
    await waitFor(() => expect(trigger).toMatchTextContent("Dec 3, 2026"))
    await waitFor(() =>
      expect(single.container.querySelector("input[name=due]")).toHaveValue(
        "2026-12-03"
      )
    )
    expect(single.onRecoverableError).not.toHaveBeenCalled()
    expect(console.error).not.toHaveBeenCalled()

    // With both, the server writes the text, with plain spaces where ICU
    // puts thin ones (Node's ICU does, a browser's may not).
    const range = serverRenderAndHydrate(
      <DatePicker
        mode="range"
        defaultValue={{
          from: new Date(2026, 11, 3),
          to: new Date(2026, 11, 5),
        }}
        locale="en-US"
        formatOptions={{ dateStyle: "medium", timeZone: "Asia/Bangkok" }}
      />
    )
    expect(range.html).toContain("Dec 3 – 5, 2026")
    expect(range.html).not.toMatch(/[\u2009\u202f]/)
    const rangeTrigger = range.container.querySelector<HTMLElement>(
      "[data-slot=date-picker-trigger]"
    )!
    expect(rangeTrigger).toMatchTextContent("Dec 3 – 5, 2026")
    expect(range.onRecoverableError).not.toHaveBeenCalled()
    expect(console.error).not.toHaveBeenCalled()
    // Hydrated: a click opens the popup, and the text stays.
    await userEvent.click(rangeTrigger)
    await shownPopup()
    expect(rangeTrigger).toMatchTextContent("Dec 3 – 5, 2026")
    expect(range.onRecoverableError).not.toHaveBeenCalled()
    expect(console.error).not.toHaveBeenCalled()
    await userEvent.keyboard("{Escape}")
    await expectClosed()
  })
})
