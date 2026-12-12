import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import { OTPInput, OTPInputContext, REGEXP_ONLY_DIGITS } from "input-otp"
import * as React from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Field, FieldLabel } from "@athene-x/ui/components/field"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@athene-x/ui/components/input-otp"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  silenceWarnings,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/InputOTP",
  component: InputOTP,
  args: { maxLength: 4, children: <FourSlots /> },
} satisfies Meta<typeof InputOTP>

export default meta
type Story = StoryObj<typeof meta>

const complete = fn()

function SixSlots() {
  return (
    <InputOTPGroup>
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <InputOTPSlot key={index} index={index} />
      ))}
    </InputOTPGroup>
  )
}

function FourSlots() {
  return (
    <InputOTPGroup>
      {[0, 1, 2, 3].map((index) => (
        <InputOTPSlot key={index} index={index} />
      ))}
    </InputOTPGroup>
  )
}

// Upstream's InputOTP has no digit pattern, input mode or maxLength default,
// so each example passes them.
export const Entry: Story = {
  args: {
    onComplete: complete,
    maxLength: 6,
    pattern: REGEXP_ONLY_DIGITS,
    inputMode: "numeric",
    "aria-label": "Verification code",
    children: <SixSlots />,
  },
  beforeEach: () => complete.mockClear(),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Verification code" })
    await expect(input).toHaveAttribute("inputmode", "numeric")
    await userEvent.tab()
    await expect(input).toHaveFocus()
    const slots = canvasElement.querySelectorAll("[data-slot=input-otp-slot]")
    await expect(slots).toHaveLength(6)
    await waitFor(() => expect(slots[0]).toHaveAttribute("data-active", "true"))
    await userEvent.type(input, "1a23456")
    await expect(input).toHaveValue("123456")
    await expect(complete).toHaveBeenCalledWith("123456")
    await expect(slots[5]).toHaveTextContent("6")
  }),
}

export const Grouped: Story = {
  render: () => (
    <InputOTP
      maxLength={4}
      codeLabel="รหัสยืนยัน"
      pasteTransformer={(code) => code.replaceAll(" ", "")}
    >
      <InputOTPGroup>
        <InputOTPSlot index={0} />
        <InputOTPSlot index={1} />
      </InputOTPGroup>
      <InputOTPSeparator />
      <InputOTPGroup>
        <InputOTPSlot index={2} />
        <InputOTPSlot index={3} />
      </InputOTPGroup>
    </InputOTP>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "รหัสยืนยัน" })
    await userEvent.tab()
    await expect(input).toHaveFocus()
    await userEvent.paste("12 34")
    await expect(input).toHaveValue("1234")
    await expect(
      canvasElement.querySelector("[data-slot=input-otp-separator]")
    ).toHaveAttribute("role", "separator")
    await userEvent.keyboard("{Backspace}")
    await expect(input).toHaveValue("123")
  }),
}

export const States: Story = {
  render: () => (
    <div className="grid gap-3">
      <InputOTP
        maxLength={4}
        codeLabel="Expired code"
        aria-invalid="true"
        aria-describedby="expired"
      >
        <FourSlots />
      </InputOTP>
      <p id="expired">Enter a new code.</p>
      <InputOTP maxLength={4} codeLabel="Unavailable code" disabled>
        <FourSlots />
      </InputOTP>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Expired code" })
    await expect(input).toBeInvalid()
    await expect(input).toHaveAccessibleDescription("Enter a new code.")
    await expect(
      canvas.getByRole("textbox", { name: "Unavailable code" })
    ).toBeDisabled()
  }),
}

export const Labelled: Story = {
  render: () => (
    <div className="grid gap-3">
      <label htmlFor="backup-code">Backup code</label>
      <InputOTP id="backup-code" maxLength={4}>
        <FourSlots />
      </InputOTP>
      <p id="sms-code-label">SMS code</p>
      <InputOTP aria-labelledby="sms-code-label" maxLength={4}>
        <FourSlots />
      </InputOTP>
      <InputOTP aria-label="Email code" maxLength={4}>
        <FourSlots />
      </InputOTP>
      <InputOTP codeLabel="App code" maxLength={4}>
        <FourSlots />
      </InputOTP>
      <Field>
        <FieldLabel htmlFor="field-code">Field code</FieldLabel>
        <InputOTP id="field-code" maxLength={4}>
          <FourSlots />
        </InputOTP>
      </Field>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const backup = canvas.getByRole("textbox", { name: "Backup code" })
    await expect(backup).not.toHaveAttribute("aria-label")
    await userEvent.click(canvas.getByText("Backup code"))
    await expect(backup).toHaveFocus()
    const sms = canvas.getByRole("textbox", { name: "SMS code" })
    await expect(sms).not.toHaveAttribute("aria-label")
    await expect(
      canvas.getByRole("textbox", { name: "Email code" })
    ).toHaveAttribute("aria-label", "Email code")
    await expect(
      canvas.getByRole("textbox", { name: "App code" })
    ).toHaveAttribute("aria-label", "App code")
    await expect(
      canvas.getByRole("textbox", { name: "Field code" })
    ).not.toHaveAttribute("aria-label")
  }),
}

export const Controlled: Story = {
  render: function Example() {
    const [code, setCode] = React.useState("12")
    return (
      <div className="grid gap-3">
        <InputOTP
          maxLength={4}
          value={code}
          onChange={setCode}
          aria-label="Verification code"
        >
          <FourSlots />
        </InputOTP>
        <Button
          variant="outline"
          className="justify-self-start"
          onClick={() => setCode("")}
        >
          Clear code
        </Button>
        <output>{code}</output>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Verification code" })
    const slots = canvasElement.querySelectorAll("[data-slot=input-otp-slot]")
    await expect(input).toHaveValue("12")
    await expect(slots[1]).toHaveTextContent("2")
    await expect(slots[2]!.textContent).toBe("")
    await userEvent.clear(input)
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement()
    await userEvent.type(input, "5678")
    await expect(input).toHaveValue("5678")
    await expect(canvas.getByRole("status")).toHaveTextContent("5678")
    await expect(slots[3]).toHaveTextContent("8")
    await userEvent.click(canvas.getByRole("button", { name: "Clear code" }))
    await expect(input).toHaveValue("")
    for (const slot of slots) await expect(slot.textContent).toBe("")
  }),
}

export const IdWithoutLabelWarns: Story = {
  beforeEach: silenceWarnings,
  render: () => (
    <div className="grid gap-3">
      <label htmlFor="named-code">Named code</label>
      <InputOTP id="named-code" maxLength={4}>
        <FourSlots />
      </InputOTP>
      {/* Hidden, so axe does not look for the name this input lacks. */}
      <div hidden>
        <InputOTP id="unnamed-code" maxLength={4}>
          <FourSlots />
        </InputOTP>
      </div>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(
      canvas.getByRole("textbox", { name: "Named code" })
    ).toBeVisible()
    await waitFor(() => expect(console.warn).toHaveBeenCalledOnce())
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringMatching(/^InputOTP: .*"unnamed-code"/)
    )
  }),
}

// Upstream's input-otp, copied from its input-otp.tsx
// (scripts/replicas.test.ts keeps the copy equal), to compare with.
// upstream-replica: input-otp InputOTP InputOTPGroup InputOTPSlot InputOTPSeparator
function UpstreamInputOTP({
  className,
  containerClassName,
  ...props
}: React.ComponentProps<typeof OTPInput> & {
  containerClassName?: string
}) {
  return (
    <OTPInput
      data-slot="input-otp"
      containerClassName={cn(
        "cn-input-otp flex items-center has-disabled:opacity-50",
        containerClassName
      )}
      spellCheck={false}
      className={cn(
        "cn-input-otp-input disabled:cursor-not-allowed",
        className
      )}
      {...props}
    />
  )
}

function UpstreamInputOTPGroup({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-otp-group"
      className={cn("cn-input-otp-group flex items-center", className)}
      {...props}
    />
  )
}

function UpstreamInputOTPSlot({
  index,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  index: number
}) {
  const inputOTPContext = React.useContext(OTPInputContext)
  const { char, hasFakeCaret, isActive } = inputOTPContext?.slots[index] ?? {}

  return (
    <div
      data-slot="input-otp-slot"
      data-active={isActive}
      className={cn(
        "cn-input-otp-slot relative flex items-center justify-center data-[active=true]:z-10",
        className
      )}
      {...props}
    >
      {char}
      {hasFakeCaret && (
        <div className="cn-input-otp-caret pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="cn-input-otp-caret-line" />
        </div>
      )}
    </div>
  )
}

function UpstreamInputOTPSeparator({ ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-otp-separator"
      className="cn-input-otp-separator flex items-center"
      role="separator"
      {...props}
    >
      <IconPlaceholder
        lucide="MinusIcon"
        tabler="IconMinus"
        hugeicons="MinusSignIcon"
        phosphor="MinusIcon"
        remixicon="RiSubtractLine"
      />
    </div>
  )
}
// end upstream-replica

const upstreamCases = [
  {
    name: "grouped",
    maxLength: 6,
    value: "12",
    disabled: false,
    invalid: false,
  },
  {
    name: "full",
    maxLength: 6,
    value: "123456",
    disabled: false,
    invalid: false,
  },
  {
    name: "disabled",
    maxLength: 6,
    value: "123456",
    disabled: true,
    invalid: false,
  },
  {
    name: "invalid",
    maxLength: 6,
    value: "000000",
    disabled: false,
    invalid: true,
  },
  {
    name: "html size",
    maxLength: 4,
    value: "",
    disabled: false,
    invalid: false,
    size: 4,
  },
] satisfies {
  name: string
  maxLength: number
  value: string
  disabled: boolean
  invalid: boolean
  size?: number
}[]

function slotsOf(
  maxLength: number,
  Slot: typeof InputOTPSlot,
  invalid: boolean
) {
  return Array.from({ length: maxLength }, (_, index) => (
    <Slot key={index} index={index} aria-invalid={invalid || undefined} />
  ))
}

/**
 * Runs in every style. With upstream's props only, InputOTP renders as
 * upstream's: the same elements with the same classes and attributes, and the
 * same computed style and box.
 */
export const InputOTPMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamCases.map((one, index) => (
        <div key={one.name} className="grid grid-cols-[20rem_20rem] gap-2">
          <div data-testid={`ours-${index}`} className="flex">
            <InputOTP
              aria-label={`${one.name} ours`}
              maxLength={one.maxLength}
              value={one.value}
              disabled={one.disabled}
              size={"size" in one ? one.size : undefined}
              onChange={() => {}}
            >
              <InputOTPGroup>
                {slotsOf(one.maxLength, InputOTPSlot, one.invalid)}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <div data-testid={`upstream-${index}`} className="flex">
            <UpstreamInputOTP
              aria-label={`${one.name} upstream`}
              maxLength={one.maxLength}
              value={one.value}
              disabled={one.disabled}
              size={"size" in one ? one.size : undefined}
              onChange={() => {}}
            >
              <UpstreamInputOTPGroup>
                {slotsOf(
                  one.maxLength,
                  UpstreamInputOTPSlot as typeof InputOTPSlot,
                  one.invalid
                )}
              </UpstreamInputOTPGroup>
            </UpstreamInputOTP>
          </div>
        </div>
      ))}
      <div className="grid grid-cols-[20rem_20rem] gap-2">
        <div data-testid="ours-separator" className="flex">
          <InputOTP aria-label="separator ours" maxLength={4}>
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
            </InputOTPGroup>
            <InputOTPSeparator />
            <InputOTPGroup>
              <InputOTPSlot index={2} />
              <InputOTPSlot index={3} />
            </InputOTPGroup>
          </InputOTP>
        </div>
        <div data-testid="upstream-separator" className="flex">
          <UpstreamInputOTP aria-label="separator upstream" maxLength={4}>
            <UpstreamInputOTPGroup>
              <UpstreamInputOTPSlot index={0} />
              <UpstreamInputOTPSlot index={1} />
            </UpstreamInputOTPGroup>
            <UpstreamInputOTPSeparator />
            <UpstreamInputOTPGroup>
              <UpstreamInputOTPSlot index={2} />
              <UpstreamInputOTPSlot index={3} />
            </UpstreamInputOTPGroup>
          </UpstreamInputOTP>
        </div>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const names = [...upstreamCases.map((one) => one.name), "separator"]
    for (const [index, name] of names.entries()) {
      const key = name === "separator" ? name : String(index)
      const ours = canvas.getByTestId(`ours-${key}`)
      const theirs = canvas.getByTestId(`upstream-${key}`)
      const classes = (root: HTMLElement) =>
        [root, ...root.querySelectorAll("*")].map((part) => [
          part.tagName,
          part.className,
          new Set(
            part.getAttributeNames().filter((name) => name !== "aria-label")
          ),
        ])
      await expect(classes(ours), name).toEqual(classes(theirs))
      // input-otp adds a <noscript> that has no box of its own; it is the
      // same in both, and a snapshot of it only repeats where it sits.
      for (const root of [ours, theirs]) {
        for (const part of root.querySelectorAll("noscript")) part.remove()
      }
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

/**
 * Runs in every style. `lg` makes the slots as high as the style's
 * `Button size="lg"` (and as wide: a slot is square); no prop is upstream's
 * size; the HTML `size` attribute still reaches the `<input>`. A class on a
 * slot does not win over `lg`: the name sits on the container and reaches the
 * slots through a selector (README).
 */
export const InputOTPSizeInEveryStyle: Story = {
  render: () => (
    <div className="grid w-80 gap-2">
      <InputOTP aria-label="default" maxLength={4}>
        <FourSlots />
      </InputOTP>
      <UpstreamInputOTP aria-label="upstream" maxLength={4}>
        <UpstreamInputOTPGroup>
          {[0, 1, 2, 3].map((index) => (
            <UpstreamInputOTPSlot key={index} index={index} />
          ))}
        </UpstreamInputOTPGroup>
      </UpstreamInputOTP>
      <div className="flex items-start gap-2">
        <InputOTP controlSize="lg" aria-label="lg" maxLength={4}>
          <FourSlots />
        </InputOTP>
        <Button size="lg">Save</Button>
      </div>
      <InputOTP
        controlSize="lg"
        containerClassName="**:data-[slot=input-otp-slot]:size-12"
        aria-label="container class"
        maxLength={4}
      >
        <FourSlots />
      </InputOTP>
    </div>
  ),
  play: async ({ canvas }) => {
    const slot = (name: string) =>
      canvas
        .getByRole("textbox", { name })
        .closest("[data-input-otp-container]")!
        .querySelector("[data-slot=input-otp-slot]")!
    const box = (name: string) => slot(name).getBoundingClientRect()

    await expect(box("lg").height).toBe(
      canvas.getByRole("button", { name: "Save" }).getBoundingClientRect()
        .height
    )
    await expect(box("lg").width).toBe(box("lg").height)
    await expect(box("lg").height).toBeGreaterThan(box("default").height)
    await expect(box("default").height).toBe(box("upstream").height)
    await expect(box("default").width).toBe(box("upstream").width)
    // A class on the container (the README's way) sizes the slots over `lg`.
    await expect(box("container class").height).toBe(48)
    await expect(box("container class").width).toBe(48)
  },
}

// Review Focus 2: a copy of `<OTPInput size={20} …>` typechecks and keeps the
// HTML attribute, with or without `controlSize`.
export const HtmlSizeAttribute: Story = {
  render: () => (
    <div className="grid gap-2">
      <InputOTP size={20} controlSize="lg" aria-label="Postcode" maxLength={4}>
        <FourSlots />
      </InputOTP>
      <InputOTP size={20} aria-label="Reference" maxLength={4}>
        <FourSlots />
      </InputOTP>
    </div>
  ),
  play: async ({ canvas }) => {
    const postcode = canvas.getByRole("textbox", { name: "Postcode" })
    await expect(postcode).toHaveAttribute("size", "20")
    await expect(
      canvas.getByRole("textbox", { name: "Reference" })
    ).toHaveAttribute("size", "20")
    await expect(postcode).not.toHaveAttribute("controlSize")
    await expect(postcode).not.toHaveAttribute("controlsize")
    // controlSize sets no data-size.
    await expect(
      postcode.closest("[data-input-otp-container]")
    ).not.toHaveAttribute("data-size")
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-80 gap-2">
      {(["default", "lg"] as const).map((controlSize) => (
        <React.Fragment key={controlSize}>
          <InputOTP
            controlSize={controlSize}
            aria-label={`${controlSize} empty`}
            maxLength={4}
          >
            <FourSlots />
          </InputOTP>
          <InputOTP
            controlSize={controlSize}
            aria-label={`${controlSize} filled`}
            maxLength={4}
            defaultValue="12"
          >
            <FourSlots />
          </InputOTP>
          <InputOTP
            controlSize={controlSize}
            aria-label={`${controlSize} disabled`}
            maxLength={4}
            disabled
          >
            <FourSlots />
          </InputOTP>
        </React.Fragment>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
