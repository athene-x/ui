import { useState } from "react"
import { expect, test } from "vitest"
import { userEvent } from "vitest/browser"

import { Checkbox } from "@athene-x/ui/components/checkbox"
import { CheckboxGroup } from "@athene-x/ui/components/checkbox-group"
import { SelectAll } from "@athene-x/ui/components/checkbox-group.examples"
import {
  Field,
  FieldItem,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@athene-x/ui/components/field"

import { render } from "../internal/test"

// The main behaviour of the checkbox group: its checkboxes share one array
// value, a parent checkbox selects them all, and `horizontal` lays them in a
// row. Edge cases the stories had were cut with the owner's scope (recipe
// section I).

const channels = [
  { value: "email", label: "Email" },
  { value: "sms", label: "SMS" },
  { value: "line", label: "LINE" },
]

function ChannelItems() {
  return channels.map((channel) => (
    <FieldItem key={channel.value}>
      <Checkbox value={channel.value} />
      <FieldLabel>{channel.label}</FieldLabel>
    </FieldItem>
  ))
}

function InFieldSet() {
  const [value, setValue] = useState<string[]>(["email"])
  return (
    <Field name="channels" className="w-64">
      <FieldSet
        render={<CheckboxGroup value={value} onValueChange={setValue} />}
      >
        <FieldLegend variant="label">Notify by</FieldLegend>
        <ChannelItems />
      </FieldSet>
      <output aria-label="Selected">{value.join(",")}</output>
    </Field>
  )
}

test("rendered as a FieldSet, its checkboxes share one value named by the legend", async () => {
  const { canvas } = await render(<InFieldSet />)

  const group = canvas.getByRole("group", { name: "Notify by" })
  expect(group).toHaveAttribute("data-slot", "field-set")
  const email = canvas.getByRole("checkbox", { name: "Email" })
  const sms = canvas.getByRole("checkbox", { name: "SMS" })
  expect(email).toBeChecked()
  await userEvent.click(canvas.getByText("SMS"))
  expect(sms).toBeChecked()
  expect(canvas.getByLabelText("Selected")).toHaveTextContent("email,sms")
  await userEvent.click(email)
  expect(canvas.getByLabelText("Selected")).toHaveTextContent("sms")
})

test("a parent checkbox selects every value, and shows a partial selection", async () => {
  const { canvas } = await render(<SelectAll />)

  const all = canvas.getByRole("checkbox", { name: "All channels" })
  const boxes = channels.map(({ label }) =>
    canvas.getByRole("checkbox", { name: label })
  )
  const checked = () =>
    boxes.filter((box) => box.getAttribute("aria-checked") === "true").length
  expect(all).toBePartiallyChecked()
  expect(checked()).toBe(1)

  await userEvent.click(all)
  expect(all).toBeChecked()
  expect(checked()).toBe(3)

  await userEvent.click(boxes[2]!)
  expect(checked()).toBe(2)
  expect(all).toBePartiallyChecked()

  await userEvent.click(all)
  await userEvent.click(all)
  expect(checked()).toBe(0)
  expect(all).not.toBeChecked()
  expect(all).not.toBePartiallyChecked()
})

test("horizontal lays the checkboxes in a row that wraps, without a data-orientation", async () => {
  const { container } = await render(
    <div className="grid w-80 gap-4">
      {(["vertical", "horizontal"] as const).map((orientation) => (
        <CheckboxGroup
          key={orientation}
          aria-label={orientation}
          orientation={orientation}
        >
          <Checkbox value="a" aria-label={`${orientation} a`} />
          <Checkbox value="b" aria-label={`${orientation} b`} />
        </CheckboxGroup>
      ))}
    </div>
  )

  const [vertical, horizontal] = container.querySelectorAll<HTMLElement>(
    '[data-slot="checkbox-group"]'
  )
  const layout = (group: HTMLElement) => {
    const { display, flexWrap } = getComputedStyle(group)
    const boxes = [...group.querySelectorAll('[role="checkbox"]')]
    return {
      display,
      flexWrap,
      oneRow: boxes.every(
        (item) =>
          item.getBoundingClientRect().top ===
          boxes[0]!.getBoundingClientRect().top
      ),
    }
  }
  expect(layout(horizontal!)).toEqual({
    display: "flex",
    flexWrap: "wrap",
    oneRow: true,
  })
  // The control: the vertical group stacks them.
  expect(layout(vertical!)).toMatchObject({ display: "grid", oneRow: false })
  expect(horizontal!.getAttributeNames()).toContain("data-slot")
  expect(horizontal!.getAttributeNames()).not.toContain("data-orientation")
})
