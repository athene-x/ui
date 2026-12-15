import syntheticUserEvent from "@testing-library/user-event"
import { useState } from "react"
import { expect, test } from "vitest"
import { userEvent } from "vitest/browser"

import { Button } from "@athene-x/ui/components/button"
import { MaskedInput } from "@athene-x/ui/components/masked-input"
import { masks, unmask } from "@athene-x/ui/lib/mask"

import { render } from "../internal/test"

// The main behaviour of the masked input: typing, editing and pasting follow
// the mask, the caller gets the raw value, and a form submits the masked
// one. Edge cases the stories had were cut with the owner's scope (recipe
// section I).
//
// `vitest/browser`'s userEvent drives the page with real events. Its paste
// takes no text, so a paste of text goes through Testing Library's
// user-event, which dispatches the paste event the input handles.

test("typed digits take each preset's shape", async () => {
  const { canvas } = await render(
    <div className="grid w-64 gap-3">
      <MaskedInput mask={masks.thaiMobile} type="tel" aria-label="Mobile" />
      <MaskedInput mask={masks.thaiLandline} type="tel" aria-label="Landline" />
      <MaskedInput mask={masks.thaiId} aria-label="National ID" />
      <MaskedInput mask={masks.card} aria-label="Card" />
    </div>
  )

  const mobile = canvas.getByRole("textbox", { name: "Mobile" })
  expect(mobile).toHaveAttribute("type", "tel")
  expect(mobile).toHaveAttribute("inputmode", "numeric")
  expect(mobile).toHaveAttribute("placeholder", "000-000-0000")
  await userEvent.type(mobile, "0812345678")
  expect(mobile).toHaveValue("081-234-5678")

  const landline = canvas.getByRole("textbox", { name: "Landline" })
  await userEvent.type(landline, "021234567")
  expect(landline).toHaveValue("02-123-4567")

  const id = canvas.getByRole("textbox", { name: "National ID" })
  await userEvent.type(id, "1103700000003")
  expect(id).toHaveValue("1-1037-00000-00-3")

  const card = canvas.getByRole("textbox", { name: "Card" })
  await userEvent.type(card, "4242424242424242")
  expect(card).toHaveValue("4242 4242 4242 4242")
  expect(card).toHaveAttribute("data-complete")
})

test("Backspace, Delete and typing in the middle skip the literals and keep the caret in place", async () => {
  const { canvas } = await render(
    <div className="w-64">
      <MaskedInput
        mask={masks.thaiMobile}
        aria-label="Mobile"
        defaultValue="0812345678"
      />
    </div>
  )

  const input = canvas.getByRole<HTMLInputElement>("textbox", {
    name: "Mobile",
  })
  await userEvent.click(input)

  input.setSelectionRange(4, 4)
  await userEvent.keyboard("{Backspace}")
  expect(input).toHaveValue("082-345-678")
  expect(input.selectionStart).toBe(2)

  input.setSelectionRange(3, 3)
  await userEvent.keyboard("{Delete}")
  expect(input).toHaveValue("082-456-78")
  expect(input.selectionStart).toBe(3)

  input.setSelectionRange(2, 2)
  await userEvent.keyboard("1")
  expect(input).toHaveValue("081-245-678")
  expect(input.selectionStart).toBe(3)

  // A letter has no place in a digit slot.
  await userEvent.keyboard("x")
  expect(input).toHaveValue("081-245-678")
})

test("a pasted number loses its spaces, extra digits and Thai numerals", async () => {
  const { canvas } = await render(
    <div className="grid w-64 gap-3">
      <MaskedInput mask={masks.thaiMobile} aria-label="Spaced" />
      <MaskedInput mask={masks.thaiMobile} aria-label="Too long" />
      <MaskedInput mask={masks.thaiId} aria-label="Thai numerals" />
    </div>
  )

  const spaced = canvas.getByRole("textbox", { name: "Spaced" })
  await userEvent.click(spaced)
  await syntheticUserEvent.paste("081 234 5678")
  expect(spaced).toHaveValue("081-234-5678")

  const long = canvas.getByRole("textbox", { name: "Too long" })
  await userEvent.click(long)
  await syntheticUserEvent.paste("+081-234-5678-99")
  expect(long).toHaveValue("081-234-5678")

  const thai = canvas.getByRole("textbox", { name: "Thai numerals" })
  await userEvent.click(thai)
  await syntheticUserEvent.paste("๑๑๐๓๗๐๐๐๐๐๐๐๓")
  expect(thai).toHaveValue("1-1037-00000-00-3")
})

function Controlled() {
  const [phone, setPhone] = useState("08")
  const [complete, setComplete] = useState(false)
  return (
    <div className="grid w-64 gap-2">
      <MaskedInput
        mask={masks.thaiMobile}
        type="tel"
        aria-label="Mobile"
        value={phone}
        onValueChange={(value, details) => {
          setPhone(value)
          setComplete(details.complete)
        }}
      />
      <output>
        {phone} {complete ? "complete" : "incomplete"}
      </output>
      <Button size="sm" variant="outline" onClick={() => setPhone("")}>
        Clear
      </Button>
    </div>
  )
}

test("a controlled input gives the raw digits and whether the mask is complete", async () => {
  const { canvas } = await render(<Controlled />)

  const input = canvas.getByRole("textbox", { name: "Mobile" })
  const output = canvas.getByRole("status")
  expect(input).toHaveValue("08")
  await userEvent.type(input, "12345678")
  expect(input).toHaveValue("081-234-5678")
  expect(output).toHaveTextContent("0812345678 complete")
  await userEvent.keyboard("{Backspace}")
  expect(output).toHaveTextContent("081234567 incomplete")
  await userEvent.click(canvas.getByRole("button", { name: "Clear" }))
  expect(input).toHaveValue("")
})

function Form() {
  const [submitted, setSubmitted] = useState("")
  return (
    <form
      className="grid w-64 gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        const phone = String(new FormData(event.currentTarget).get("phone"))
        setSubmitted(`${phone} → ${unmask(masks.thaiMobile, phone)}`)
      }}
    >
      <MaskedInput
        mask={masks.thaiMobile}
        name="phone"
        type="tel"
        aria-label="Mobile"
        defaultValue="0812345678"
      />
      <Button type="submit" size="sm" className="justify-self-start">
        Submit
      </Button>
      <output>{submitted}</output>
    </form>
  )
}

test("a form submits the masked value, which unmask turns back into digits", async () => {
  const { canvas } = await render(<Form />)

  await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
  expect(canvas.getByRole("status")).toHaveTextContent(
    "081-234-5678 → 0812345678"
  )
})
