import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Checkbox } from "@athene-x/ui/components/checkbox"
import { CheckboxGroup } from "@athene-x/ui/components/checkbox-group"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@athene-x/ui/components/field"
import { RadioGroup, RadioGroupItem } from "@athene-x/ui/components/radio-group"

import { inDark, referencePlay } from "../internal/story"

const meta = {
  title: "Components/CheckboxGroup",
  component: CheckboxGroup,
} satisfies Meta<typeof CheckboxGroup>

export default meta
type Story = StoryObj<typeof meta>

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

export const InFieldSet: Story = {
  render: function Example() {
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
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Notify by" })
    await expect(group).toHaveAttribute("data-slot", "field-set")
    const email = canvas.getByRole("checkbox", { name: "Email" })
    const sms = canvas.getByRole("checkbox", { name: "SMS" })
    await expect(email).toBeChecked()
    await userEvent.click(canvas.getByText("SMS"))
    await expect(sms).toBeChecked()
    await expect(canvas.getByLabelText("Selected")).toHaveTextContent(
      "email,sms"
    )
    await userEvent.click(email)
    await expect(canvas.getByLabelText("Selected")).toHaveTextContent("sms")
  }),
}

export const Invalid: Story = {
  render: function Example() {
    const [value, setValue] = useState<string[]>([])
    const invalid = value.length === 0
    return (
      <Field invalid={invalid} className="w-64">
        <FieldSet
          render={<CheckboxGroup value={value} onValueChange={setValue} />}
        >
          <FieldLegend variant="label">Notify by</FieldLegend>
          <ChannelItems />
        </FieldSet>
        <FieldDescription>Pick every channel to use.</FieldDescription>
        <FieldError
          errors={invalid ? [{ message: "Pick at least one channel." }] : []}
        />
      </Field>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const email = canvas.getByRole("checkbox", { name: "Email" })
    await expect(email).toHaveAttribute("aria-invalid", "true")
    await expect(email).toHaveAccessibleDescription(/Pick at least one/)
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Pick at least one channel."
    )
    await userEvent.click(email)
    await expect(email).not.toHaveAttribute("aria-invalid")
    // Base UI keeps the error through its exit transition (data-ending-style)
    // and removes it after, a frame later at the least.
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
    await expect(email).toHaveAccessibleDescription(
      "Pick every channel to use."
    )
  }),
}

export const HorizontalAndDisabled: Story = {
  render: () => (
    <Field name="channels" className="w-80">
      <FieldSet>
        <FieldLegend variant="label" id="notify-row">
          Notify by
        </FieldLegend>
        <CheckboxGroup
          aria-labelledby="notify-row"
          orientation="horizontal"
          defaultValue={["sms"]}
          disabled
        >
          <ChannelItems />
        </CheckboxGroup>
      </FieldSet>
    </Field>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const group = canvasElement.querySelector<HTMLElement>(
      '[data-slot="checkbox-group"]'
    )!
    await expect(group).toHaveAccessibleName("Notify by")
    const { display, flexDirection, flexWrap } = getComputedStyle(group)
    await expect([display, flexDirection, flexWrap]).toEqual([
      "flex",
      "row",
      "wrap",
    ])
    // orientation is a class, not an attribute. data-slot is in the same
    // list, so the list is read from the group itself.
    const names = group.getAttributeNames()
    await expect(names).toContain("data-slot")
    await expect(names).not.toContain("data-orientation")
    await expect(names).not.toContain("orientation")
    const boxes = canvas.getAllByRole("checkbox")
    await expect(boxes).toHaveLength(3)
    for (const box of boxes) {
      await expect(box).toHaveAttribute("aria-disabled", "true")
      await expect(box.getBoundingClientRect().top).toBe(
        boxes[0]!.getBoundingClientRect().top
      )
    }
    await expect(canvas.getByRole("checkbox", { name: "SMS" })).toBeChecked()
  }),
}

// A group rendered as the FieldSet takes the set's column layout, so
// `horizontal` makes no row there (README, Components we add).
export const InDisabledFieldSet: Story = {
  render: () => (
    <Field name="channels" className="w-80">
      <FieldSet
        disabled
        render={
          <CheckboxGroup orientation="horizontal" defaultValue={["sms"]} />
        }
      >
        <FieldLegend variant="label">Notify by</FieldLegend>
        <ChannelItems />
      </FieldSet>
    </Field>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Notify by" })
    await expect(getComputedStyle(group).display).toBe("flex")
    await expect(getComputedStyle(group).flexDirection).toBe("column")
    for (const { label } of channels) {
      await expect(
        canvas.getByRole("checkbox", { name: label })
      ).toHaveAttribute("aria-disabled", "true")
    }
    await expect(canvas.getByRole("checkbox", { name: "SMS" })).toBeChecked()
  }),
}

const onValueChange = fn()
const allChannels = channels.map((channel) => channel.value)

export const SelectAll: Story = {
  beforeEach: () => onValueChange.mockClear(),
  render: function Example() {
    const [value, setValue] = useState<string[]>(["email"])
    return (
      <Field name="channels" className="w-64">
        <CheckboxGroup
          aria-label="Channels"
          allValues={allChannels}
          value={value}
          onValueChange={(next) => {
            onValueChange(next)
            setValue(next)
          }}
        >
          <FieldItem>
            <Checkbox parent />
            <FieldLabel>All channels</FieldLabel>
          </FieldItem>
          <ChannelItems />
        </CheckboxGroup>
      </Field>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Channels" })
    await expect(group).toHaveAttribute("data-slot", "checkbox-group")
    await expect(group.getAttributeNames()).toContain("data-slot")
    await expect(group.getAttributeNames()).not.toContain("data-orientation")
    await expect(getComputedStyle(group).display).toBe("grid")

    const all = canvas.getByRole("checkbox", { name: "All channels" })
    const line = canvas.getByRole("checkbox", { name: "LINE" })
    await expect(all).toBePartiallyChecked()
    // The indeterminate parent shows Checkbox's minus, not the check.
    await expect(all.querySelector("svg.tabler-icon-minus")).not.toBeNull()

    await userEvent.click(all)
    await expect(onValueChange.mock.lastCall![0]).toEqual(allChannels)
    await expect(all).toBeChecked()
    await expect(line).toBeChecked()
    await expect(all.querySelector("svg.tabler-icon-minus")).toBeNull()

    await userEvent.click(line)
    await expect(onValueChange.mock.lastCall![0]).toEqual(["email", "sms"])
    await expect(all).toBePartiallyChecked()

    await userEvent.tab({ shift: true })
    await userEvent.tab({ shift: true })
    await userEvent.tab({ shift: true })
    await expect(all).toHaveFocus()
    await userEvent.keyboard(" ")
    await userEvent.keyboard(" ")
    await expect(onValueChange.mock.lastCall![0]).toEqual([])
    await expect(all).not.toBeChecked()
    await expect(all).not.toBePartiallyChecked()
  }),
}

// Runs in every style: the gaps and the display are RadioGroup's.
export const CheckboxGroupFollowsStyle: Story = {
  render: () => (
    <div className="grid w-80 gap-4">
      {(["vertical", "horizontal"] as const).map((orientation) => (
        <div key={orientation} className="grid gap-4">
          <CheckboxGroup
            aria-label={`checkboxes ${orientation}`}
            orientation={orientation}
          >
            <Checkbox value="a" aria-label={`${orientation} a`} />
            <Checkbox value="b" aria-label={`${orientation} b`} />
          </CheckboxGroup>
          <RadioGroup
            aria-label={`radios ${orientation}`}
            orientation={orientation}
          >
            <RadioGroupItem value="a" aria-label={`${orientation} c`} />
            <RadioGroupItem value="b" aria-label={`${orientation} d`} />
          </RadioGroup>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const orientation of ["vertical", "horizontal"]) {
      const ours = getComputedStyle(
        canvas.getByRole("group", { name: `checkboxes ${orientation}` })
      )
      const radios = getComputedStyle(
        canvas.getByRole("radiogroup", { name: `radios ${orientation}` })
      )
      // Guards against two groups that both got no rule.
      await expect(radios.rowGap, orientation).not.toBe("normal")
      await expect(ours.rowGap, orientation).toBe(radios.rowGap)
      await expect(ours.columnGap, orientation).toBe(radios.columnGap)
      await expect(ours.display, orientation).toBe(
        orientation === "vertical" ? "grid" : "flex"
      )
    }
  },
}

// Runs in every style: a caller's class wins over our rule and over the
// component's own classes. Each case has a group without classes, to show
// that there is something to win over.
export const CheckboxGroupClassNameWins: Story = {
  render: () => (
    <div className="grid w-64 justify-items-start gap-4">
      {(
        [
          ["vertical", ""],
          ["vertical", "flex w-40 gap-8"],
          ["horizontal", ""],
          ["horizontal", "grid w-40 gap-8"],
        ] as const
      ).map(([orientation, className]) => {
        const name = `${orientation} ${className ? "own" : "default"}`
        return (
          <CheckboxGroup
            key={name}
            aria-label={name}
            orientation={orientation}
            className={className}
          >
            <Checkbox value="a" aria-label={`${name} a`} />
          </CheckboxGroup>
        )
      })}
    </div>
  ),
  play: async ({ canvas }) => {
    const style = (name: string) =>
      getComputedStyle(canvas.getByRole("group", { name }))
    for (const [orientation, display, own] of [
      ["vertical", "grid", "flex"],
      ["horizontal", "flex", "grid"],
    ] as const) {
      const plain = style(`${orientation} default`)
      await expect(plain.display, orientation).toBe(display)
      await expect(plain.width, orientation).toBe("256px")
      await expect(plain.rowGap, orientation).not.toBe("normal")
      await expect(plain.rowGap, orientation).not.toBe("32px")
      const mine = style(`${orientation} own`)
      await expect(mine.display, orientation).toBe(own)
      await expect(mine.width, orientation).toBe("160px")
      await expect(mine.rowGap, orientation).toBe("32px")
      await expect(mine.columnGap, orientation).toBe("32px")
    }
  },
}

// Runs in every style: a CheckboxGroup inside a plain FieldSet gets upstream's
// `has-[>[data-slot=checkbox-group]]:gap-3`, as a RadioGroup does.
export const InFieldSetGap: Story = {
  render: () => (
    <div className="grid w-64 gap-4">
      <FieldSet data-testid="checkboxes">
        <FieldLegend>Checkboxes</FieldLegend>
        <CheckboxGroup aria-label="Channels">
          <Checkbox value="a" aria-label="Email" />
        </CheckboxGroup>
      </FieldSet>
      <FieldSet data-testid="radios">
        <FieldLegend>Radios</FieldLegend>
        <RadioGroup aria-label="Priority">
          <RadioGroupItem value="a" aria-label="Low" />
        </RadioGroup>
      </FieldSet>
      <FieldSet data-testid="bare">
        <FieldLegend>Neither</FieldLegend>
        <div>Text</div>
      </FieldSet>
    </div>
  ),
  play: async ({ canvas }) => {
    const gap = (id: string) => getComputedStyle(canvas.getByTestId(id)).rowGap
    await expect(gap("checkboxes")).toBe("12px")
    await expect(gap("checkboxes")).toBe(gap("radios"))
    // The set's own gap is another one in every style.
    await expect(gap("bare")).not.toBe("12px")
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-80 gap-4">
      {(["vertical", "horizontal"] as const).map((orientation) => (
        <Field key={orientation} name={orientation}>
          <CheckboxGroup
            aria-label={orientation}
            orientation={orientation}
            defaultValue={["checked"]}
          >
            {["unchecked", "checked", "disabled", "invalid"].map((state) => (
              <FieldItem key={state}>
                <Checkbox
                  value={state}
                  disabled={state === "disabled"}
                  aria-invalid={state === "invalid" || undefined}
                />
                <FieldLabel>{state}</FieldLabel>
              </FieldItem>
            ))}
          </CheckboxGroup>
        </Field>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
