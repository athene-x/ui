import { useState } from "react"
import { expect, test } from "vitest"
import { userEvent } from "vitest/browser"

import { Button } from "@athene-x/ui/components/button"
import { NumberField } from "@athene-x/ui/components/number-field"

import { box, render, settled } from "../internal/test"

// The main behaviour of the number field: the steppers, the keys and typing
// change the number within its bounds, in the caller's locale and format,
// and a form submits it. Edge cases the stories had were cut with the
// owner's scope (recipe section I).

const groupOf = (input: Element) =>
  input.closest<HTMLElement>('[data-slot="input-group"]')!

test("the steppers, an arrow key and typing change the number", async () => {
  const { canvas } = await render(
    <div className="w-56">
      <NumberField aria-label="Quantity" defaultValue={10} />
    </div>
  )

  const input = canvas.getByRole("textbox", { name: "Quantity" })
  const group = groupOf(input)
  const increase = canvas.getByRole("button", { name: "Increase" })
  const decrease = canvas.getByRole("button", { name: "Decrease" })
  expect(input).toHaveAttribute("inputmode", "numeric")
  expect(input).toHaveValue("10")
  expect(group.parentElement).toHaveAttribute("data-slot", "number-field")
  // nova: upstream's h-8 group and size-6 icon-xs buttons.
  expect(group.offsetHeight).toBe(32)
  expect(box(increase).width).toBe(24)
  // The steppers are for the pointer; the keyboard has the arrow keys.
  expect(increase).toHaveAttribute("tabindex", "-1")

  await userEvent.click(increase)
  expect(input).toHaveValue("11")
  await userEvent.click(decrease)
  await userEvent.click(decrease)
  expect(input).toHaveValue("9")
  await userEvent.click(input)
  await userEvent.keyboard("{ArrowUp}")
  expect(input).toHaveValue("10")
  await userEvent.clear(input)
  await userEvent.type(input, "42")
  await userEvent.tab()
  expect(input).toHaveValue("42")
})

test("min, max, step and largeStep bound the number, and a stepper at a bound is unavailable", async () => {
  const { canvas } = await render(
    <div className="w-56">
      <NumberField
        aria-label="Rating"
        defaultValue={8}
        min={0}
        max={10}
        step={2}
        largeStep={5}
      />
    </div>
  )

  const input = canvas.getByRole("textbox", { name: "Rating" })
  const increase = canvas.getByRole("button", { name: "Increase" })
  const decrease = canvas.getByRole("button", { name: "Decrease" })
  await userEvent.click(increase)
  expect(input).toHaveValue("10")
  expect(increase).toHaveAttribute("aria-disabled", "true")
  await settled(increase)
  expect(getComputedStyle(increase).opacity).toBe("0.5")
  await userEvent.click(input)
  await userEvent.keyboard("{Home}")
  expect(input).toHaveValue("0")
  expect(decrease).toHaveAttribute("aria-disabled", "true")
  expect(increase).toHaveAttribute("aria-disabled", "false")
  await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}")
  expect(input).toHaveValue("5")
  await userEvent.keyboard("{ArrowDown}")
  expect(input).toHaveValue("3")
  await userEvent.keyboard("{End}")
  expect(input).toHaveValue("10")
})

function Controlled() {
  const [amount, setAmount] = useState<number | null>(1250.5)
  return (
    <div className="grid w-64 gap-3">
      <NumberField
        aria-label="ยอดเงิน"
        value={amount}
        onValueChange={setAmount}
        locale="th"
        format={{ maximumFractionDigits: 2 }}
        step={0.5}
        incrementLabel="เพิ่ม"
        decrementLabel="ลด"
      />
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setAmount(2000)}>
          2,000
        </Button>
        <Button variant="outline" size="sm" onClick={() => setAmount(null)}>
          ล้าง
        </Button>
      </div>
      <output>{amount === null ? "ไม่มียอด" : `ยอด ${amount}`}</output>
    </div>
  )
}

test("a controlled field shows its number in the locale and format given, and reports the number", async () => {
  const { canvas } = await render(<Controlled />)

  const input = canvas.getByRole("textbox", { name: "ยอดเงิน" })
  const output = canvas.getByRole("status")
  expect(input).toHaveValue("1,250.5")
  await userEvent.click(canvas.getByRole("button", { name: "เพิ่ม" }))
  expect(input).toHaveValue("1,251")
  expect(output).toHaveTextContent("ยอด 1251")
  await userEvent.click(canvas.getByRole("button", { name: "2,000" }))
  expect(input).toHaveValue("2,000")
  await userEvent.click(canvas.getByRole("button", { name: "ล้าง" }))
  expect(input).toHaveValue("")
  expect(output).toHaveTextContent("ไม่มียอด")
  await userEvent.click(input)
  await userEvent.type(input, "99.25")
  await userEvent.tab()
  expect(input).toHaveValue("99.25")
  expect(output).toHaveTextContent("ยอด 99.25")
})

function Form() {
  const [submitted, setSubmitted] = useState("")
  return (
    <form
      className="grid w-56 gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setSubmitted(`seats=${data.getAll("seats").join(",")}`)
      }}
    >
      <NumberField name="seats" aria-label="Seats" defaultValue={4} />
      <Button type="submit" size="sm" className="justify-self-start">
        Submit
      </Button>
      <output>{submitted}</output>
    </form>
  )
}

test("the number is submitted once under the field's name", async () => {
  const { canvas } = await render(<Form />)

  await userEvent.click(canvas.getByRole("button", { name: "Increase" }))
  await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
  expect(canvas.getByRole("status")).toHaveTextContent("seats=5")
})
