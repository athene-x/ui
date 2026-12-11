import type { Meta, StoryObj } from "@storybook/react-vite"
import { useRef, useState } from "react"
import { expect, fn, spyOn, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { MaskedInput } from "@athene-x/ui/components/masked-input"
import { applyMask, isValidThaiId, masks, unmask } from "@athene-x/ui/lib/mask"

const meta = {
  title: "Components/MaskedInput",
  component: MaskedInput,
} satisfies Meta<typeof MaskedInput>

export default meta
type Story = StoryObj<typeof meta>

export const Presets: Story = {
  args: { mask: masks.thaiMobile },
  render: () => (
    <div className="grid w-64 gap-3">
      <MaskedInput mask={masks.thaiMobile} type="tel" aria-label="Mobile" />
      <MaskedInput mask={masks.thaiLandline} type="tel" aria-label="Landline" />
      <MaskedInput mask={masks.thaiId} aria-label="National ID" />
      <MaskedInput mask={masks.card} aria-label="Card" />
    </div>
  ),
  play: async ({ canvas }) => {
    const mobile = canvas.getByRole("textbox", { name: "Mobile" })
    await expect(mobile).toHaveAttribute("type", "tel")
    await expect(mobile).toHaveAttribute("inputmode", "numeric")
    await expect(mobile).toHaveAttribute("placeholder", "000-000-0000")
    await userEvent.type(mobile, "0812345678")
    await expect(mobile).toHaveValue("081-234-5678")

    const landline = canvas.getByRole("textbox", { name: "Landline" })
    await userEvent.type(landline, "021234567")
    await expect(landline).toHaveValue("02-123-4567")

    const id = canvas.getByRole("textbox", { name: "National ID" })
    await userEvent.type(id, "1103700000003")
    await expect(id).toHaveValue("1-1037-00000-00-3")

    const card = canvas.getByRole("textbox", { name: "Card" })
    await userEvent.type(card, "4242424242424242")
    await expect(card).toHaveValue("4242 4242 4242 4242")
    await expect(card).toHaveAttribute("data-complete")
  },
}

export const Controlled: Story = {
  args: { mask: masks.thaiMobile },
  render: function Example() {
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
        <output className="text-sm text-muted-foreground">
          {phone} {complete ? "complete" : "incomplete"}
        </output>
        <Button size="sm" variant="outline" onClick={() => setPhone("")}>
          Clear
        </Button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Mobile" })
    const output = canvas.getByRole("status")
    await expect(input).toHaveValue("08")
    await userEvent.type(input, "12345678")
    await expect(input).toHaveValue("081-234-5678")
    await expect(output).toHaveTextContent("0812345678 complete")
    await userEvent.type(input, "{Backspace}")
    await expect(output).toHaveTextContent("081234567 incomplete")
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }))
    await expect(input).toHaveValue("")
  },
}

export const Editing: Story = {
  args: { mask: masks.thaiMobile },
  render: () => (
    <div className="w-64">
      <MaskedInput
        mask={masks.thaiMobile}
        aria-label="Mobile"
        defaultValue="0812345678"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole<HTMLInputElement>("textbox", {
      name: "Mobile",
    })
    await userEvent.click(input)

    input.setSelectionRange(4, 4)
    await userEvent.keyboard("{Backspace}")
    await expect(input).toHaveValue("082-345-678")
    await expect(input.selectionStart).toBe(2)

    input.setSelectionRange(3, 3)
    await userEvent.keyboard("{Delete}")
    await expect(input).toHaveValue("082-456-78")
    await expect(input.selectionStart).toBe(3)

    input.setSelectionRange(2, 2)
    await userEvent.keyboard("1")
    await expect(input).toHaveValue("081-245-678")
    await expect(input.selectionStart).toBe(3)

    await userEvent.keyboard("x")
    await expect(input).toHaveValue("081-245-678")
    await expect(input.selectionStart).toBe(3)

    input.setSelectionRange(input.value.length, input.value.length)
    await userEvent.keyboard("9")
    await expect(input).toHaveValue("081-245-6789")
    input.setSelectionRange(4, 4)
    await userEvent.keyboard("5")
    await expect(input).toHaveValue("081-245-6789")
    await expect(input.selectionStart).toBe(4)
  },
}

export const Pasting: Story = {
  args: { mask: masks.thaiMobile },
  render: () => (
    <div className="grid w-64 gap-3">
      <MaskedInput mask={masks.thaiMobile} aria-label="Spaced" />
      <MaskedInput mask={masks.thaiMobile} aria-label="Too long" />
      <MaskedInput mask={masks.thaiId} aria-label="Thai numerals" />
    </div>
  ),
  play: async ({ canvas }) => {
    const spaced = canvas.getByRole("textbox", { name: "Spaced" })
    await userEvent.click(spaced)
    await userEvent.paste("081 234 5678")
    await expect(spaced).toHaveValue("081-234-5678")

    const long = canvas.getByRole("textbox", { name: "Too long" })
    await userEvent.click(long)
    await userEvent.paste("+081-234-5678-99")
    await expect(long).toHaveValue("081-234-5678")

    const thai = canvas.getByRole("textbox", { name: "Thai numerals" })
    await userEvent.click(thai)
    await userEvent.paste("๑๑๐๓๗๐๐๐๐๐๐๐๓")
    await expect(thai).toHaveValue("1-1037-00000-00-3")
  },
}

export const LettersAndPrefix: Story = {
  args: { mask: "AA-####" },
  render: () => (
    <div className="grid w-64 gap-3">
      <MaskedInput mask="AAA-####" aria-label="Product code" />
      <MaskedInput
        mask="+66 ## ### ####"
        type="tel"
        aria-label="International"
        defaultValue="812345678"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const code = canvas.getByRole("textbox", { name: "Product code" })
    await expect(code).not.toHaveAttribute("inputmode")
    await expect(code).toHaveAttribute("placeholder", "AAA-0000")
    await userEvent.type(code, "ab1c2345")
    await expect(code).toHaveValue("abc-2345")

    const international = canvas.getByRole("textbox", {
      name: "International",
    })
    await expect(international).toHaveValue("+66 81 234 5678")
  },
}

export const InField: Story = {
  args: { mask: masks.thaiId },
  render: () => (
    <form className="grid w-72 gap-3" noValidate>
      <Field
        name="nationalId"
        validationMode="onBlur"
        validate={(value) =>
          typeof value === "string" &&
          value.length === masks.thaiId.length &&
          !isValidThaiId(value)
            ? "เลขประจำตัวไม่ถูกต้อง"
            : null
        }
      >
        <FieldLabel>เลขประจำตัวประชาชน</FieldLabel>
        <MaskedInput mask={masks.thaiId} required />
        <FieldDescription>13 หลักตามบัตรประชาชน</FieldDescription>
        <FieldError match="valueMissing">กรอกเลขประจำตัวประชาชน</FieldError>
        <FieldError match="patternMismatch">กรอกให้ครบ 13 หลัก</FieldError>
        <FieldError match="customError" />
      </Field>
    </form>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "เลขประจำตัวประชาชน" })
    await expect(input).toHaveAccessibleDescription(/13 หลัก/)
    await expect(input).toBeRequired()

    await userEvent.type(input, "11037")
    await userEvent.tab()
    await expect(input).toHaveAttribute("aria-invalid", "true")
    await expect(canvas.getByText("กรอกให้ครบ 13 หลัก")).toBeVisible()
    const invalidBorder = getComputedStyle(input).borderTopColor

    await userEvent.type(input, "00000001")
    await userEvent.tab()
    await expect(canvas.getByText("เลขประจำตัวไม่ถูกต้อง")).toBeVisible()

    await userEvent.click(input)
    await userEvent.keyboard("{Backspace}3")
    await userEvent.tab()
    await expect(input).toHaveValue("1-1037-00000-00-3")
    await expect(input).not.toHaveAttribute("aria-invalid")
    await expect(getComputedStyle(input).borderTopColor).not.toBe(invalidBorder)
    await expect(canvas.queryByText("เลขประจำตัวไม่ถูกต้อง")).toBeNull()
  },
}

export const FormSubmission: Story = {
  args: { mask: masks.thaiMobile },
  render: function Example() {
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
        <output className="text-sm text-muted-foreground">{submitted}</output>
      </form>
    )
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "081-234-5678 → 0812345678"
    )
  },
}

export const DisplayOnly: Story = {
  args: { mask: masks.thaiMobile },
  render: () => (
    <dl className="grid w-64 grid-cols-2 gap-1 text-sm">
      <dt className="text-muted-foreground">Mobile</dt>
      <dd>{applyMask(masks.thaiMobile, "0812345678")}</dd>
      <dt className="text-muted-foreground">Partial</dt>
      <dd>{applyMask(masks.thaiMobile, "0812")}</dd>
    </dl>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("081-234-5678")).toBeVisible()
    await expect(canvas.getByText("081-2")).toBeVisible()
  },
}

export const SizesAndStates: Story = {
  args: { mask: masks.thaiMobile },
  render: () => (
    <div className="grid w-64 gap-2">
      {(["sm", "default", "lg"] as const).map((size) => (
        <MaskedInput
          key={size}
          mask={masks.thaiMobile}
          size={size}
          aria-label={size}
        />
      ))}
      <MaskedInput
        mask={masks.thaiMobile}
        aria-label="Disabled"
        defaultValue="0812345678"
        disabled
      />
      <MaskedInput
        mask={masks.thaiMobile}
        aria-label="Read only"
        defaultValue="0812345678"
        readOnly
      />
      <Button>Save</Button>
    </div>
  ),
  play: async ({ canvas }) => {
    const height = (name: string) =>
      canvas.getByRole("textbox", { name }).getBoundingClientRect().height
    await expect(height("sm")).toBe(32)
    await expect(height("default")).toBe(
      canvas.getByRole("button", { name: "Save" }).getBoundingClientRect()
        .height
    )
    await expect(height("lg")).toBe(40)
    await expect(
      canvas.getByRole("textbox", { name: "Disabled" })
    ).toBeDisabled()
    const readOnly = canvas.getByRole("textbox", { name: "Read only" })
    await userEvent.type(readOnly, "{Backspace}")
    await expect(readOnly).toHaveValue("081-234-5678")
  },
}

export const NarrowWidth: Story = {
  args: { mask: masks.card },
  render: () => (
    <div className="w-32">
      <MaskedInput
        mask={masks.card}
        aria-label="Card"
        defaultValue="4242424242424242"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Card" })
    await expect(input.getBoundingClientRect().width).toBe(128)
    await expect(input).toHaveValue("4242 4242 4242 4242")
  },
}

export const Themed: Story = {
  args: { mask: masks.thaiMobile },
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="w-40 bg-background p-2">
          <MaskedInput
            mask={masks.thaiMobile}
            aria-label={theme}
            defaultValue="0812345678"
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const inputs = canvas.getAllByRole("textbox")
    await expect(
      inputs.map((input) => getComputedStyle(input).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
  },
}

const valueChange = fn()
const change = fn()
const keyDown = fn()

export const ForwardedPropsAndRef: Story = {
  args: { mask: "##-##" },
  beforeEach: () => {
    valueChange.mockClear()
    change.mockClear()
    keyDown.mockClear()
  },
  render: function Example() {
    const input = useRef<HTMLInputElement>(null)
    return (
      <div className="grid w-56 gap-2">
        <MaskedInput
          ref={input}
          mask="##-##"
          aria-label="Code"
          pattern="[0-9-]*"
          inputMode="text"
          placeholder="Code"
          onValueChange={valueChange}
          onChange={change}
          onKeyDown={keyDown}
        />
        <Button variant="outline" onClick={() => input.current?.focus()}>
          Focus code
        </Button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const code = canvas.getByRole("textbox", { name: "Code" })
    await expect(code).toHaveAttribute("data-slot", "masked-input")
    await expect(code).toHaveAttribute("pattern", "[0-9-]*")
    await expect(code).toHaveAttribute("inputmode", "text")
    await expect(code).toHaveAttribute("placeholder", "Code")
    await userEvent.click(canvas.getByRole("button", { name: "Focus code" }))
    await expect(code).toHaveFocus()

    // A rejected character reaches onChange and onKeyDown, not onValueChange.
    await userEvent.keyboard("1a")
    await expect(code).toHaveValue("1")
    await expect(keyDown).toHaveBeenCalledTimes(2)
    await expect(change).toHaveBeenCalledTimes(2)
    await expect(valueChange).toHaveBeenCalledOnce()
    await expect(valueChange).toHaveBeenLastCalledWith("1", {
      formatted: "1",
      complete: false,
    })
    await expect(code).not.toHaveAttribute("data-complete")

    await userEvent.keyboard("234")
    await expect(code).toHaveValue("12-34")
    await expect(valueChange).toHaveBeenLastCalledWith("1234", {
      formatted: "12-34",
      complete: true,
    })
    await expect(code).toHaveAttribute("data-complete")

    // The field is full, so another digit changes nothing.
    await userEvent.keyboard("5")
    await expect(code).toHaveValue("12-34")
    await expect(valueChange).toHaveBeenCalledTimes(4)
  },
}

export const EmptyMaskWarns: Story = {
  args: { mask: "" },
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <div className="w-56">
      <MaskedInput mask="---" aria-label="Broken" />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Broken" })).toBeVisible()
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('mask "---" has no slots')
    )
  },
}

const literalChange = fn()

export const EndsWithLiteral: Story = {
  args: { mask: "(##)" },
  beforeEach: () => literalChange.mockClear(),
  render: () => (
    <MaskedInput
      mask="(##)"
      aria-label="Area"
      className="w-56"
      onValueChange={literalChange}
    />
  ),
  play: async ({ canvas }) => {
    const area = canvas.getByRole<HTMLInputElement>("textbox", { name: "Area" })
    await userEvent.type(area, "1")
    await expect(area).toHaveValue("(1")
    await expect(area.validity.patternMismatch).toBe(true)
    await userEvent.keyboard("2")
    await expect(area).toHaveValue("(12)")
    await expect(area.validity.patternMismatch).toBe(false)
    await expect(area).toHaveAttribute("data-complete")
    await expect(literalChange).toHaveBeenLastCalledWith("12", {
      formatted: "(12)",
      complete: true,
    })
    await userEvent.keyboard("3")
    await expect(area).toHaveValue("(12)")
    await userEvent.keyboard("{End}{Backspace}")
    await expect(area).toHaveValue("(1")
    await expect(literalChange).toHaveBeenLastCalledWith("1", {
      formatted: "(1",
      complete: false,
    })
  },
}

export const LiteralDigits: Story = {
  args: { mask: "0#-###" },
  beforeEach: () => literalChange.mockClear(),
  render: function Example() {
    const [value, setValue] = useState("0123")
    return (
      <div className="grid w-56 gap-2">
        <MaskedInput
          mask="0#-###"
          aria-label="Branch"
          value={value}
          onValueChange={(next) => {
            literalChange(next)
            setValue(next)
          }}
        />
        <output>{value}</output>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const branch = canvas.getByRole("textbox", { name: "Branch" })
    // The stored value starts with the same digit as the mask's literal.
    await expect(branch).toHaveValue("00-123")
    await expect(canvas.getByRole("status")).toHaveTextContent("0123")
    await userEvent.clear(branch)
    await expect(branch).toHaveValue("")
    await userEvent.type(branch, "0")
    await expect(branch).toHaveValue("00")
    await userEvent.keyboard("456")
    await expect(branch).toHaveValue("00-456")
    await expect(literalChange).toHaveBeenLastCalledWith("0456")
    await expect(canvas.getByRole("status")).toHaveTextContent("0456")
    await userEvent.keyboard("{Backspace}")
    await expect(branch).toHaveValue("00-45")
    await expect(literalChange).toHaveBeenLastCalledWith("045")
  },
}
