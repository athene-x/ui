import { Field } from "@base-ui/react/field"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"

const meta = {
  title: "Components/Input",
  component: Input,
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

export const Sizes: Story = {
  render: () => (
    <div className="grid max-w-xs gap-2">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Input
          key={size}
          size={size}
          aria-label={size}
          placeholder="Customer name"
        />
      ))}
      <Input size={12} aria-label="Native width" />
      <Button>Save</Button>
    </div>
  ),
  play: async ({ canvas }) => {
    const size = (name: string) =>
      canvas.getByRole("textbox", { name }).getBoundingClientRect().height
    await expect(size("sm")).toBe(32)
    await expect(size("default")).toBe(
      canvas.getByRole("button").getBoundingClientRect().height
    )
    await expect(size("lg")).toBe(40)
    await expect(
      canvas.getByRole("textbox", { name: "Native width" })
    ).toHaveAttribute("size", "12")
  },
}

export const Controlled: Story = {
  render: function ControlledExample() {
    const [value, setValue] = useState("")
    return (
      <div className="grid w-48 gap-2">
        <Label htmlFor="search-company">ค้นหาบริษัท</Label>
        <Input
          id="search-company"
          value={value}
          onValueChange={setValue}
          type="search"
        />
        <output>{value}</output>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const search = canvas.getByRole("searchbox", { name: "ค้นหาบริษัท" })
    await userEvent.tab()
    await expect(search).toHaveFocus()
    await expect(getComputedStyle(search).boxShadow).not.toBe("none")
    await userEvent.type(search, "Acme")
    await expect(search).toHaveValue("Acme")
    await expect(canvas.getByRole("status")).toHaveTextContent("Acme")
  },
}

const valueChange = fn()

export const UncontrolledInForm: Story = {
  beforeEach: () => {
    valueChange.mockClear()
  },
  render: function Example() {
    const [submitted, setSubmitted] = useState("")
    return (
      <form
        aria-label="Rename"
        className="grid w-40 gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          setSubmitted(
            String(new FormData(event.currentTarget).get("workspace"))
          )
        }}
      >
        <Input
          name="workspace"
          aria-label="Workspace"
          defaultValue="Acme"
          required
          className="font-mono"
          onValueChange={(value) => valueChange(value)}
        />
        <output>{submitted}</output>
      </form>
    )
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Workspace" })
    await expect(input).toHaveAttribute("data-slot", "input")
    await expect(getComputedStyle(input).fontFamily).toMatch(/mono/i)
    await expect(input.getBoundingClientRect().width).toBe(160)
    await userEvent.type(input, " Inc")
    await expect(valueChange).toHaveBeenLastCalledWith("Acme Inc")
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByRole("status")).toHaveTextContent("Acme Inc")
    await userEvent.clear(input)
    await expect(valueChange).toHaveBeenLastCalledWith("")
    await expect(input).toBeInvalid()
  },
}

export const States: Story = {
  render: () => (
    <div className="grid max-w-xs gap-2">
      <Field.Root invalid>
        <Field.Label>Work email</Field.Label>
        <Input type="email" defaultValue="wrong" />
        <Field.Error match>Enter your work email address.</Field.Error>
      </Field.Root>
      <Input readOnly defaultValue="AC-103" aria-label="Customer number" />
      <Input disabled aria-label="Disabled" />
    </div>
  ),
  play: async ({ canvas }) => {
    const email = canvas.getByRole("textbox", { name: "Work email" })
    await expect(email).toBeInvalid()
    await expect(email).toHaveAccessibleDescription(
      "Enter your work email address."
    )
    const readOnly = canvas.getByRole("textbox", { name: "Customer number" })
    await userEvent.type(readOnly, "4")
    await expect(readOnly).toHaveValue("AC-103")
    const disabled = canvas.getByRole("textbox", { name: "Disabled" })
    await expect(disabled).toBeDisabled()
    await expect(getComputedStyle(disabled).cursor).toBe("not-allowed")
  },
}

export const FileInput: Story = {
  render: () => (
    <div className="grid max-w-xs gap-2">
      <Label htmlFor="receipt">Receipt</Label>
      <Input id="receipt" type="file" />
    </div>
  ),
  play: async ({ canvas }) => {
    const receipt = canvas.getByLabelText<HTMLInputElement>("Receipt")
    await expect(
      getComputedStyle(receipt, "::file-selector-button").cursor
    ).toBe("pointer")
    const file = new File(["Demo receipt"], "receipt.txt", {
      type: "text/plain",
    })
    await userEvent.upload(receipt, file)
    await expect(receipt.files?.[0]?.name).toBe("receipt.txt")
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="w-36 bg-background p-2">
          <Input aria-label={theme} placeholder="Workspace name" />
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
    await expect(
      new Set(inputs.map((input) => getComputedStyle(input).backgroundColor))
        .size
    ).toBe(3)
  },
}
