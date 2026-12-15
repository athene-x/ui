import type { Meta, StoryObj } from "@storybook/react-vite"
import { Fragment, useRef, useState } from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { ButtonGroup } from "@athene-x/ui/components/button-group"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { Input } from "@athene-x/ui/components/input"
import { MaskedInput } from "@athene-x/ui/components/masked-input"
import { applyMask, isValidThaiId, masks, unmask } from "@athene-x/ui/lib/mask"

import {
  inDark,
  referencePlay,
  silenceWarnings,
  wait,
} from "../internal/story"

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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const code = canvas.getByRole("textbox", { name: "Product code" })
    await expect(code).not.toHaveAttribute("inputmode")
    await expect(code).toHaveAttribute("placeholder", "AAA-0000")
    await userEvent.type(code, "ab1c2345")
    await expect(code).toHaveValue("abc-2345")

    const international = canvas.getByRole("textbox", {
      name: "International",
    })
    await expect(international).toHaveValue("+66 81 234 5678")
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }))
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "081-234-5678 → 0812345678"
    )
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.getByText("081-234-5678")).toBeVisible()
    await expect(canvas.getByText("081-2")).toBeVisible()
  }),
}

export const SizesAndStates: Story = {
  args: { mask: masks.thaiMobile },
  render: () => (
    <div className="grid w-64 gap-2">
      {(["default", "lg"] as const).map((controlSize) => (
        <MaskedInput
          key={controlSize}
          mask={masks.thaiMobile}
          controlSize={controlSize}
          aria-label={controlSize}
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
      <Button size="lg">Save large</Button>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const height = (name: string) =>
      canvas.getByRole("textbox", { name }).getBoundingClientRect().height
    const buttonHeight = (name: string) =>
      canvas.getByRole("button", { name }).getBoundingClientRect().height
    // nova: cn-input is h-8, cn-input-control-size-lg is h-9.
    await expect(height("default")).toBe(32)
    await expect(height("default")).toBe(buttonHeight("Save"))
    await expect(height("lg")).toBe(36)
    await expect(height("lg")).toBe(buttonHeight("Save large"))
    await expect(
      canvas.getByRole("textbox", { name: "Disabled" })
    ).toBeDisabled()
    const readOnly = canvas.getByRole("textbox", { name: "Read only" })
    await userEvent.type(readOnly, "{Backspace}")
    await expect(readOnly).toHaveValue("081-234-5678")
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Card" })
    await expect(input.getBoundingClientRect().width).toBe(128)
    await expect(input).toHaveValue("4242 4242 4242 4242")
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const code = canvas.getByRole("textbox", { name: "Code" })
    await expect(code).toHaveAttribute("data-slot", "input")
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
  }),
}

export const EmptyMaskWarns: Story = {
  args: { mask: "" },
  beforeEach: silenceWarnings,
  render: () => (
    <div className="grid w-56 gap-2">
      <MaskedInput mask="---" aria-label="Broken" />
      <MaskedInput mask="##" defaultValue="12" aria-label="Whole" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Broken" })).toBeVisible()
    // No slot is not every slot filled. The full field is the control.
    await expect(
      canvas.getByRole("textbox", { name: "Broken" })
    ).not.toHaveAttribute("data-complete")
    await expect(
      canvas.getByRole("textbox", { name: "Whole" })
    ).toHaveAttribute("data-complete")
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('mask "---" has no slots')
    )
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
}

/** Waits for the transitions running on `element`, so that colours are final. */
async function settled(element: Element) {
  await Promise.all(element.getAnimations().map((motion) => motion.finished))
}

const controlSizes = ["default", "lg"] as const

// Runs in every style: at either `controlSize`, the masked input has Input's
// box, padding and text, at rest and focused.
// Runs in every style. A type="text" input in a right-to-left page shows the
// groups of digits in reverse order; the masked input keeps them left to right
// without forcing a direction. The caret offset at a point shows the order the
// eye sees: the control proves the measurement tells the two orders apart.
function caretOffsetAt(input: HTMLInputElement, x: number) {
  const { top, height } = input.getBoundingClientRect()
  const position = document.caretPositionFromPoint(x, top + height / 2)
  return position?.offsetNode === input ? position.offset : null
}

/** The offsets 2px inside the content box, from its left and right edges. */
function edgeOffsets(input: HTMLInputElement) {
  const { left, right } = input.getBoundingClientRect()
  const style = getComputedStyle(input)
  const start =
    left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft)
  const end =
    right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight)
  return {
    left: caretOffsetAt(input, start + 2),
    right: caretOffsetAt(input, end - 2),
  }
}

export const RightToLeft: Story = {
  args: { mask: masks.card },
  render: () => (
    <div dir="rtl" className="grid w-64 gap-3">
      <MaskedInput
        mask={masks.card}
        defaultValue="4444333322221111"
        aria-label="البطاقة"
      />
      <Input
        defaultValue="4444 3333 2222 1111"
        aria-label="Plain input"
        className="[unicode-bidi:normal]"
      />
      <Input
        defaultValue="4444 3333 2222 1111"
        aria-label="Plaintext element"
        className="[unicode-bidi:plaintext]"
      />
      <MaskedInput mask={masks.card} dir="rtl" aria-label="Own direction" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const card = canvas.getByRole("textbox", {
      name: "البطاقة",
    }) as HTMLInputElement
    const plain = canvas.getByRole("textbox", {
      name: "Plain input",
    }) as HTMLInputElement
    const plaintext = canvas.getByRole("textbox", {
      name: "Plaintext element",
    }) as HTMLInputElement
    const own = canvas.getByRole("textbox", { name: "Own direction" })
    await expect(card).toHaveValue("4444 3333 2222 1111")

    // The control: the plain input reverses the groups, so its left edge is
    // after its right edge in the text. This proves the measurement can tell
    // the two orders apart.
    const control = edgeOffsets(plain)
    await expect(control.left).not.toBeNull()
    await expect(control.right).not.toBeNull()
    await expect(control.left!).toBeGreaterThan(control.right!)

    const masked = edgeOffsets(card)
    await expect(masked.left).not.toBeNull()
    await expect(masked.right).not.toBeNull()
    await expect(masked.left!).toBeLessThan(masked.right!)

    // Aligned to the end of the right-to-left page; the control is not.
    await expect(getComputedStyle(card).textAlign).toBe("right")
    await expect(getComputedStyle(plain).textAlign).not.toBe("right")

    // The placeholder reads plaintext too: unlike the control, whose
    // `unicode-bidi` is set on the element only.
    await expect(getComputedStyle(card, "::placeholder").unicodeBidi).toBe(
      "plaintext"
    )
    await expect(
      getComputedStyle(plaintext, "::placeholder").unicodeBidi
    ).not.toBe("plaintext")

    // No forced direction; the caller's still wins.
    await expect(card).not.toHaveAttribute("dir")
    await expect(own).toHaveAttribute("dir", "rtl")
  }),
}

export const MaskedInputMatchesInput: Story = {
  args: { mask: masks.thaiMobile },
  render: () => (
    <div className="grid w-64 gap-3">
      {controlSizes.map((controlSize) => (
        <Fragment key={controlSize}>
          <MaskedInput
            mask={masks.thaiMobile}
            controlSize={controlSize}
            aria-label={`masked ${controlSize}`}
            defaultValue="0812345678"
          />
          <Input
            controlSize={controlSize}
            aria-label={`input ${controlSize}`}
            defaultValue="081-234-5678"
          />
        </Fragment>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const input = (name: string) => canvas.getByRole("textbox", { name })
    const box = (element: Element) => {
      const { height } = element.getBoundingClientRect()
      const { padding, fontSize, lineHeight, borderWidth, borderRadius } =
        getComputedStyle(element)
      return {
        height,
        padding,
        fontSize,
        lineHeight,
        borderWidth,
        borderRadius,
      }
    }
    // sera has no focus ring: its focus shows on the bottom border.
    const ring = (element: Element) => {
      const { boxShadow, borderTopColor, borderBottomColor, backgroundColor } =
        getComputedStyle(element)
      return { boxShadow, borderTopColor, borderBottomColor, backgroundColor }
    }
    for (const controlSize of controlSizes) {
      const masked = input(`masked ${controlSize}`)
      const plain = input(`input ${controlSize}`)
      await expect(box(masked), controlSize).toEqual(box(plain))
      const resting = ring(masked)
      await expect(resting, controlSize).toEqual(ring(plain))
      const focused = []
      for (const element of [masked, plain]) {
        element.focus()
        await expect(element).toHaveFocus()
        await settled(element)
        focused.push(ring(element))
      }
      await expect(focused[0], controlSize).toEqual(focused[1])
      // Guards against two inputs that both show nothing on focus.
      await expect(focused[0], controlSize).not.toEqual(resting)
    }
    // Guards against a `controlSize` that reaches neither of them.
    await expect(box(input("masked lg")).height).toBeGreaterThan(
      box(input("masked default")).height
    )
  },
}

// Runs in every style: MaskedInput keeps Input's data-slot, which sera's
// cn-button-group reads to pad an input in a group (`*:data-[slot=input]`).
export const InButtonGroup: Story = {
  args: { mask: masks.thaiMobile },
  render: () => (
    <div className="grid w-72 justify-items-start gap-3">
      <ButtonGroup aria-label="Masked search">
        <MaskedInput
          mask={masks.thaiMobile}
          aria-label="masked"
          defaultValue="0812345678"
        />
        <Button variant="outline">Call</Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Plain search">
        <Input aria-label="grouped" defaultValue="081-234-5678" />
        <Button variant="outline">Send</Button>
      </ButtonGroup>
      <Input aria-label="alone" defaultValue="081-234-5678" />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = (name: string) => canvas.getByRole("textbox", { name })
    const padding = (name: string) => {
      const { paddingLeft, paddingRight } = getComputedStyle(input(name))
      return [paddingLeft, paddingRight]
    }
    await expect(padding("masked")).toEqual(padding("grouped"))
    if (__ATHENE_STYLE__ === "sera") {
      // Only sera has the rule; its input has no padding outside a group.
      await expect(padding("alone")).toEqual(["0px", "0px"])
      await expect(padding("masked")).toEqual(["16px", "16px"])
    }
    await expect(input("masked")).toHaveAttribute("data-slot", "input")
  },
}

// Runs in every style. In a Field with Base UI's Field.Root props, FieldLabel
// names the input and the Field's invalid state reaches it. The play ends on a
// valid, filled field, which is what axe then checks.
export const InConnectedField: Story = {
  args: { mask: masks.thaiMobile },
  render: () => (
    <form className="grid w-72 gap-4" data-testid="connected-form">
      <Field name="mobile" validationMode="onBlur">
        <FieldLabel>Mobile</FieldLabel>
        <MaskedInput mask={masks.thaiMobile} type="tel" />
        <FieldError match="patternMismatch">Enter all 10 digits.</FieldError>
      </Field>
      <Field name="office">
        <FieldLabel>Office</FieldLabel>
        <MaskedInput mask={masks.thaiLandline} type="tel" />
      </Field>
    </form>
  ),
  play: async ({ canvas, canvasElement }) => {
    const mobile = canvas.getByRole("textbox", { name: "Mobile" })
    const office = canvas.getByRole("textbox", { name: "Office" })
    for (const [text, input] of [
      ["Mobile", mobile],
      ["Office", office],
    ] as const) {
      const label = canvas.getByText(text)
      await expect(input.id, text).not.toBe("")
      await expect(label, text).toHaveAttribute("for", input.id)
    }
    const ids = [...canvasElement.querySelectorAll("[id]")].map(({ id }) => id)
    await expect(new Set(ids).size).toBe(ids.length)

    // sera draws the bottom border only.
    const border = () => getComputedStyle(mobile).borderBottomColor
    const resting = border()
    await userEvent.click(canvas.getByText("Mobile"))
    await expect(mobile).toHaveFocus()
    await userEvent.keyboard("0812")
    await userEvent.tab()
    await expect(mobile).toHaveAttribute("aria-invalid", "true")
    await expect(mobile).toHaveAccessibleDescription("Enter all 10 digits.")
    await expect(office).not.toHaveAttribute("aria-invalid")
    await settled(mobile)
    await expect(border()).not.toBe(resting)

    await userEvent.type(mobile, "345678")
    await userEvent.tab()
    await expect(mobile).toHaveValue("081-234-5678")
    await expect(mobile).not.toHaveAttribute("aria-invalid")
    await settled(mobile)
    await expect(border()).toBe(resting)

    // The Field's name is the input's name, so the formatted text is
    // submitted once under it, not a second time under another name.
    const form = canvas.getByTestId("connected-form") as HTMLFormElement
    const data = new FormData(form)
    await expect(data.getAll("mobile")).toEqual(["081-234-5678"])
    await expect(data.getAll("office")).toEqual([""])
    await expect([...data.keys()]).toEqual(["mobile", "office"])
  },
}

// A form's own reset puts the input back to its starting text. React does not
// see that change, so the mask has to follow the form.
export const NativeFormReset: Story = {
  args: { mask: masks.thaiMobile },
  render: () => (
    <form className="grid w-64 gap-3" data-testid="reset-form">
      <MaskedInput
        mask={masks.thaiMobile}
        type="tel"
        name="phone"
        aria-label="Mobile"
        defaultValue="0812"
      />
      <MaskedInput
        mask={masks.thaiMobile}
        type="tel"
        name="other"
        aria-label="Other"
      />
    </form>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const form = canvas.getByTestId("reset-form") as HTMLFormElement
    const input = canvas.getByRole("textbox", { name: "Mobile" })
    const other = canvas.getByRole("textbox", { name: "Other" })
    await expect(input).toHaveValue("081-2")
    await expect(input).not.toHaveAttribute("data-complete")

    await userEvent.click(input)
    await userEvent.keyboard("345678")
    await expect(input).toHaveValue("081-234-5678")
    await expect(input).toHaveAttribute("data-complete", "true")
    await userEvent.type(other, "0899")

    form.reset()
    await waitFor(() => expect(input).toHaveValue("081-2"))
    await expect(input).not.toHaveAttribute("data-complete")
    await expect(other).toHaveValue("")
    await expect(new FormData(form).get("phone")).toBe("081-2")

    // Typing after the reset continues from the starting value.
    await userEvent.click(input)
    await userEvent.keyboard("3")
    await expect(input).toHaveValue("081-23")
  }),
}

// A reset the caller prevents (React's `onReset`, which runs after the mask's
// own listener) leaves the form as it was, and so the mask too.
export const PreventedFormReset: Story = {
  args: { mask: masks.thaiMobile },
  render: () => (
    <div className="grid w-64 gap-3">
      <form data-testid="kept-form" onReset={(event) => event.preventDefault()}>
        <MaskedInput
          mask={masks.thaiMobile}
          type="tel"
          aria-label="Kept"
          defaultValue="0812"
        />
      </form>
      <form data-testid="reset-form">
        <MaskedInput
          mask={masks.thaiMobile}
          type="tel"
          aria-label="Reset"
          defaultValue="0812"
        />
      </form>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const kept = canvas.getByRole("textbox", { name: "Kept" })
    const reset = canvas.getByRole("textbox", { name: "Reset" })
    await userEvent.type(kept, "345")
    await userEvent.type(reset, "345")
    await expect(kept).toHaveValue("081-234-5")
    ;(canvas.getByTestId("kept-form") as HTMLFormElement).reset()
    ;(canvas.getByTestId("reset-form") as HTMLFormElement).reset()
    // The control: the form nobody prevented goes back to its start.
    await waitFor(() => expect(reset).toHaveValue("081-2"))
    await wait(50)
    await expect(kept).toHaveValue("081-234-5")
  }),
}

// While an input method composes text it is not the mask's to rewrite; the
// mask is applied once, when the composition ends.
export const ImeComposition: Story = {
  args: { mask: masks.thaiMobile },
  render: function Example() {
    const [log, setLog] = useState<string[]>([])
    return (
      <div className="grid w-64 gap-3">
        <MaskedInput
          mask={masks.thaiMobile}
          type="tel"
          aria-label="Mobile"
          onValueChange={(raw) => setLog((all) => [...all, raw])}
        />
        <output className="text-sm text-muted-foreground">
          {log.join(",")}
        </output>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("textbox", {
      name: "Mobile",
    }) as HTMLInputElement
    const status = canvas.getByRole("status")
    input.focus()

    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value"
    )!.set!
    function compose(text: string) {
      setter.call(input, text)
      input.setSelectionRange(text.length, text.length)
      input.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          inputType: "insertCompositionText",
          isComposing: true,
          data: text,
        })
      )
    }

    input.dispatchEvent(
      new CompositionEvent("compositionstart", { bubbles: true })
    )
    compose("0812")
    await expect(input).toHaveValue("0812")
    await expect(input.selectionStart).toBe(4)
    compose("08123")
    await expect(input).toHaveValue("08123")
    await expect(input.selectionStart).toBe(5)
    await expect(status).toHaveTextContent("")

    input.dispatchEvent(
      new CompositionEvent("compositionend", { bubbles: true, data: "08123" })
    )
    await waitFor(() => expect(input).toHaveValue("081-23"))
    await expect(input.selectionStart).toBe(6)
    await expect(status).toHaveTextContent("08123")
    await expect(status.textContent).toBe("08123")

    // Typing after the composition goes on from there, with the mask applied.
    await userEvent.keyboard("4")
    await expect(input).toHaveValue("081-234")
  }),
}

export const Matrix: Story = {
  args: { mask: masks.thaiMobile },
  render: () => (
    <div className="grid w-64 gap-2">
      {controlSizes.map((controlSize) => (
        <Fragment key={controlSize}>
          <MaskedInput
            mask={masks.thaiMobile}
            controlSize={controlSize}
            type="tel"
            aria-label={`${controlSize} empty`}
          />
          <MaskedInput
            mask={masks.thaiId}
            controlSize={controlSize}
            aria-label={`${controlSize} filled`}
            defaultValue="1103700000003"
          />
          <MaskedInput
            mask={masks.card}
            controlSize={controlSize}
            aria-label={`${controlSize} invalid`}
            aria-invalid
            defaultValue="4242"
          />
          <MaskedInput
            mask={masks.thaiLandline}
            controlSize={controlSize}
            aria-label={`${controlSize} disabled`}
            defaultValue="021234567"
            disabled
          />
          <MaskedInput
            mask="AAA-####"
            controlSize={controlSize}
            aria-label={`${controlSize} read only`}
            defaultValue="abc2345"
            readOnly
          />
        </Fragment>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
