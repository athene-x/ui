import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { expect, fn, userEvent } from "storybook/test"

import { Label } from "@athene-x/ui/components/label"
import { Textarea } from "@athene-x/ui/components/textarea"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Textarea",
  component: Textarea,
  args: { "aria-label": "Customer notes" },
} satisfies Meta<typeof Textarea>

export default meta
type Story = StoryObj<typeof meta>

// Upstream's textarea grows with its text (field-sizing-content) from its
// minimum height and has no maximum; the caller's max-h-24 caps it here.
export const AutoGrow: Story = {
  args: { className: "max-h-24" },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const notes = canvas.getByRole("textbox", { name: "Customer notes" })
    const before = notes.getBoundingClientRect().height
    // nova: upstream's min-h-16.
    await expect(before).toBe(64)
    await userEvent.tab()
    await expect(notes).toHaveFocus()
    await expect(getComputedStyle(notes).boxShadow).not.toBe("none")
    await userEvent.type(notes, "a{Enter}b{Enter}c{Enter}d{Enter}e{Enter}f")
    await expect(notes).toHaveValue("a\nb\nc\nd\ne\nf")
    await expect(notes.getBoundingClientRect().height).toBe(96)
    await expect(notes.scrollHeight).toBeGreaterThan(notes.clientHeight)
  }),
}

// `rows` is 4: with autoGrow off the height follows `rows`, but upstream's
// min-h-16 still holds, and two rows (legacy's value) are below it.
export const ManualRows: Story = {
  args: {
    autoGrow: false,
    rows: 4,
    render: <textarea className="w-32" />,
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const notes = canvas.getByRole("textbox")
    const style = getComputedStyle(notes)
    await expect(notes).toHaveAttribute("rows", "4")
    await expect(notes).toHaveAttribute("data-slot", "textarea")
    await expect(notes.getBoundingClientRect().width).toBe(128)
    await expect(style.resize).toBe("vertical")
    // nova: upstream's px-2.5.
    await expect(style.paddingLeft).toBe("10px")
    const height = notes.getBoundingClientRect().height
    await expect(height).toBeGreaterThan(64)
    await userEvent.type(notes, "a{Enter}b{Enter}c{Enter}d{Enter}e{Enter}f")
    await expect(notes.getBoundingClientRect().height).toBe(height)
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const notes = canvas.getByRole("textbox", { name: "Work notes" })
    await expect(notes).toBeInvalid()
    await expect(notes).toHaveAccessibleDescription("Add a handover note.")
    const archived = canvas.getByRole("textbox", { name: "Archived notes" })
    await userEvent.type(archived, "Tuesday")
    await expect(archived).toHaveValue("Called on Monday.")
    await expect(
      canvas.getByRole("textbox", { name: "Draft notes" })
    ).toBeDisabled()
  }),
}

export const Controlled: Story = {
  args: { onChange: fn(), maxLength: 12 },
  render: function ControlledExample(args) {
    const [value, setValue] = React.useState("call back")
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
  play: referencePlay<Story["play"]>(async ({ args, canvas }) => {
    const notes = canvas.getByRole("textbox", { name: "Customer notes" })
    await expect(notes).toHaveAttribute("data-slot", "textarea")
    await expect(notes).toHaveValue("call back")
    await userEvent.type(notes, " now and later")
    await expect(notes).toHaveValue("CALL BACK NO")
    await expect(canvas.getByText("12 of 12")).toBeVisible()
    await expect(args.onChange).toHaveBeenCalledTimes(3)
  }),
}

// The render element's own props win and class names merge.
export const CustomElement: Story = {
  args: {
    id: "notes",
    className: "font-mono",
    render: <textarea id="handover-notes" className="w-40" />,
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const notes = canvas.getByRole("textbox", { name: "Customer notes" })
    await expect(notes.tagName).toBe("TEXTAREA")
    await expect(notes).toHaveAttribute("data-slot", "textarea")
    await expect(notes).toHaveAttribute("id", "handover-notes")
    await expect(notes).toHaveClass("font-mono", "w-40", "min-h-16")
    await expect(notes).not.toHaveClass("w-full")
    await expect(notes.getBoundingClientRect().width).toBe(160)
  }),
}

// Upstream's textarea, copied from its textarea.tsx (scripts/replicas.test.ts
// keeps the copy equal), to compare with.
// upstream-replica: textarea Textarea
function UpstreamTextarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "cn-textarea flex field-sizing-content min-h-16 w-full outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

const upstreamCases = [
  { name: "empty", props: {} },
  { name: "placeholder", props: { placeholder: "Add a handover note" } },
  {
    name: "long text",
    props: { defaultValue: "Called on Monday.\nCall back on Friday.\nDone." },
  },
  { name: "rows", props: { rows: 6 } },
  { name: "invalid", props: { "aria-invalid": true, defaultValue: "x" } },
  { name: "disabled", props: { disabled: true } },
] satisfies { name: string; props: React.ComponentProps<"textarea"> }[]

/**
 * Runs in every style. With upstream's props only, Textarea renders as
 * upstream's: the same element with the same class and attributes, and the
 * same computed style and box.
 */
export const TextareaMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamCases.map(({ name, props }, index) => (
        <div
          key={name}
          className="grid grid-cols-[14rem_14rem] items-start gap-2"
        >
          <div data-testid={`ours-${index}`} className="flex">
            <Textarea aria-label={`${name} ours`} {...props} />
          </div>
          <div data-testid={`upstream-${index}`} className="flex">
            <UpstreamTextarea aria-label={`${name} upstream`} {...props} />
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
      const textarea = ours.firstElementChild!
      const upstream = theirs.firstElementChild!
      await expect(textarea.className, name).toBe(upstream.className)
      await expect(new Set(textarea.getAttributeNames()), name).toEqual(
        new Set(upstream.getAttributeNames())
      )
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

/**
 * Runs in every style. `lg` is taller than upstream's textarea (min-h-20
 * against min-h-16) with half a step more padding (none where upstream has
 * none); no prop is upstream's size; the caller's className wins over `lg`.
 */
export const TextareaSizeInEveryStyle: Story = {
  render: () => (
    <div className="grid w-64 items-start gap-2">
      <Textarea aria-label="default" />
      <UpstreamTextarea aria-label="upstream" />
      <Textarea size="lg" aria-label="lg" />
      <Textarea size="lg" className="min-h-24 px-1" aria-label="caller" />
    </div>
  ),
  play: async ({ canvas }) => {
    const textarea = (name: string) => canvas.getByRole("textbox", { name })
    const height = (name: string) =>
      textarea(name).getBoundingClientRect().height
    const paddingLeft = (name: string) =>
      Number.parseFloat(getComputedStyle(textarea(name)).paddingLeft)

    await expect(height("lg")).toBeGreaterThan(height("default"))
    await expect(getComputedStyle(textarea("lg")).minHeight).toBe("80px")
    if (paddingLeft("default") === 0) {
      await expect(paddingLeft("lg")).toBe(0)
    } else {
      await expect(paddingLeft("lg")).toBe(paddingLeft("default") + 2)
    }

    await expect(height("default")).toBe(height("upstream"))
    await expect(getComputedStyle(textarea("default")).padding).toBe(
      getComputedStyle(textarea("upstream")).padding
    )

    await expect(height("caller")).toBe(96)
    await expect(paddingLeft("caller")).toBe(4)
  },
}

/**
 * Runs in every style: several styles' cn-textarea has `resize-none`, which
 * `autoGrow={false}` must win over. The height follows `rows` and stays put
 * while the text grows.
 */
export const AutoGrowOffInEveryStyle: Story = {
  render: () => (
    <div className="grid w-64 items-start gap-2">
      <Textarea aria-label="fixed" autoGrow={false} rows={6} />
      <Textarea aria-label="fixed lg" autoGrow={false} rows={6} size="lg" />
    </div>
  ),
  play: async ({ canvas }) => {
    for (const name of ["fixed", "fixed lg"]) {
      const notes = canvas.getByRole("textbox", { name })
      const style = getComputedStyle(notes)
      await expect(style.resize, name).toBe("vertical")
      await expect(style.getPropertyValue("field-sizing"), name).toBe("fixed")
      await expect(notes, name).not.toHaveClass("field-sizing-content")
      const height = notes.getBoundingClientRect().height
      await userEvent.type(
        notes,
        "a{Enter}b{Enter}c{Enter}d{Enter}e{Enter}f{Enter}g{Enter}h{Enter}i"
      )
      await expect(notes.getBoundingClientRect().height, name).toBe(height)
      await expect(notes.scrollHeight, name).toBeGreaterThan(notes.clientHeight)
    }
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      {(["default", "lg"] as const).flatMap((size) =>
        [true, false].map((autoGrow) => (
          <React.Fragment key={`${size}-${autoGrow}`}>
            <Textarea
              size={size}
              autoGrow={autoGrow}
              aria-label={`${size} ${autoGrow ? "auto" : "fixed"} placeholder`}
              placeholder="Add a handover note"
            />
            <Textarea
              size={size}
              autoGrow={autoGrow}
              aria-label={`${size} ${autoGrow ? "auto" : "fixed"} invalid`}
              aria-invalid
              defaultValue="Called on Monday."
            />
            <Textarea
              size={size}
              autoGrow={autoGrow}
              aria-label={`${size} ${autoGrow ? "auto" : "fixed"} disabled`}
              disabled
            />
          </React.Fragment>
        ))
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
