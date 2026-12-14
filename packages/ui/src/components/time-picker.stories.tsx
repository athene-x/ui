import type { Meta, StoryObj } from "@storybook/react-vite"
import { Fragment, useState } from "react"
import { expect, fireEvent, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@athene-x/ui/components/input-group"
import { TimePicker } from "@athene-x/ui/components/time-picker"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import { inDark, referencePlay, silenceWarnings } from "../internal/story"

const meta = {
  title: "Components/TimePicker",
  component: TimePicker,
} satisfies Meta<typeof TimePicker>
export default meta
type Story = StoryObj<typeof meta>

type Queries = { getByLabelText: (name: string | RegExp) => HTMLElement }

function timeInput(canvas: Queries, name: string | RegExp) {
  return canvas.getByLabelText(name) as HTMLInputElement
}

const groupOf = (input: Element) =>
  input.closest<HTMLElement>('[data-slot="input-group"]')!
const rootOf = (input: Element) =>
  input.closest<HTMLElement>('[data-slot="time-picker"]')!
const clockOf = (input: Element) => groupOf(input).querySelector("svg")!
const box = (element: Element) => element.getBoundingClientRect()

/** Waits for the transitions running on `element`, so that colours are final. */
async function settled(element: Element) {
  await Promise.all(element.getAnimations().map((motion) => motion.finished))
}

export const Basic: Story = {
  render: () => (
    <div className="w-56">
      <TimePicker aria-label="Start time" defaultValue="09:30" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = timeInput(canvas, "Start time")
    const group = groupOf(input)
    await expect(input).toHaveAttribute("type", "time")
    await expect(input).toHaveValue("09:30")
    // M5: the root's slot is ours, the control keeps InputGroup's.
    await expect(input).toHaveAttribute("data-slot", "input-group-control")
    await expect(group.parentElement).toHaveAttribute(
      "data-slot",
      "time-picker"
    )
    await expect(rootOf(input)).not.toHaveAttribute("data-size")
    // nova: upstream's h-8 group.
    await expect(group.offsetHeight).toBe(32)
    await expect(clockOf(input)).toHaveAttribute("aria-hidden", "true")
    await expect(getComputedStyle(input).fontVariantNumeric).toBe(
      "tabular-nums"
    )
    const resting = getComputedStyle(group).boxShadow
    await userEvent.tab()
    await expect(input).toHaveFocus()
    await settled(group)
    await expect(getComputedStyle(group).boxShadow).not.toBe(resting)
    input.blur()
    await userEvent.click(clockOf(input))
    await expect(input).toHaveFocus()
  }),
}

export const Controlled: Story = {
  render: function Example() {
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
        <output className="text-sm text-muted-foreground">
          {time ? `Reminder at ${time}` : "No reminder"}
        </output>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = timeInput(canvas, "Reminder")
    const output = canvas.getByRole("status")
    await expect(input).toHaveAttribute("step", "900")
    await expect(output).toHaveTextContent("Reminder at 08:00")
    await userEvent.click(canvas.getByRole("button", { name: "End of day" }))
    await expect(input).toHaveValue("17:45")
    await expect(output).toHaveTextContent("Reminder at 17:45")
    await fireEvent.change(input, { target: { value: "10:30" } })
    await expect(input).toHaveValue("10:30")
    await expect(output).toHaveTextContent("Reminder at 10:30")
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }))
    await expect(input).toHaveValue("")
    await expect(output).toHaveTextContent("No reminder")
  }),
}

export const Sizes: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <TimePicker aria-label="Default" defaultValue="08:00" />
      <TimePicker controlSize="lg" aria-label="Large" defaultValue="08:00" />
      <TimePicker size={8} aria-label="Characters" defaultValue="08:00" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    // nova: upstream's h-8, and `lg` is cn-input-group-size-lg's h-9.
    const heights = { Default: 32, Large: 36 }
    for (const [name, height] of Object.entries(heights)) {
      const input = timeInput(canvas, name)
      const group = box(groupOf(input))
      const icon = box(clockOf(input))
      await expect(group.height).toBe(height)
      await expect(icon.left).toBeGreaterThan(group.left)
      await expect(icon.right).toBeLessThanOrEqual(box(input).left)
      await expect(Math.round(icon.top + icon.height / 2)).toBe(
        Math.round(group.top + group.height / 2)
      )
      await expect(input).not.toHaveAttribute("size")
      await expect(groupOf(input)).not.toHaveAttribute("data-size")
    }
    // The HTML `size` attribute is still the caller's to pass.
    await expect(timeInput(canvas, "Characters")).toHaveAttribute("size", "8")
  }),
}

export const Limits: Story = {
  render: () => (
    <form className="w-56" noValidate>
      <TimePicker
        aria-label="Delivery slot"
        min="09:00"
        max="17:00"
        step={30}
        defaultValue="09:15"
      />
    </form>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = timeInput(canvas, "Delivery slot")
    await expect(input).toHaveAttribute("min", "09:00")
    await expect(input).toHaveAttribute("max", "17:00")
    await expect(input.validity.stepMismatch).toBe(true)
    await fireEvent.change(input, { target: { value: "08:00" } })
    await expect(input).toHaveValue("08:00")
    await expect(input.validity.rangeUnderflow).toBe(true)
    await fireEvent.change(input, { target: { value: "09:30" } })
    await expect(input).toHaveValue("09:30")
    await expect(input.validity.valid).toBe(true)
  }),
}

export const InField: Story = {
  render: function Example() {
    const [time, setTime] = useState("")
    const missing = time === ""
    return (
      <Field className="w-64" invalid={missing}>
        <FieldLabel>เวลานัดหมาย</FieldLabel>
        <TimePicker value={time} onValueChange={setTime} />
        <FieldDescription>เวลาตามเขตเวลาของสาขา</FieldDescription>
        <FieldError
          match={missing}
          errors={missing ? [{ message: "กรุณาเลือกเวลา" }] : []}
        />
      </Field>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = timeInput(canvas, "เวลานัดหมาย")
    const group = groupOf(input)
    await expect(input).toHaveAccessibleDescription(/เขตเวลา/)
    await expect(input).toHaveAttribute("aria-invalid", "true")
    await settled(group)
    const invalidBorder = getComputedStyle(group).borderBottomColor
    await expect(canvas.getByRole("alert")).toHaveTextContent("กรุณาเลือกเวลา")
    await userEvent.click(canvas.getByText("เวลานัดหมาย"))
    await expect(input).toHaveFocus()
    await fireEvent.change(input, { target: { value: "14:00" } })
    await expect(input).toHaveValue("14:00")
    await expect(input).not.toHaveAttribute("aria-invalid")
    await settled(group)
    await expect(getComputedStyle(group).borderBottomColor).not.toBe(
      invalidBorder
    )
    // A connected Field (`invalid` is Base UI's): its error stays through its
    // exit transition (data-ending-style) and leaves a frame later at least.
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
  }),
}

export const DisabledAndReadOnly: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <TimePicker aria-label="Locked" defaultValue="12:00" disabled />
      <TimePicker aria-label="Fixed" defaultValue="12:00" readOnly />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const locked = timeInput(canvas, "Locked")
    const fixed = timeInput(canvas, "Fixed")
    await expect(locked).toBeDisabled()
    await expect(getComputedStyle(locked).cursor).toBe("not-allowed")
    // nova: InputGroup tints a group with a disabled control.
    await expect(getComputedStyle(groupOf(locked)).backgroundColor).not.toBe(
      getComputedStyle(groupOf(fixed)).backgroundColor
    )
    await expect(fixed).toHaveAttribute("readonly")
    await userEvent.click(fixed)
    await userEvent.keyboard("0100AM")
    await expect(fixed).toHaveValue("12:00")
    await userEvent.tab()
    await expect(locked).not.toHaveFocus()
  }),
}

export const FormSubmission: Story = {
  render: function Example() {
    const [submitted, setSubmitted] = useState("")
    return (
      <form
        className="grid w-56 gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          setSubmitted(
            `opens=${data.get("opens")} closes=${data.get("closes")}`
          )
        }}
      >
        <TimePicker name="opens" aria-label="Opens" defaultValue="08:30" />
        <TimePicker name="closes" aria-label="Closes" defaultValue="18:00" />
        <Button type="submit" size="sm" className="justify-self-start">
          Save hours
        </Button>
        <output className="text-sm text-muted-foreground">{submitted}</output>
      </form>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save hours" }))
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "opens=08:30 closes=18:00"
    )
  }),
}

export const NarrowWidth: Story = {
  render: () => (
    <div className="w-32">
      <TimePicker aria-label="Narrow" defaultValue="23:59" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = timeInput(canvas, "Narrow")
    await expect(box(groupOf(input)).width).toBe(128)
    await expect(box(input).right).toBeLessThanOrEqual(
      box(groupOf(input)).right
    )
    await expect(input.scrollWidth).toBeLessThanOrEqual(input.clientWidth)
  }),
}

export const InvalidValueWarns: Story = {
  beforeEach: silenceWarnings,
  render: () => (
    <div className="w-56">
      <TimePicker
        aria-label="Misformatted"
        value="25:00"
        onValueChange={() => {}}
      />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = timeInput(canvas, "Misformatted")
    await expect(input).toHaveValue("")
    await expect(console.warn).toHaveBeenCalledWith(
      'TimePicker: value="25:00" is not an HH:mm or HH:mm:ss time in 24-hour notation, so the browser ignores it.'
    )
  }),
}

// A step under a minute makes the browser show seconds and emit `HH:mm:ss`,
// which is a valid time: no warning. The misformatted picker is the control.
export const FractionalStep: Story = {
  beforeEach: silenceWarnings,
  render: function Example() {
    const [time, setTime] = useState("09:30:30")
    return (
      <div className="grid w-56 gap-2">
        <TimePicker
          aria-label="Lap"
          value={time}
          onValueChange={setTime}
          min="09:00:00"
          step={0.5}
        />
        <TimePicker aria-label="Misformatted" defaultValue="9:30:30" />
        <output>{time}</output>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = timeInput(canvas, "Lap")
    await expect(input).toHaveAttribute("step", "30")
    await expect(input).toHaveValue("09:30:30")
    // What Chromium emits after an arrow key at this step, seconds included.
    await fireEvent.change(input, { target: { value: "10:30:00" } })
    await expect(input).toHaveValue("10:30:00")
    await expect(canvas.getByRole("status")).toHaveTextContent("10:30:00")
    await expect(console.warn).toHaveBeenCalledOnce()
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('defaultValue="9:30:30"')
    )
  }),
}

// Runs in every style: our classes on the input show the native parts in the
// theme's colour scheme. The picker indicator is in the browser's own shadow
// tree, whose style no script can read, so its rules are looked up instead.
export const NativeParts: Story = {
  render: () => (
    <div className="w-56">
      <TimePicker aria-label="Native" defaultValue="10:00" />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = timeInput(canvas, "Native")
    const dark = document.documentElement.classList.contains("dark")
    await expect(getComputedStyle(input).colorScheme).toBe(
      dark ? "dark" : "light"
    )
    const rules = (list: CSSRuleList): string[] =>
      [...list].flatMap((rule) => {
        if (rule instanceof CSSStyleRule) return [rule.cssText]
        return "cssRules" in rule
          ? rules((rule as CSSGroupingRule).cssRules)
          : []
      })
    const css = [...document.styleSheets].flatMap((sheet) =>
      rules(sheet.cssRules)
    )
    for (const [name, declaration] of [
      ["cursor-pointer", "cursor: pointer"],
      ["opacity-60", "opacity: 0.6"],
      ["hover:opacity-100", "opacity: 1"],
    ] as const) {
      const full = `[&::-webkit-calendar-picker-indicator]:${name}`
      await expect(input).toHaveClass(full)
      const selector = `.${CSS.escape(full)}`
      await expect(
        css.some(
          (text) =>
            text.startsWith(selector) &&
            text.includes("::-webkit-calendar-picker-indicator") &&
            text.includes(declaration)
        ),
        name
      ).toBe(true)
    }
  },
}

export const NativePartsDark = inDark(NativeParts)

const controlSizes = ["default", "lg"] as const

// Runs in every style: at either `controlSize` the picker has the box and the
// focus and invalid looks of an InputGroup of that size.
export const TimePickerMatchesInputGroup: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      {controlSizes.map((controlSize) => (
        <Fragment key={controlSize}>
          {[false, true].map((invalid) => (
            <Fragment key={String(invalid)}>
              <TimePicker
                controlSize={controlSize}
                aria-label={`picker ${controlSize} ${invalid}`}
                aria-invalid={invalid}
                defaultValue="08:00"
              />
              <InputGroup size={controlSize}>
                <InputGroupAddon>
                  <IconPlaceholder
                    lucide="ClockIcon"
                    tabler="IconClock"
                    hugeicons="Clock01Icon"
                    phosphor="ClockIcon"
                    remixicon="RiTimeLine"
                    aria-hidden="true"
                  />
                </InputGroupAddon>
                <InputGroupInput
                  type="time"
                  aria-label={`group ${controlSize} ${invalid}`}
                  aria-invalid={invalid}
                  defaultValue="08:00"
                />
              </InputGroup>
            </Fragment>
          ))}
        </Fragment>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const shape = (input: Element) => {
      const group = groupOf(input)
      const { padding, borderWidth, borderRadius } = getComputedStyle(group)
      return {
        height: box(group).height,
        width: box(group).width,
        padding,
        borderWidth,
        borderRadius,
        inputPadding: getComputedStyle(input).padding,
        fontSize: getComputedStyle(input).fontSize,
        clock: box(clockOf(input)).width,
      }
    }
    // sera has no focus ring: its focus shows on the bottom border.
    const look = (input: Element) => {
      const { boxShadow, borderTopColor, borderBottomColor, backgroundColor } =
        getComputedStyle(groupOf(input))
      return { boxShadow, borderTopColor, borderBottomColor, backgroundColor }
    }
    for (const controlSize of controlSizes) {
      for (const invalid of [false, true]) {
        const label = `${controlSize} ${invalid}`
        const picker = timeInput(canvas, `picker ${label}`)
        const group = timeInput(canvas, `group ${label}`)
        await expect(shape(picker), label).toEqual(shape(group))
        const resting = look(picker)
        await expect(resting, label).toEqual(look(group))
        const focused = []
        for (const input of [picker, group]) {
          input.focus()
          await expect(input).toHaveFocus()
          await settled(groupOf(input))
          focused.push(look(input))
          input.blur()
          await settled(groupOf(input))
        }
        await expect(focused[0], label).toEqual(focused[1])
        // Guards against two controls that both show nothing on focus. An
        // invalid group already has its ring at rest.
        if (!invalid) await expect(focused[0], label).not.toEqual(resting)
      }
      // Guards against `aria-invalid` reaching neither of them.
      await expect(
        look(timeInput(canvas, `picker ${controlSize} true`)).borderBottomColor
      ).not.toBe(
        look(timeInput(canvas, `picker ${controlSize} false`)).borderBottomColor
      )
    }
    // Guards against a `controlSize` that reaches neither of them.
    await expect(
      shape(timeInput(canvas, "picker lg false")).height
    ).toBeGreaterThan(shape(timeInput(canvas, "picker default false")).height)
  },
}

// Runs in every style. The wrapper fills a flex row, where it would otherwise
// be as wide as its content, and the caller's width wins over its `w-full`.
export const TimePickerClassNameWins: Story = {
  render: () => (
    <div className="grid gap-3">
      <div className="flex w-72">
        <TimePicker aria-label="Fills" defaultValue="08:00" />
      </div>
      <div className="flex w-72">
        <TimePicker aria-label="Sized" defaultValue="08:00" className="w-40" />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const width = (name: string) => box(rootOf(timeInput(canvas, name))).width
    await expect(width("Fills")).toBe(288)
    await expect(width("Sized")).toBe(160)
    await expect(box(groupOf(timeInput(canvas, "Sized"))).width).toBe(160)
  },
}

// Runs in every style. A flex item is by default no narrower than its
// content; the wrapper is, so beside a fixed sibling it takes only the room
// left, and the row doesn't overflow.
export const InFlexRow: Story = {
  render: () => (
    <div className="flex w-64 gap-2">
      <Button className="w-48 shrink-0">Now</Button>
      <TimePicker aria-label="Squeezed" defaultValue="08:00:30" step={0.5} />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = timeInput(canvas, "Squeezed")
    const root = rootOf(input)
    const row = root.parentElement!
    // 256px less the button and the gap.
    await expect(box(root).width).toBe(56)
    await expect(box(root).right).toBeLessThanOrEqual(box(row).right)
    await expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth)
  },
}

// Runs in every style: the clock is on the start side of the line.
export const RightToLeft: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <div dir="rtl">
        <TimePicker aria-label="وقت البدء" defaultValue="09:30" />
      </div>
      <TimePicker aria-label="Start time" defaultValue="09:30" />
    </div>
  ),
  play: async ({ canvas }) => {
    const rtl = timeInput(canvas, "وقت البدء")
    await expect(box(clockOf(rtl)).left).toBeGreaterThanOrEqual(box(rtl).right)
    const ltr = timeInput(canvas, "Start time")
    await expect(box(clockOf(ltr)).right).toBeLessThanOrEqual(box(ltr).left)
  },
}

// Runs in every style. In a Field with Base UI's Field.Root props, FieldLabel
// names the input, the Field's invalid state reaches it and its name reaches
// the form. The play ends on a valid, filled field, which axe then checks.
export const InConnectedField: Story = {
  render: () => (
    <form className="grid w-72 gap-4" noValidate>
      <Field name="start" validationMode="onBlur">
        <FieldLabel>Start</FieldLabel>
        <TimePicker min="09:00" defaultValue="09:30" />
        <FieldError match="rangeUnderflow">Pick 09:00 or later.</FieldError>
      </Field>
      <Field name="end">
        <FieldLabel>End</FieldLabel>
        <TimePicker defaultValue="18:00" />
      </Field>
    </form>
  ),
  play: async ({ canvas, canvasElement }) => {
    const start = canvas.getByLabelText<HTMLInputElement>("Start")
    const end = canvas.getByLabelText<HTMLInputElement>("End")
    for (const [text, input] of [
      ["Start", start],
      ["End", end],
    ] as const) {
      await expect(input.id, text).not.toBe("")
      await expect(canvas.getByText(text), text).toHaveAttribute(
        "for",
        input.id
      )
    }
    const ids = [...canvasElement.querySelectorAll("[id]")].map(({ id }) => id)
    await expect(new Set(ids).size).toBe(ids.length)
    const data = new FormData(canvasElement.querySelector("form")!)
    await expect(data.get("start")).toBe("09:30")
    await expect(data.get("end")).toBe("18:00")

    // sera draws the bottom border only.
    const group = groupOf(start)
    const border = () => getComputedStyle(group).borderBottomColor
    const resting = border()
    start.focus()
    await fireEvent.change(start, { target: { value: "08:00" } })
    start.blur()
    await waitFor(() => expect(start).toHaveAttribute("aria-invalid", "true"))
    await expect(start).toHaveAccessibleDescription("Pick 09:00 or later.")
    await expect(end).not.toHaveAttribute("aria-invalid")
    await settled(group)
    await expect(border()).not.toBe(resting)

    start.focus()
    await fireEvent.change(start, { target: { value: "10:00" } })
    start.blur()
    await waitFor(() => expect(start).not.toHaveAttribute("aria-invalid"))
    await settled(group)
    await expect(border()).toBe(resting)
  },
}

// Runs in every style: an empty controlled value shows an empty control and
// is not warned about. The button gives the same spy something to catch.
export const EmptyValue: Story = {
  beforeEach: silenceWarnings,
  render: function Example() {
    const [time, setTime] = useState("")
    return (
      <div className="grid w-56 gap-3">
        <TimePicker aria-label="Empty" value={time} onValueChange={setTime} />
        <Button variant="outline" onClick={() => setTime("9:30 AM")}>
          Set a bad time
        </Button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const input = timeInput(canvas, "Empty")
    await expect(input).toHaveValue("")
    await expect(console.warn).not.toHaveBeenCalled()
    await userEvent.click(
      canvas.getByRole("button", { name: "Set a bad time" })
    )
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('value="9:30 AM"')
    )
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-56 gap-2">
      {controlSizes.map((controlSize) => (
        <Fragment key={controlSize}>
          <TimePicker controlSize={controlSize} aria-label="empty" />
          <TimePicker
            controlSize={controlSize}
            aria-label="controlled"
            value="09:30"
            readOnly
          />
          <TimePicker
            controlSize={controlSize}
            aria-label="limited"
            defaultValue="09:30"
            min="09:00"
            max="17:00"
            step={30}
          />
          <TimePicker
            controlSize={controlSize}
            aria-label="invalid"
            defaultValue="08:00"
            aria-invalid
          />
          <TimePicker
            controlSize={controlSize}
            aria-label="disabled"
            defaultValue="08:00"
            disabled
          />
        </Fragment>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
