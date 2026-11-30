import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fireEvent, spyOn, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { TimePicker } from "@athene-x/ui/components/time-picker"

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

export const Basic: Story = {
  render: () => (
    <div className="w-56">
      <TimePicker aria-label="Start time" defaultValue="09:30" />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = timeInput(canvas, "Start time")
    await expect(input).toHaveAttribute("type", "time")
    await expect(input).toHaveValue("09:30")
    await expect(getComputedStyle(input).height).toBe("36px")
    await expect(getComputedStyle(input).fontSize).toBe("14px")
    await expect(getComputedStyle(input).paddingLeft).toBe("36px")
    const icon = input.parentElement!.querySelector("svg")!
    await expect(icon).toHaveAttribute("aria-hidden", "true")
    await userEvent.tab()
    await expect(input).toHaveFocus()
    await expect(getComputedStyle(input).boxShadow).not.toBe("none")
  },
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
  play: async ({ canvas }) => {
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
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <TimePicker size="sm" aria-label="Small" defaultValue="08:00" />
      <TimePicker aria-label="Default" defaultValue="08:00" />
      <TimePicker size="lg" aria-label="Large" defaultValue="08:00" />
    </div>
  ),
  play: async ({ canvas }) => {
    const heights = { Small: "32px", Default: "36px", Large: "40px" }
    for (const [name, height] of Object.entries(heights)) {
      const input = timeInput(canvas, name)
      const icon = input.parentElement!.querySelector("svg")!
      const box = input.getBoundingClientRect()
      const iconBox = icon.getBoundingClientRect()
      await expect(getComputedStyle(input).height).toBe(height)
      await expect(iconBox.left).toBeGreaterThan(box.left)
      await expect(iconBox.right).toBeLessThanOrEqual(
        box.left + parseFloat(getComputedStyle(input).paddingLeft)
      )
      await expect(Math.round(iconBox.top + iconBox.height / 2)).toBe(
        Math.round(box.top + box.height / 2)
      )
    }
  },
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
  play: async ({ canvas }) => {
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
  },
}

export const InField: Story = {
  render: function Example() {
    const [time, setTime] = useState("")
    const missing = time === ""
    return (
      <Field className="w-64" invalid={missing}>
        <FieldLabel>เวลานัดหมาย</FieldLabel>
        <TimePicker value={time} onValueChange={setTime} invalid={missing} />
        <FieldDescription>เวลาตามเขตเวลาของสาขา</FieldDescription>
        <FieldError errors={missing ? [{ message: "กรุณาเลือกเวลา" }] : []} />
      </Field>
    )
  },
  play: async ({ canvas }) => {
    const input = timeInput(canvas, "เวลานัดหมาย")
    await expect(input).toHaveAccessibleDescription(/เขตเวลา/)
    await expect(input).toHaveAttribute("aria-invalid", "true")
    const invalidBorder = getComputedStyle(input).borderTopColor
    await expect(canvas.getByRole("alert")).toHaveTextContent("กรุณาเลือกเวลา")
    await userEvent.click(canvas.getByText("เวลานัดหมาย"))
    await expect(input).toHaveFocus()
    await fireEvent.change(input, { target: { value: "14:00" } })
    await expect(input).toHaveValue("14:00")
    await expect(input).not.toHaveAttribute("aria-invalid")
    await expect(getComputedStyle(input).borderTopColor).not.toBe(invalidBorder)
    await expect(canvas.queryByRole("alert")).toBeNull()
  },
}

export const DisabledAndReadOnly: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <TimePicker aria-label="Locked" defaultValue="12:00" disabled />
      <TimePicker aria-label="Fixed" defaultValue="12:00" readOnly />
    </div>
  ),
  play: async ({ canvas }) => {
    const locked = timeInput(canvas, "Locked")
    const fixed = timeInput(canvas, "Fixed")
    await expect(locked).toBeDisabled()
    await expect(getComputedStyle(locked).cursor).toBe("not-allowed")
    await expect(getComputedStyle(locked).backgroundColor).not.toBe(
      getComputedStyle(fixed).backgroundColor
    )
    await expect(fixed).toHaveAttribute("readonly")
    await userEvent.click(fixed)
    await userEvent.keyboard("0100AM")
    await expect(fixed).toHaveValue("12:00")
    await userEvent.tab()
    await expect(locked).not.toHaveFocus()
  },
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
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save hours" }))
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "opens=08:30 closes=18:00"
    )
  },
}

export const NarrowWidth: Story = {
  render: () => (
    <div className="w-32">
      <TimePicker aria-label="Narrow" defaultValue="23:59" />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = timeInput(canvas, "Narrow")
    await expect(input.getBoundingClientRect().width).toBe(128)
    await expect(input.scrollWidth).toBeLessThanOrEqual(input.clientWidth)
  },
}

export const InvalidValueWarns: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <div className="w-56">
      <TimePicker aria-label="Misformatted" defaultValue="9:30 AM" />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = timeInput(canvas, "Misformatted")
    await expect(input).toHaveValue("")
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('defaultValue="9:30 AM"')
    )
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
    <div className="w-56">
      <TimePicker aria-label="เวลาเปิด" defaultValue="10:00" />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = timeInput(canvas, "เวลาเปิด")
    const html = document.documentElement
    const style = getComputedStyle(html)
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(input).borderTopWidth).toBe(
      style.getPropertyValue("--control-border-width").trim()
    )
    await expect(getComputedStyle(input).colorScheme).toBe("dark")
    await expect(getComputedStyle(input).borderTopColor).not.toBe(
      getComputedStyle(input).backgroundColor
    )
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
