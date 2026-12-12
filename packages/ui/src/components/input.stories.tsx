import { Field } from "@base-ui/react/field"
import { Input as InputPrimitive } from "@base-ui/react/input"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { expect, fn, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Input",
  component: Input,
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

// Legacy's `sm` is upstream's input (no prop), legacy's `default` is `lg`,
// and legacy's `lg` is not kept (one step above upstream, plan B3).
export const Sizes: Story = {
  render: () => (
    <div className="grid max-w-xs gap-2">
      <Input aria-label="default" placeholder="Customer name" />
      <Input controlSize="lg" aria-label="lg" placeholder="Customer name" />
      <Input size={12} aria-label="Native width" />
      <Button size="lg">Save</Button>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const size = (name: string) =>
      canvas.getByRole("textbox", { name }).getBoundingClientRect().height
    // nova: cn-input is h-8, cn-button-size-lg is h-9.
    await expect(size("default")).toBe(32)
    await expect(size("lg")).toBe(
      canvas.getByRole("button").getBoundingClientRect().height
    )
    await expect(size("lg")).toBe(36)
    await expect(
      canvas.getByRole("textbox", { name: "Native width" })
    ).toHaveAttribute("size", "12")
  }),
}

// Review Focus 2: a copy of shadcn's `<Input size={20} />` typechecks and
// keeps the HTML attribute, with or without `controlSize`.
export const HtmlSizeAttribute: Story = {
  render: () => (
    <div className="grid max-w-xs gap-2">
      <Input size={20} controlSize="lg" aria-label="Postcode" />
      <Input size={20} aria-label="Reference" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const postcode = canvas.getByRole("textbox", { name: "Postcode" })
    await expect(postcode).toHaveAttribute("size", "20")
    await expect(postcode.getBoundingClientRect().height).toBe(36)
    await expect(
      canvas.getByRole("textbox", { name: "Reference" })
    ).toHaveAttribute("size", "20")
    // controlSize is a prop, not an attribute.
    await expect(postcode).not.toHaveAttribute("controlSize")
    await expect(postcode).not.toHaveAttribute("controlsize")
  }),
}

export const Controlled: Story = {
  render: function ControlledExample() {
    const [value, setValue] = React.useState("")
    return (
      <div className="grid w-48 gap-2">
        <Label htmlFor="search-company">ค้นหาบริษัท</Label>
        <Input
          id="search-company"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          type="search"
        />
        <output>{value}</output>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const search = canvas.getByRole("searchbox", { name: "ค้นหาบริษัท" })
    await userEvent.tab()
    await expect(search).toHaveFocus()
    await expect(getComputedStyle(search).boxShadow).not.toBe("none")
    await userEvent.type(search, "Acme")
    await expect(search).toHaveValue("Acme")
    await expect(canvas.getByRole("status")).toHaveTextContent("Acme")
  }),
}

const valueChange = fn()

export const UncontrolledInForm: Story = {
  beforeEach: () => {
    valueChange.mockClear()
  },
  render: function Example() {
    const [submitted, setSubmitted] = React.useState("")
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
          onChange={(event) => valueChange(event.target.value)}
        />
        <output>{submitted}</output>
      </form>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
  }),
}

export const FileInput: Story = {
  render: () => (
    <div className="grid max-w-xs gap-2">
      <Label htmlFor="receipt">Receipt</Label>
      <Input id="receipt" type="file" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const receipt = canvas.getByLabelText<HTMLInputElement>("Receipt")
    const file = new File(["Demo receipt"], "receipt.txt", {
      type: "text/plain",
    })
    await userEvent.upload(receipt, file)
    await expect(receipt.files?.[0]?.name).toBe("receipt.txt")
  }),
}

// Upstream's input, copied from its input.tsx (scripts/replicas.test.ts keeps
// the copy equal), to compare with.
// upstream-replica: input Input
function UpstreamInput({
  className,
  type,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "cn-input w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

const upstreamCases = [
  { name: "text", props: { placeholder: "Customer name" } },
  { name: "value", props: { defaultValue: "Acme" } },
  { name: "invalid", props: { "aria-invalid": true, defaultValue: "wrong" } },
  { name: "disabled", props: { disabled: true } },
  { name: "html size", props: { size: 12 } },
  { name: "file", props: { type: "file" } },
] satisfies { name: string; props: React.ComponentProps<"input"> }[]

/**
 * Runs in every style. With upstream's props only, Input renders as
 * upstream's: the same element with the same class and attributes, and the
 * same computed style and box.
 */
export const InputMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamCases.map(({ name, props }, index) => (
        <div
          key={name}
          className="grid grid-cols-[14rem_14rem] items-start gap-2"
        >
          <div data-testid={`ours-${index}`} className="flex">
            <Input aria-label={`${name} ours`} {...props} />
          </div>
          <div data-testid={`upstream-${index}`} className="flex">
            <UpstreamInput aria-label={`${name} upstream`} {...props} />
          </div>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, { name }] of upstreamCases.entries()) {
      const ours = canvas.getByTestId(`ours-${index}`)
      const theirs = canvas.getByTestId(`upstream-${index}`)
      await expect(ours.childNodes, name).toHaveLength(1)
      const input = ours.firstElementChild!
      const upstream = theirs.firstElementChild!
      await expect(input.className, name).toBe(upstream.className)
      await expect(new Set(input.getAttributeNames()), name).toEqual(
        new Set(upstream.getAttributeNames())
      )
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

/**
 * Runs in every style. `lg` is as high as the style's `Button size="lg"`, with
 * half a step more padding than upstream's input (none where upstream has
 * none); no prop is upstream's size; the caller's className wins over `lg`.
 */
export const InputSizeInEveryStyle: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      <Input aria-label="default" />
      <UpstreamInput aria-label="upstream" />
      <div className="flex items-start gap-2">
        <Input controlSize="lg" aria-label="lg" />
        <Button size="lg">Save</Button>
      </div>
      <Input controlSize="lg" className="h-12 px-1" aria-label="caller" />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = (name: string) => canvas.getByRole("textbox", { name })
    const height = (name: string) => input(name).getBoundingClientRect().height
    const paddingLeft = (name: string) =>
      Number.parseFloat(getComputedStyle(input(name)).paddingLeft)

    await expect(height("lg")).toBe(
      canvas.getByRole("button", { name: "Save" }).getBoundingClientRect()
        .height
    )
    await expect(height("lg")).toBeGreaterThan(height("default"))
    if (paddingLeft("default") === 0) {
      await expect(paddingLeft("lg")).toBe(0)
    } else {
      await expect(paddingLeft("lg")).toBe(paddingLeft("default") + 2)
    }

    await expect(height("default")).toBe(height("upstream"))
    await expect(getComputedStyle(input("default")).padding).toBe(
      getComputedStyle(input("upstream")).padding
    )

    await expect(height("caller")).toBe(48)
    await expect(paddingLeft("caller")).toBe(4)
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      {(["default", "lg"] as const).map((controlSize) => (
        <React.Fragment key={controlSize}>
          <Input
            controlSize={controlSize}
            aria-label={`${controlSize} empty`}
          />
          <Input
            controlSize={controlSize}
            aria-label={`${controlSize} placeholder`}
            placeholder="Customer name"
          />
          <Input
            controlSize={controlSize}
            aria-label={`${controlSize} invalid`}
            aria-invalid
            defaultValue="wrong"
          />
          <Input
            controlSize={controlSize}
            aria-label={`${controlSize} disabled`}
            disabled
          />
          <Input
            controlSize={controlSize}
            aria-label={`${controlSize} file`}
            type="file"
          />
        </React.Fragment>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
