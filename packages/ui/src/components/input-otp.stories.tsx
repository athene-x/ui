import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Direction } from "@athene-x/ui/components/direction"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@athene-x/ui/components/input-otp"

const meta = {
  title: "Components/InputOTP",
  component: InputOTP,
} satisfies Meta<typeof InputOTP>

export default meta
type Story = StoryObj<typeof meta>

const complete = fn()

export const Entry: Story = {
  args: { onComplete: complete },
  beforeEach: () => complete.mockClear(),
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Verification code" })
    await expect(input).toHaveAttribute("autocomplete", "one-time-code")
    await expect(input).toHaveAttribute("inputmode", "numeric")
    await userEvent.tab()
    await expect(input).toHaveFocus()
    const slots = canvasElement.querySelectorAll("[data-slot=input-otp-slot]")
    await expect(slots).toHaveLength(6)
    await waitFor(() => expect(slots[0]).toHaveAttribute("data-active"))
    await expect(getComputedStyle(slots[0]!).boxShadow).not.toBe("none")
    await userEvent.type(input, "1a23456")
    await expect(input).toHaveValue("123456")
    await expect(complete).toHaveBeenCalledWith("123456")
    await expect(slots[5]).toHaveTextContent("6")
  },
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
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "รหัสยืนยัน" })
    await userEvent.tab()
    await expect(input).toHaveFocus()
    await userEvent.paste("12 34")
    await expect(input).toHaveValue("1234")
    await expect(
      canvasElement.querySelector("[data-slot=input-otp-separator]")
    ).toHaveAttribute("aria-hidden", "true")
    await userEvent.keyboard("{Backspace}")
    await expect(input).toHaveValue("123")
  },
}

export const States: Story = {
  render: () => (
    <div className="grid gap-3">
      <InputOTP
        codeLabel="Expired code"
        aria-invalid="true"
        aria-describedby="expired"
      />
      <p id="expired">Enter a new code.</p>
      <InputOTP codeLabel="Unavailable code" disabled />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Expired code" })
    await expect(input).toBeInvalid()
    await expect(input).toHaveAccessibleDescription("Enter a new code.")
    await expect(
      canvas.getByRole("textbox", { name: "Unavailable code" })
    ).toBeDisabled()
  },
}

export const Labelled: Story = {
  render: () => (
    <div className="grid gap-3">
      <label htmlFor="backup-code">Backup code</label>
      <InputOTP id="backup-code" maxLength={4} />
      <p id="sms-code-label">SMS code</p>
      <InputOTP aria-labelledby="sms-code-label" maxLength={4} />
      <InputOTP aria-label="Email code" maxLength={4} />
    </div>
  ),
  play: async ({ canvas }) => {
    // The fallback name is left out when a label or id can name the input.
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
      canvas.queryByRole("textbox", { name: "Verification code" })
    ).toBeNull()
  },
}

export const Controlled: Story = {
  render: function Example() {
    const [code, setCode] = useState("12")
    return (
      <div className="grid gap-3">
        <InputOTP maxLength={4} value={code} onChange={setCode} />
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
  play: async ({ canvas, canvasElement }) => {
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
    await expect(slots[0]).toHaveAttribute("aria-hidden", "true")
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="grid gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <Direction
          key={theme}
          direction="rtl"
          data-theme={theme}
          className="w-40 bg-background p-2"
        >
          <InputOTP size="sm" maxLength={4} codeLabel={theme} />
        </Direction>
      ))}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const wrappers = [
      ...canvasElement.querySelectorAll("[data-slot=input-otp-wrapper]"),
    ]
    await expect(
      wrappers.map(
        (wrapper) =>
          getComputedStyle(wrapper.querySelector("[data-slot=input-otp-slot]")!)
            .borderTopWidth
      )
    ).toEqual(["2px", "1px", "1px"])
    const first = canvas.getByRole("textbox", { name: "bold" })
    await userEvent.type(first, "12")
    const [a, b] = wrappers[0]!.querySelectorAll("[data-slot=input-otp-slot]")
    await expect(a).toHaveTextContent("1")
    await expect(b).toHaveTextContent("2")
    await expect(a!.getBoundingClientRect().left).toBeLessThan(
      b!.getBoundingClientRect().left
    )
    await expect(a!.getBoundingClientRect().height).toBe(32)
  },
}

export const IdWithoutLabelWarns: Story = {
  parameters: {
    a11y: { config: { rules: [{ id: "label", enabled: false }] } },
  },
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <div className="grid gap-3">
      <label htmlFor="named-code">Named code</label>
      <InputOTP id="named-code" maxLength={4} />
      <InputOTP id="unnamed-code" maxLength={4} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("textbox", { name: "Named code" })
    ).toBeVisible()
    await waitFor(() => expect(console.warn).toHaveBeenCalledOnce())
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringMatching(/^InputOTP: .*"unnamed-code"/)
    )
  },
}
