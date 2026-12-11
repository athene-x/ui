import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, spyOn, userEvent, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { NumberField } from "@athene-x/ui/components/number-field"

const meta = {
  title: "Components/NumberField",
  component: NumberField,
} satisfies Meta<typeof NumberField>
export default meta
type Story = StoryObj<typeof meta>

const groupOf = (input: HTMLElement) =>
  input.closest<HTMLElement>("[data-slot=number-field-group]")!

export const Basic: Story = {
  render: () => (
    <div className="w-56">
      <NumberField aria-label="Quantity" defaultValue={10} />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Quantity" })
    const group = canvas.getByRole("group")
    const increase = canvas.getByRole("button", { name: "Increase" })
    const decrease = canvas.getByRole("button", { name: "Decrease" })
    await expect(input).toHaveAttribute("aria-roledescription", "Number field")
    await expect(input).toHaveAttribute("inputmode", "numeric")
    await expect(input).toHaveValue("10")
    await expect(getComputedStyle(group).height).toBe("36px")
    await expect(getComputedStyle(increase).width).toBe("32px")
    await expect(increase).toHaveAttribute("tabindex", "-1")
    await userEvent.click(increase)
    await expect(input).toHaveValue("11")
    await userEvent.click(decrease)
    await userEvent.click(decrease)
    await expect(input).toHaveValue("9")
    await userEvent.click(input)
    await expect(input).toHaveFocus()
    await expect(getComputedStyle(group).boxShadow).not.toBe("none")
    await userEvent.keyboard("{ArrowUp}")
    await expect(input).toHaveValue("10")
    await userEvent.clear(input)
    await userEvent.type(input, "42")
    await userEvent.tab()
    await expect(input).toHaveValue("42")
  },
}

export const Controlled: Story = {
  render: function Example() {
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
          suffix="บาท"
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
        <output className="text-sm text-muted-foreground">
          {amount === null ? "ไม่มียอด" : `ยอด ${amount}`}
        </output>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "ยอดเงิน" })
    const output = canvas.getByRole("status")
    await expect(input).toHaveValue("1,250.5")
    await expect(canvas.getByText("บาท")).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "เพิ่ม" }))
    await expect(input).toHaveValue("1,251")
    await expect(output).toHaveTextContent("ยอด 1251")
    await userEvent.click(canvas.getByRole("button", { name: "2,000" }))
    await expect(input).toHaveValue("2,000")
    await userEvent.click(canvas.getByRole("button", { name: "ล้าง" }))
    await expect(input).toHaveValue("")
    await expect(output).toHaveTextContent("ไม่มียอด")
    await userEvent.click(input)
    await userEvent.type(input, "99.25")
    await userEvent.tab()
    await expect(input).toHaveValue("99.25")
    await expect(output).toHaveTextContent("ยอด 99.25")
  },
}

export const Bounds: Story = {
  render: () => (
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
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Rating" })
    const increase = canvas.getByRole("button", { name: "Increase" })
    const decrease = canvas.getByRole("button", { name: "Decrease" })
    await userEvent.click(increase)
    await expect(input).toHaveValue("10")
    await expect(increase).toBeDisabled()
    await expect(getComputedStyle(increase).opacity).toBe("0.5")
    await userEvent.click(input)
    await userEvent.keyboard("{Home}")
    await expect(input).toHaveValue("0")
    await expect(decrease).toBeDisabled()
    await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}")
    await expect(input).toHaveValue("5")
    await userEvent.keyboard("{ArrowDown}")
    await expect(input).toHaveValue("3")
    await userEvent.keyboard("{End}")
    await expect(input).toHaveValue("10")
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <NumberField size="sm" aria-label="Small" defaultValue={1} />
      <NumberField aria-label="Default" defaultValue={1} />
      <NumberField size="lg" aria-label="Large" defaultValue={1} />
    </div>
  ),
  play: async ({ canvas }) => {
    const expected = {
      Small: ["32px", "28px"],
      Default: ["36px", "32px"],
      Large: ["40px", "36px"],
    }
    for (const [name, [height, button]] of Object.entries(expected)) {
      const input = canvas.getByRole("textbox", { name })
      const group = input.closest<HTMLElement>(
        "[data-slot=number-field-group]"
      )!
      const increase = within(group).getByRole("button", { name: "Increase" })
      await expect(getComputedStyle(group).height).toBe(height)
      await expect(getComputedStyle(increase).width).toBe(button)
      await expect(getComputedStyle(input).fontSize).toBe("14px")
    }
  },
}

export const PrefixAndPercent: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <NumberField
        aria-label="Price"
        defaultValue={499}
        prefix="฿"
        format={{ minimumFractionDigits: 2 }}
      />
      <NumberField
        aria-label="Discount"
        defaultValue={0.25}
        step={0.05}
        min={0}
        max={1}
        format={{ style: "percent" }}
        showSteppers={false}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const price = canvas.getByRole("textbox", { name: "Price" })
    const discount = canvas.getByRole("textbox", { name: "Discount" })
    await expect(price).toHaveValue("499.00")
    await expect(canvas.getByText("฿")).toBeVisible()
    await expect(discount).toHaveValue("25%")
    await expect(
      discount
        .closest("[data-slot=number-field-group]")!
        .querySelectorAll("button")
    ).toHaveLength(0)
    await userEvent.click(discount)
    await userEvent.keyboard("{ArrowUp}")
    await expect(discount).toHaveValue("30%")
  },
}

export const InField: Story = {
  render: function Example() {
    const [seats, setSeats] = useState<number | null>(null)
    const missing = seats === null
    return (
      <Field className="w-64" invalid={missing}>
        <FieldLabel>Seats</FieldLabel>
        <NumberField
          value={seats}
          onValueChange={setSeats}
          min={1}
          max={500}
          placeholder="1 – 500"
          required
        />
        <FieldDescription>One seat per team member.</FieldDescription>
        <FieldError errors={missing ? [{ message: "Enter the seats." }] : []} />
      </Field>
    )
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Seats" })
    const group = groupOf(input)
    await expect(input).toHaveAccessibleDescription(/One seat/)
    await expect(input).toBeRequired()
    await expect(input).toHaveAttribute("aria-invalid", "true")
    await expect(input).toHaveAttribute("placeholder", "1 – 500")
    const invalidBorder = getComputedStyle(group).borderTopColor
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Enter the seats."
    )
    await userEvent.click(canvas.getByText("Seats"))
    await expect(input).toHaveFocus()
    await userEvent.type(input, "12")
    await userEvent.tab()
    await expect(input).not.toHaveAttribute("aria-invalid")
    await expect(getComputedStyle(group).borderTopColor).not.toBe(invalidBorder)
    await expect(canvas.queryByRole("alert")).toBeNull()
  },
}

export const InvalidOutsideField: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <NumberField
        aria-label="Quantity"
        aria-describedby="quantity-help"
        defaultValue={0}
        invalid
      />
      <p id="quantity-help">Order at least one.</p>
      <span id="weight-label">Weight</span>
      <NumberField
        aria-labelledby="weight-label"
        defaultValue={2}
        invalid={false}
        suffix="kg"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const quantity = canvas.getByRole("textbox", { name: "Quantity" })
    const weight = canvas.getByRole("textbox", { name: "Weight" })
    await expect(quantity).toHaveAttribute("aria-invalid", "true")
    await expect(quantity).toHaveAccessibleDescription("Order at least one.")
    await expect(weight).not.toHaveAttribute("aria-invalid")
    await expect(getComputedStyle(groupOf(quantity)).borderTopColor).not.toBe(
      getComputedStyle(groupOf(weight)).borderTopColor
    )
    // Still editable: invalid marks the control, it doesn't lock it.
    await userEvent.click(
      within(groupOf(quantity)).getByRole("button", { name: "Increase" })
    )
    await expect(quantity).toHaveValue("1")
    await expect(quantity).toHaveAttribute("aria-invalid", "true")
  },
}

export const DisabledAndReadOnly: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <NumberField aria-label="Locked" defaultValue={3} disabled />
      <NumberField aria-label="Fixed" defaultValue={3} readOnly />
      <NumberField aria-label="Open" defaultValue={3} />
    </div>
  ),
  play: async ({ canvas }) => {
    const locked = canvas.getByRole("textbox", { name: "Locked" })
    const fixed = canvas.getByRole("textbox", { name: "Fixed" })
    const open = canvas.getByRole("textbox", { name: "Open" })
    await expect(locked).toBeDisabled()
    await expect(getComputedStyle(locked).cursor).toBe("not-allowed")
    await expect(getComputedStyle(groupOf(locked)).backgroundColor).not.toBe(
      getComputedStyle(groupOf(open)).backgroundColor
    )
    await expect(
      within(groupOf(locked)).getByRole("button", { name: "Increase" })
    ).toBeDisabled()
    await expect(fixed).toHaveAttribute("readonly")
    const fixedIncrease = within(groupOf(fixed)).getByRole("button", {
      name: "Increase",
    })
    await expect(fixedIncrease).toHaveAttribute("data-readonly")
    await userEvent.click(fixedIncrease)
    await userEvent.click(fixed)
    await userEvent.keyboard("{ArrowUp}")
    await expect(fixed).toHaveValue("3")
    await userEvent.tab()
    await expect(locked).not.toHaveFocus()
  },
}

export const NarrowWidth: Story = {
  render: () => (
    <div className="w-28">
      <NumberField aria-label="Big" defaultValue={123456789} />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Big" })
    const group = groupOf(input)
    await expect(input).toHaveValue("123,456,789")
    await expect(group.getBoundingClientRect().width).toBe(112)
    await expect(group.scrollWidth).toBe(group.clientWidth)
    await expect(input.getBoundingClientRect().width).toBeGreaterThan(0)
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
          setSubmitted(`seats=${data.get("seats")}`)
        }}
      >
        <NumberField name="seats" aria-label="Seats" defaultValue={4} />
        <Button type="submit" size="sm" className="justify-self-start">
          Submit
        </Button>
        <output className="text-sm text-muted-foreground">{submitted}</output>
      </form>
    )
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Increase" }))
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
    await expect(canvas.getByRole("status")).toHaveTextContent("seats=5")
  },
}

export const MinAboveMaxWarns: Story = {
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <div className="w-56">
      <NumberField aria-label="Broken" min={10} max={5} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Broken" })).toBeVisible()
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("min (10) is greater than max (5)")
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
      <NumberField aria-label="จำนวน" defaultValue={7} suffix="ชิ้น" />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "จำนวน" })
    const group = groupOf(input)
    const html = document.documentElement
    const style = getComputedStyle(html)
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(group).borderTopWidth).toBe(
      style.getPropertyValue("--control-border-width").trim()
    )
    await expect(getComputedStyle(group).overflow).toBe("hidden")
    await userEvent.click(canvas.getByRole("button", { name: "Increase" }))
    await expect(input).toHaveValue("8")
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
