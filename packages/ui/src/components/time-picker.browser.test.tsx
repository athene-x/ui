import { fireEvent } from "@testing-library/dom"
import { useState } from "react"
import { expect, test } from "vitest"
import { userEvent } from "vitest/browser"

import { Button } from "@athene-x/ui/components/button"
import { TimePicker } from "@athene-x/ui/components/time-picker"

import { render, settled } from "../internal/test"

// The main behaviour of the time picker: a native time input in an
// InputGroup, which a caller can control, limit and submit. Edge cases the
// stories had were cut with the owner's scope (recipe section I).

const groupOf = (input: Element) =>
  input.closest<HTMLElement>('[data-slot="input-group"]')!
const clockOf = (input: Element) => groupOf(input).querySelector("svg")!

test("a native time input in an input group, focused by a click on the clock", async () => {
  const { canvas } = await render(
    <div className="w-56">
      <TimePicker aria-label="Start time" defaultValue="09:30" />
    </div>
  )

  const input = canvas.getByLabelText<HTMLInputElement>("Start time")
  const group = groupOf(input)
  expect(input).toHaveAttribute("type", "time")
  expect(input).toHaveValue("09:30")
  expect(group.parentElement).toHaveAttribute("data-slot", "time-picker")
  // nova: upstream's h-8 group.
  expect(group.offsetHeight).toBe(32)
  expect(clockOf(input)).toHaveAttribute("aria-hidden", "true")
  const resting = getComputedStyle(group).boxShadow
  await userEvent.tab()
  expect(input).toHaveFocus()
  await settled(group)
  expect(getComputedStyle(group).boxShadow).not.toBe(resting)
  input.blur()
  await userEvent.click(clockOf(input))
  expect(input).toHaveFocus()
})

function Controlled() {
  const [time, setTime] = useState("08:00")
  return (
    <div className="grid w-56 gap-3">
      <TimePicker
        aria-label="Reminder"
        value={time}
        onValueChange={setTime}
        step={15}
      />
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setTime("17:45")}>
          End of day
        </Button>
        <Button variant="outline" size="sm" onClick={() => setTime("")}>
          Clear
        </Button>
      </div>
      <output>{time ? `Reminder at ${time}` : "No reminder"}</output>
    </div>
  )
}

test("a controlled picker follows its value and reports an edit", async () => {
  const { canvas } = await render(<Controlled />)

  const input = canvas.getByLabelText<HTMLInputElement>("Reminder")
  const output = canvas.getByRole("status")
  // `step` is in minutes; the input's is in seconds.
  expect(input).toHaveAttribute("step", "900")
  expect(output).toHaveTextContent("Reminder at 08:00")
  await userEvent.click(canvas.getByRole("button", { name: "End of day" }))
  expect(input).toHaveValue("17:45")
  fireEvent.change(input, { target: { value: "10:30" } })
  expect(input).toHaveValue("10:30")
  expect(output).toHaveTextContent("Reminder at 10:30")
  await userEvent.click(canvas.getByRole("button", { name: "Clear" }))
  expect(input).toHaveValue("")
  expect(output).toHaveTextContent("No reminder")
})

test("min, max and step limit the time as the browser checks it", async () => {
  const { canvas } = await render(
    <form className="w-56" noValidate>
      <TimePicker
        aria-label="Delivery slot"
        min="09:00"
        max="17:00"
        step={30}
        defaultValue="09:15"
      />
    </form>
  )

  const input = canvas.getByLabelText<HTMLInputElement>("Delivery slot")
  expect(input).toHaveAttribute("min", "09:00")
  expect(input).toHaveAttribute("max", "17:00")
  expect(input.validity.stepMismatch).toBe(true)
  fireEvent.change(input, { target: { value: "08:00" } })
  expect(input.validity.rangeUnderflow).toBe(true)
  fireEvent.change(input, { target: { value: "09:30" } })
  expect(input.validity.valid).toBe(true)
})

function Hours() {
  const [submitted, setSubmitted] = useState("")
  return (
    <form
      className="grid w-56 gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setSubmitted(`opens=${data.get("opens")} closes=${data.get("closes")}`)
      }}
    >
      <TimePicker name="opens" aria-label="Opens" defaultValue="08:30" />
      <TimePicker name="closes" aria-label="Closes" defaultValue="18:00" />
      <Button type="submit" size="sm" className="justify-self-start">
        Save hours
      </Button>
      <output>{submitted}</output>
    </form>
  )
}

test("each time is submitted under its picker's name", async () => {
  const { canvas } = await render(<Hours />)

  fireEvent.change(canvas.getByLabelText("Closes"), {
    target: { value: "17:00" },
  })
  await userEvent.click(canvas.getByRole("button", { name: "Save hours" }))
  expect(canvas.getByRole("status")).toHaveTextContent(
    "opens=08:30 closes=17:00"
  )
})
