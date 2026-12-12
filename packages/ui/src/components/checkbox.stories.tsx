import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { CheckboxGroup } from "@base-ui/react/checkbox-group"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Checkbox } from "@athene-x/ui/components/checkbox"
import {
  Field,
  FieldError,
  FieldItem,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { Label } from "@athene-x/ui/components/label"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Checkbox",
  component: Checkbox,
} satisfies Meta<typeof Checkbox>

export default meta
type Story = StoryObj<typeof meta>

export const FormControl: Story = {
  render: () => (
    <form
      aria-label="Invitation settings"
      className="flex min-h-9 items-center gap-2"
    >
      <Checkbox id="newsletter" name="newsletter" value="yes" />
      <Label htmlFor="newsletter">Send an invitation</Label>
    </form>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const checkbox = canvas.getByRole("checkbox", {
      name: "Send an invitation",
    })
    const form = canvas.getByRole<HTMLFormElement>("form", {
      name: "Invitation settings",
    })
    await expect(new FormData(form).has("newsletter")).toBe(false)
    await userEvent.tab()
    await expect(checkbox).toHaveFocus()
    await expect(getComputedStyle(checkbox).boxShadow).not.toBe("none")
    await userEvent.keyboard(" ")
    await expect(checkbox).toBeChecked()
    await expect(new FormData(form).get("newsletter")).toBe("yes")
    await userEvent.click(canvas.getByText("Send an invitation"))
    await expect(checkbox).not.toBeChecked()
  }),
}

// The a11y fix: while the checkbox is announced as "mixed", its indicator
// shows a minus, not upstream's check. (In development IconPlaceholder is
// Tabler, whose svg names its icon in a class.)
export const Mixed: Story = {
  render: function MixedExample() {
    const [state, setState] = React.useState<boolean | "mixed">("mixed")
    return (
      <Checkbox
        aria-label="Select all customers"
        indeterminate={state === "mixed"}
        checked={state === true}
        onCheckedChange={setState}
      />
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const checkbox = canvas.getByRole("checkbox")
    await expect(checkbox).toBePartiallyChecked()
    const mixed = checkbox.querySelectorAll("svg")
    await expect(mixed).toHaveLength(1)
    await expect(mixed[0]).toHaveClass("tabler-icon-minus")
    await expect(mixed[0]!.getBoundingClientRect().width).toBeGreaterThan(0)
    await userEvent.click(checkbox)
    await expect(checkbox).toBeChecked()
    await expect(checkbox).not.toBePartiallyChecked()
    const checked = checkbox.querySelectorAll("svg")
    await expect(checked).toHaveLength(1)
    await expect(checked[0]).toHaveClass("tabler-icon-check")
  }),
}

// A parent checkbox of Base UI's CheckboxGroup is indeterminate from the
// group's state, without the prop: the minus follows the state.
export const MixedParent: Story = {
  render: function MixedParentExample() {
    const [value, setValue] = React.useState(["email"])
    return (
      <CheckboxGroup
        aria-label="Notifications"
        allValues={["email", "sms"]}
        value={value}
        onValueChange={setValue}
        className="flex gap-3"
      >
        <Checkbox parent aria-label="All notifications" />
        <Checkbox value="email" aria-label="Email" />
        <Checkbox value="sms" aria-label="SMS" />
      </CheckboxGroup>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const parent = canvas.getByRole("checkbox", { name: "All notifications" })
    await expect(parent).toBePartiallyChecked()
    await expect(parent.querySelector("svg")).toHaveClass("tabler-icon-minus")
    await userEvent.click(canvas.getByRole("checkbox", { name: "SMS" }))
    await expect(parent).toBeChecked()
    await expect(parent.querySelector("svg")).toHaveClass("tabler-icon-check")
  }),
}

export const DisabledAndReadOnly: Story = {
  render: () => (
    <div className="flex gap-4">
      <Checkbox disabled defaultChecked aria-label="Permission unavailable" />
      <Checkbox readOnly defaultChecked aria-label="Permission required" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const disabled = canvas.getByRole("checkbox", {
      name: "Permission unavailable",
    })
    const readOnly = canvas.getByRole("checkbox", {
      name: "Permission required",
    })
    await expect(disabled).toHaveAttribute("aria-disabled", "true")
    await userEvent.tab()
    await expect(readOnly).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(readOnly).toBeChecked()
  }),
}

const onCheckedChange = fn()

export const Callbacks: Story = {
  beforeEach: () => onCheckedChange.mockClear(),
  render: () => (
    <div className="flex gap-4">
      <Checkbox
        defaultChecked
        aria-label="Email updates"
        onCheckedChange={(checked) => onCheckedChange(checked)}
      />
      <Checkbox
        disabled
        aria-label="SMS updates"
        onCheckedChange={(checked) => onCheckedChange(checked)}
      />
      <Checkbox
        readOnly
        aria-label="Security alerts"
        onCheckedChange={(checked) => onCheckedChange(checked)}
      />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const email = canvas.getByRole("checkbox", { name: "Email updates" })
    const sms = canvas.getByRole("checkbox", { name: "SMS updates" })
    const alerts = canvas.getByRole("checkbox", { name: "Security alerts" })
    await expect(email).toHaveAttribute("data-slot", "checkbox")
    // Upstream's checkbox has no data-size, so ours adds none.
    await expect(email).not.toHaveAttribute("data-size")

    await userEvent.click(email)
    await expect(email).not.toBeChecked()
    await userEvent.keyboard(" ")
    await expect(email).toBeChecked()
    await expect(onCheckedChange.mock.calls).toEqual([[false], [true]])

    // Disabled and read-only checkboxes don't change or report a change.
    await userEvent.click(sms, { pointerEventsCheck: 0 })
    await expect(sms).not.toBeChecked()
    await userEvent.tab()
    await expect(alerts).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(alerts).not.toBeChecked()
    await expect(onCheckedChange).toHaveBeenCalledTimes(2)
  }),
}

export const Invalid: Story = {
  render: function Example() {
    const [accepted, setAccepted] = React.useState(false)
    return (
      <Field invalid={!accepted} className="w-64">
        <FieldItem>
          <Checkbox required checked={accepted} onCheckedChange={setAccepted} />
          <FieldLabel>Accept the terms</FieldLabel>
        </FieldItem>
        <FieldError
          errors={accepted ? [] : [{ message: "Accept the terms to go on." }]}
        />
      </Field>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const checkbox = canvas.getByRole("checkbox", { name: "Accept the terms" })
    await expect(checkbox).toHaveAttribute("aria-invalid", "true")
    await expect(checkbox).toHaveAttribute("aria-required", "true")
    await expect(checkbox).toHaveAccessibleDescription(
      "Accept the terms to go on."
    )
    const invalidBorder = getComputedStyle(checkbox).borderTopColor

    await userEvent.click(canvas.getByText("Accept the terms"))
    await expect(checkbox).toBeChecked()
    await expect(checkbox).not.toHaveAttribute("aria-invalid")
    // The error leaves after its exit transition.
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
    await expect(getComputedStyle(checkbox).borderTopColor).not.toBe(
      invalidBorder
    )
  }),
}

// Upstream's checkbox, copied from its checkbox.tsx (scripts/replicas.test.ts
// keeps the copy equal), to compare with.
// upstream-replica: checkbox Checkbox
function UpstreamCheckbox({
  className,
  ...props
}: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "cn-checkbox peer relative shrink-0 outline-none after:absolute after:-inset-x-3 after:-inset-y-2 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="cn-checkbox-indicator grid place-content-center text-current transition-none"
      >
        <IconPlaceholder
          lucide="CheckIcon"
          tabler="IconCheck"
          hugeicons="Tick02Icon"
          phosphor="CheckIcon"
          remixicon="RiCheckLine"
        />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}
// end upstream-replica

// No `indeterminate` case: there ours shows a minus on purpose (the a11y
// fix, asserted in Mixed).
const upstreamCases = [
  { name: "unchecked", props: {} },
  { name: "checked", props: { defaultChecked: true } },
  { name: "disabled", props: { disabled: true, defaultChecked: true } },
  { name: "invalid", props: { "aria-invalid": true } },
  {
    name: "invalid checked",
    props: { "aria-invalid": true, defaultChecked: true },
  },
] satisfies { name: string; props: CheckboxPrimitive.Root.Props }[]

/**
 * Runs in every style. With upstream's props only, Checkbox renders as
 * upstream's: the same element with the same class and attributes, and the
 * same computed style and box, indicator and icon included.
 */
export const CheckboxMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamCases.map(({ name, props }, index) => (
        <div key={name} className="flex items-start gap-4">
          <div data-testid={`ours-${index}`} className="flex">
            <Checkbox aria-label={`${name} ours`} {...props} />
          </div>
          <div data-testid={`upstream-${index}`} className="flex">
            <UpstreamCheckbox aria-label={`${name} upstream`} {...props} />
          </div>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, { name }] of upstreamCases.entries()) {
      const ours = canvas.getByTestId(`ours-${index}`)
      const theirs = canvas.getByTestId(`upstream-${index}`)
      // The checkbox and Base UI's hidden input after it. The input is
      // placed against the page, not the wrapper, so its box is compared
      // through its attributes only.
      await expect(ours.children.length, name).toBe(theirs.children.length)
      const checkbox = ours.querySelector<HTMLElement>("[data-slot=checkbox]")!
      const upstream = theirs.querySelector<HTMLElement>(
        "[data-slot=checkbox]"
      )!
      await expect(checkbox.className, name).toBe(upstream.className)
      await expect(new Set(checkbox.getAttributeNames()), name).toEqual(
        new Set(upstream.getAttributeNames())
      )
      const indicator = checkbox.querySelector("[data-slot=checkbox-indicator]")
      const upstreamIndicator = upstream.querySelector(
        "[data-slot=checkbox-indicator]"
      )
      await expect(indicator?.outerHTML, name).toBe(
        upstreamIndicator?.outerHTML
      )
      await expect(
        new Set(ours.querySelector("input")!.getAttributeNames()),
        name
      ).toEqual(new Set(theirs.querySelector("input")!.getAttributeNames()))
      await expectSameSnapshot(snapshot(checkbox), snapshot(upstream))
    }
  },
}

/**
 * Runs in every style. `lg` is one spacing step larger than upstream's box
 * and its icon half a step larger; no prop is upstream's size; the caller's
 * className wins over `lg`.
 */
export const CheckboxSizeInEveryStyle: Story = {
  render: () => (
    <div className="flex items-start gap-4">
      <Checkbox defaultChecked aria-label="default" />
      <UpstreamCheckbox defaultChecked aria-label="upstream" />
      <Checkbox size="lg" defaultChecked aria-label="lg" />
      <Checkbox
        size="lg"
        defaultChecked
        className="size-8"
        aria-label="caller"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const box = (name: string) =>
      canvas.getByRole("checkbox", { name }).getBoundingClientRect()
    const icon = (name: string) =>
      canvas
        .getByRole("checkbox", { name })
        .querySelector("svg")!
        .getBoundingClientRect()

    // One spacing step is 4px; half a step is 2px.
    await expect(box("lg").width).toBe(box("default").width + 4)
    await expect(box("lg").height).toBe(box("default").height + 4)
    await expect(icon("lg").width).toBe(icon("default").width + 2)

    await expect([box("default").width, box("default").height]).toEqual([
      box("upstream").width,
      box("upstream").height,
    ])
    await expect(icon("default").width).toBe(icon("upstream").width)

    await expect([box("caller").width, box("caller").height]).toEqual([32, 32])
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-fit grid-cols-5 gap-4">
      {(["default", "lg"] as const).map((size) => (
        <React.Fragment key={size}>
          <Checkbox size={size} aria-label={`${size} unchecked`} />
          <Checkbox size={size} defaultChecked aria-label={`${size} checked`} />
          <Checkbox size={size} indeterminate aria-label={`${size} mixed`} />
          <Checkbox
            size={size}
            disabled
            defaultChecked
            aria-label={`${size} disabled`}
          />
          <Checkbox size={size} aria-invalid aria-label={`${size} invalid`} />
        </React.Fragment>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
