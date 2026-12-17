import { waitFor } from "@testing-library/dom"
import syntheticUserEvent from "@testing-library/user-event"
import { useState } from "react"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import { Button } from "@athene-x/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { TagInput } from "@athene-x/ui/components/tag-input"

import { box, render, settled, spyOnConsole } from "../internal/test"

// The main behaviour of the tag input: typing, pasting and the keyboard add
// and remove tags, validation refuses one, and a form submits them. Edge
// cases were cut with the owner's scope (recipe section I).
//
// `vitest/browser`'s userEvent drives the page with real events. Its paste
// takes no text, so a paste of text goes through Testing Library's
// user-event, which dispatches the paste event the input handles.

const rootsOf = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>("[data-slot=tag-input]"),
]
const tagsOf = (root: HTMLElement) =>
  [...root.querySelectorAll("[data-slot=tag-input-tag]")].map(
    (tag) => tag.textContent
  )
const announcer = (root: HTMLElement) =>
  root.querySelector("[data-slot=tag-input-announcer]")!

/** What a root shows for rest, focus and invalid: borders, ring and fill. */
function look(element: Element) {
  const style = getComputedStyle(element)
  return {
    borderTopColor: style.borderTopColor,
    borderBottomColor: style.borderBottomColor,
    boxShadow: style.boxShadow,
    backgroundColor: style.backgroundColor,
  }
}

function Form() {
  const [submitted, setSubmitted] = useState<string[] | null>(null)
  return (
    <form
      className="flex w-96 flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        setSubmitted(
          new FormData(event.currentTarget).getAll("labels").map(String)
        )
      }}
    >
      <TagInput aria-label="Labels" name="labels" defaultValue={["a"]} />
      <Button type="submit" className="self-start">
        Save
      </Button>
      {submitted && <p>Submitted: {submitted.join("|")}</p>}
    </form>
  )
}

describe("with the console watched", () => {
  beforeEach(spyOnConsole)

  test("typing, Enter, a comma, Backspace and the remove button add and remove tags", async () => {
    const args = { onValueChange: vi.fn() }
    const { canvas, container } = await render(
      <div className="w-96">
        <TagInput {...args} aria-label="Labels" placeholder="Add a label" />
      </div>
    )

    const input = canvas.getByRole("textbox", { name: "Labels" })
    const [field] = rootsOf(container)
    // nova: min-h-8.
    expect(box(field!).height).toBe(32)
    expect(input).toHaveAttribute("placeholder", "Add a label")

    await userEvent.type(input, "design{Enter}")
    expect(tagsOf(field!)).toEqual(["design"])
    expect(input).toHaveValue("")
    expect(input).not.toHaveAttribute("placeholder")
    expect(announcer(field!)).toHaveTextContent("Added design")
    expect(args.onValueChange).toHaveBeenLastCalledWith(["design"])

    await userEvent.type(input, " billing ,urgent,")
    expect(tagsOf(field!)).toEqual(["design", "billing", "urgent"])
    expect(input).toHaveValue("")

    await userEvent.keyboard("{Backspace}")
    expect(tagsOf(field!)).toEqual(["design", "billing"])
    expect(announcer(field!)).toHaveTextContent("Removed urgent")

    await userEvent.click(canvas.getByRole("button", { name: "Remove design" }))
    expect(tagsOf(field!)).toEqual(["billing"])
    await waitFor(() => expect(input).toHaveFocus())

    await userEvent.type(input, "later")
    await userEvent.tab()
    expect(tagsOf(field!)).toEqual(["billing", "later"])
    expect(console.warn).not.toHaveBeenCalled()
    expect(console.error).not.toHaveBeenCalled()
  })
})

const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// A plain Field has no ids of its own: the label names the input through
// `htmlFor` and `id`, and the description is read from the id the caller gave.
test("normalize and validate refuse an invalid or duplicate address and mark only the invalid state", async () => {
  const { canvas, container } = await render(
    <div className="w-96">
      <Field>
        <FieldLabel htmlFor="recipients">Recipients</FieldLabel>
        <TagInput
          id="recipients"
          defaultValue={["preeya@company.com"]}
          normalize={(tag) => tag.toLowerCase()}
          validate={(tag) => email.test(tag)}
        />
        <FieldDescription>Separate addresses with a comma.</FieldDescription>
      </Field>
    </div>
  )

  const input = canvas.getByRole("textbox", { name: "Recipients" })
  const [field] = rootsOf(container)
  await userEvent.click(input)
  await settled(field!)
  const focused = look(field!)

  await userEvent.type(input, "not-an-email{Enter}")
  expect(input).toHaveValue("not-an-email")
  expect(input).toHaveAttribute("aria-invalid", "true")
  await settled(field!)
  // Invalid, focused and with the same value shown before: only the invalid
  // state differs.
  expect(look(field!)).not.toEqual(focused)
  expect(announcer(field!)).toHaveTextContent("not-an-email isn't valid")
  await userEvent.clear(input)
  expect(input).not.toHaveAttribute("aria-invalid")
  await settled(field!)
  expect(look(field!)).toEqual(focused)

  await userEvent.type(input, "Somchai@Company.com{Enter}")
  expect(tagsOf(field!)).toEqual(["preeya@company.com", "somchai@company.com"])
  await userEvent.type(input, "PREEYA@company.com{Enter}")
  expect(input).toHaveValue("preeya@company.com")
  expect(announcer(field!)).toHaveTextContent(
    "preeya@company.com is already added"
  )
  await userEvent.clear(input)
})

test("a pasted list becomes tags up to the first refused one, which stays in the input", async () => {
  const { canvas, container } = await render(
    <div className="w-96">
      <TagInput aria-label="Recipients" validate={(tag) => email.test(tag)} />
    </div>
  )

  const input = canvas.getByRole("textbox", { name: "Recipients" })
  const [field] = rootsOf(container)
  await userEvent.click(input)
  await syntheticUserEvent.paste("a@x.com, b@y.com;\nc@z.com, broken, d@w.com")
  expect(tagsOf(field!)).toEqual(["a@x.com", "b@y.com", "c@z.com"])
  // The refused address and everything after it stay, so nothing is lost.
  expect(input).toHaveValue("broken, d@w.com")
  expect(announcer(field!).textContent).toMatch(/broken isn't valid/)
  await userEvent.clear(input)
  await syntheticUserEvent.paste("single")
  expect(input).toHaveValue("single")
  expect(tagsOf(field!)).toHaveLength(3)
})

test("a pasted list replaces the selected text and goes in at the caret", async () => {
  const { canvas, container } = await render(
    <div className="w-96">
      <TagInput aria-label="Labels" />
    </div>
  )

  const input = canvas.getByRole<HTMLInputElement>("textbox", {
    name: "Labels",
  })
  const [field] = rootsOf(container)
  await userEvent.click(input)
  await userEvent.keyboard("foo")
  input.setSelectionRange(0, 3)
  await syntheticUserEvent.paste("a, b")
  expect(tagsOf(field!)).toEqual(["a", "b"])
  expect(input).toHaveValue("")

  await userEvent.keyboard("cd")
  input.setSelectionRange(0, 0)
  await syntheticUserEvent.paste("x,")
  // "x," before "cd" makes "x,cd", as the browser's own paste would.
  expect(tagsOf(field!)).toEqual(["a", "b", "x", "cd"])
  expect(input).toHaveValue("")
})

test("arrow keys move between the remove buttons and the input, Delete and Backspace remove", async () => {
  const { canvas, container } = await render(
    <div className="w-96">
      <TagInput aria-label="Labels" defaultValue={["one", "two", "three"]} />
    </div>
  )

  const input = canvas.getByRole("textbox", { name: "Labels" })
  const [field] = rootsOf(container)
  await userEvent.click(input)
  await userEvent.keyboard("{ArrowLeft}")
  const three = canvas.getByRole("button", { name: "Remove three" })
  expect(three).toHaveFocus()
  await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}")
  expect(canvas.getByRole("button", { name: "Remove one" })).toHaveFocus()
  await userEvent.keyboard("{ArrowRight}{Delete}")
  expect(tagsOf(field!)).toEqual(["one", "three"])
  await waitFor(() => expect(three).toHaveFocus())
  await userEvent.keyboard("{Backspace}")
  expect(tagsOf(field!)).toEqual(["one"])
  await waitFor(() =>
    expect(canvas.getByRole("button", { name: "Remove one" })).toHaveFocus()
  )
  await userEvent.keyboard("{ArrowRight}")
  expect(input).toHaveFocus()
  await userEvent.tab({ shift: true })
  expect(input).not.toHaveFocus()
  expect(document.activeElement?.getAttribute("data-slot")).not.toBe(
    "tag-input-remove"
  )
})

test("the tags and the typed text are submitted under the input's name", async () => {
  const { canvas } = await render(<Form />)

  const input = canvas.getByRole("textbox", { name: "Labels" })
  await userEvent.type(input, "b{Enter}")
  expect(canvas.queryByText(/Submitted/)).toBeNull()
  await userEvent.type(input, "c")
  await userEvent.click(canvas.getByRole("button", { name: "Save" }))
  expect(await canvas.findByText("Submitted: a|b|c")).toBeVisible()
})
