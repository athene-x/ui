import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent } from "storybook/test"

import { Label } from "@athene-x/ui/components/label"
import { Textarea } from "@athene-x/ui/components/textarea"

const meta = {
  title: "Components/Textarea",
  component: Textarea,
  args: { "aria-label": "Customer notes" },
} satisfies Meta<typeof Textarea>

export default meta
type Story = StoryObj<typeof meta>

export const AutoGrow: Story = {
  args: { className: "max-h-24" },
  play: async ({ canvas }) => {
    const notes = canvas.getByRole("textbox", { name: "Customer notes" })
    const before = notes.getBoundingClientRect().height
    await expect(before).toBe(80)
    await userEvent.tab()
    await expect(notes).toHaveFocus()
    await expect(getComputedStyle(notes).boxShadow).not.toBe("none")
    await userEvent.type(notes, "a{Enter}b{Enter}c{Enter}d{Enter}e{Enter}f")
    await expect(notes).toHaveValue("a\nb\nc\nd\ne\nf")
    await expect(notes.getBoundingClientRect().height).toBe(96)
    await expect(notes.scrollHeight).toBeGreaterThan(notes.clientHeight)
  },
}

export const ManualRows: Story = {
  args: {
    autoGrow: false,
    rows: 2,
    size: "sm",
    render: <textarea className="w-32" />,
  },
  play: async ({ canvas }) => {
    const notes = canvas.getByRole("textbox")
    const style = getComputedStyle(notes)
    await expect(notes).toHaveAttribute("rows", "2")
    await expect(notes.getBoundingClientRect().width).toBe(128)
    await expect(style.resize).toBe("vertical")
    await expect(style.paddingLeft).toBe("10px")
  },
}

export const States: Story = {
  render: () => (
    <div className="grid gap-2">
      <Label htmlFor="work-notes">Work notes</Label>
      <Textarea
        id="work-notes"
        aria-invalid="true"
        aria-describedby="notes-error"
      />
      <p id="notes-error">Add a handover note.</p>
      <Textarea
        aria-label="Archived notes"
        defaultValue="Called on Monday."
        readOnly
      />
      <Textarea aria-label="Draft notes" disabled />
    </div>
  ),
  play: async ({ canvas }) => {
    const notes = canvas.getByRole("textbox", { name: "Work notes" })
    await expect(notes).toBeInvalid()
    await expect(notes).toHaveAccessibleDescription("Add a handover note.")
    const archived = canvas.getByRole("textbox", { name: "Archived notes" })
    await userEvent.type(archived, "Tuesday")
    await expect(archived).toHaveValue("Called on Monday.")
    await expect(
      canvas.getByRole("textbox", { name: "Draft notes" })
    ).toBeDisabled()
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="w-24 bg-background p-2">
          <Textarea
            size="sm"
            aria-label="บันทึกการติดต่อลูกค้า"
            defaultValue="โครงการสำหรับลูกค้ารายใหม่"
            className="max-h-24"
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const notes = canvas.getAllByRole("textbox", { name: "บันทึกการติดต่อลูกค้า" })
    await expect(
      notes.map((field) => getComputedStyle(field).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    for (const field of notes) {
      await expect(field.scrollWidth).toBe(field.clientWidth)
      await expect(field.getBoundingClientRect().height).toBeLessThanOrEqual(96)
    }
  },
}

export const Controlled: Story = {
  args: { onChange: fn(), maxLength: 12 },
  render: function ControlledExample(args) {
    const [value, setValue] = useState("call back")
    return (
      <div className="grid gap-2">
        <Textarea
          {...args}
          value={value}
          onChange={(event) => {
            args.onChange?.(event)
            setValue(event.target.value.toUpperCase())
          }}
        />
        <p>{value.length} of 12</p>
      </div>
    )
  },
  play: async ({ args, canvas }) => {
    const notes = canvas.getByRole("textbox", { name: "Customer notes" })
    await expect(notes).toHaveAttribute("data-slot", "textarea")
    await expect(notes).toHaveValue("call back")
    await userEvent.type(notes, " now and later")
    await expect(notes).toHaveValue("CALL BACK NO")
    await expect(canvas.getByText("12 of 12")).toBeVisible()
    await expect(args.onChange).toHaveBeenCalledTimes(3)
  },
}
