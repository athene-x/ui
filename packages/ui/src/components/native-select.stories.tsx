import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { expect, fn, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@athene-x/ui/components/field"
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@athene-x/ui/components/native-select"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/NativeSelect",
  component: NativeSelect,
} satisfies Meta<typeof NativeSelect>

export default meta
type Story = StoryObj<typeof meta>

const change = fn()

const options = (
  <>
    <NativeSelectOption value="">Choose a workspace</NativeSelectOption>
    <NativeSelectOptGroup label="Team workspaces">
      <NativeSelectOption value="sales">Sales</NativeSelectOption>
      <NativeSelectOption value="ops">Operations</NativeSelectOption>
      <NativeSelectOption value="archive" disabled>
        Archive
      </NativeSelectOption>
    </NativeSelectOptGroup>
  </>
)

export const Selection: Story = {
  beforeEach: () => change.mockClear(),
  render: () => (
    <NativeSelect
      aria-label="Workspace"
      defaultValue=""
      onChange={change}
      required
    >
      {options}
    </NativeSelect>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Workspace" })
    await expect(select).toBeInvalid()
    await userEvent.tab()
    await expect(select).toHaveFocus()
    await expect(getComputedStyle(select).boxShadow).not.toBe("none")
    await userEvent.selectOptions(select, "ops")
    await expect(select).toHaveValue("ops")
    await expect(change).toHaveBeenCalledOnce()
    await expect(select).toBeValid()
    await expect(canvas.getByRole("option", { name: "Archive" })).toBeDisabled()
  }),
}

// `sm` and `default` are upstream's; `lg` is ours and is one step above
// upstream's default (plan B3: no step above `lg`). The width comes from
// `className` on the wrapper, which is upstream's `w-fit` element.
export const Sizes: Story = {
  render: () => (
    <div className="grid w-32 gap-3">
      {(["sm", "default", "lg"] as const).map((size) => (
        <NativeSelect
          key={size}
          size={size}
          className="w-full"
          aria-label={size}
          defaultValue=""
        >
          {options}
        </NativeSelect>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const selects = canvas.getAllByRole("combobox")
    // nova: sm is h-7, default h-8, lg is as high as cn-button-size-lg (h-9).
    await expect(
      selects.map((select) => select.getBoundingClientRect().height)
    ).toEqual([28, 32, 36])
    await expect(
      selects.map((select) => select.getAttribute("data-size"))
    ).toEqual(["sm", "default", "lg"])
    for (const select of selects) {
      await expect(select.getBoundingClientRect().width).toBe(128)
      await expect(select.parentElement?.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true"
      )
    }
  }),
}

// A number is the row count of the native `size` attribute. Above 1 the
// select is a listbox, without the arrow; `multiple` alone stays upstream's.
export const Multiple: Story = {
  render: () => (
    <div className="grid gap-3">
      <NativeSelect
        aria-label="Workspaces"
        multiple
        size={3}
        defaultValue={["sales"]}
      >
        {options}
      </NativeSelect>
      <NativeSelect aria-label="Single list" size={3}>
        {options}
      </NativeSelect>
      <NativeSelect aria-label="Multiple only" multiple>
        {options}
      </NativeSelect>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const select = canvas.getByRole("listbox", { name: "Workspaces" })
    await expect(select).toHaveAttribute("size", "3")
    await expect(select).toHaveAttribute("data-size", "default")
    await expect(select.parentElement?.querySelector("svg")).toBeNull()
    // Three rows tall, not the height of a dropdown.
    await expect(select.getBoundingClientRect().height).toBeGreaterThan(48)
    await userEvent.selectOptions(select, "ops")
    await expect(select).toHaveValue(["sales", "ops"])

    const single = canvas.getByRole("listbox", { name: "Single list" })
    await expect(single).toHaveAttribute("size", "3")
    await expect(single.parentElement?.querySelector("svg")).toBeNull()

    // `multiple` without a row count is upstream's: no size attribute, and
    // the arrow stays.
    const multiple = canvas.getByRole("listbox", { name: "Multiple only" })
    await expect(multiple).not.toHaveAttribute("size")
    await expect(multiple.parentElement?.querySelector("svg")).not.toBeNull()
  }),
}

export const Controlled: Story = {
  render: function Example() {
    const [workspace, setWorkspace] = React.useState("sales")
    return (
      <div className="grid w-48 gap-2">
        <NativeSelect
          aria-label="Workspace"
          value={workspace}
          onChange={(event) => setWorkspace(event.target.value)}
        >
          {options}
        </NativeSelect>
        <output>{workspace}</output>
        <Button variant="outline" onClick={() => setWorkspace("")}>
          Clear
        </Button>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Workspace" })
    await expect(select).toHaveValue("sales")
    await userEvent.selectOptions(select, "ops")
    await expect(select).toHaveValue("ops")
    await expect(canvas.getByRole("status")).toHaveTextContent("ops")
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }))
    await expect(select).toHaveValue("")
    await expect(select).toHaveDisplayValue("Choose a workspace")
  }),
}

// `className` is upstream's: it lands on the wrapper. `selectClassName` and
// `render` are for the `<select>`.
export const SelectClassName: Story = {
  render: () => (
    <div className="grid gap-3">
      <NativeSelect
        aria-label="Plan"
        aria-invalid="true"
        size={1}
        className="w-40"
        selectClassName="font-medium"
        defaultValue=""
        // oxlint-disable-next-line jsx-a11y/control-has-associated-label
        render={<select id="plan" className="italic" />}
      >
        {options}
      </NativeSelect>
      <NativeSelect aria-label="Region" className="w-40">
        {options}
      </NativeSelect>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const plan = canvas.getByLabelText("Plan")
    const region = canvas.getByRole("combobox", { name: "Region" })
    const wrapper = plan.parentElement!
    await expect(wrapper).toHaveAttribute("data-slot", "native-select-wrapper")
    await expect(wrapper.getBoundingClientRect().width).toBe(160)
    // className is on the wrapper, selectClassName and render on the select.
    await expect(wrapper).not.toHaveClass("font-medium")
    await expect(plan).toHaveAttribute("data-slot", "native-select")
    await expect(plan).toHaveAttribute("id", "plan")
    await expect(plan).toHaveClass("font-medium", "italic")
    await expect(plan).toBeInvalid()
    await expect(getComputedStyle(plan).borderTopColor).not.toBe(
      getComputedStyle(region).borderTopColor
    )
    // A size of 1 is still a dropdown: default look and height, arrow kept.
    await expect(plan).toHaveAttribute("size", "1")
    await expect(plan).toHaveAttribute("data-size", "default")
    await expect(plan.getBoundingClientRect().height).toBe(
      region.getBoundingClientRect().height
    )
    await expect(
      wrapper.querySelector('[data-slot="native-select-icon"]')
    ).toBeVisible()
    await expect(region).not.toHaveAttribute("size")
    await expect(
      canvas.getAllByRole("option", { name: "Sales" })[0]
    ).toHaveAttribute("data-slot", "native-select-option")
  }),
}

// NativeSelect is not a Base UI control, so a Field does not connect it: the
// label is linked with `htmlFor` and `id`.
export const InField: Story = {
  render: () => (
    <Field className="w-56">
      <FieldLabel htmlFor="workspace">Workspace</FieldLabel>
      <NativeSelect id="workspace" size="lg" defaultValue="">
        {options}
      </NativeSelect>
      <FieldDescription>Where the report is filed.</FieldDescription>
    </Field>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Workspace" })
    await expect(select).toHaveAttribute("data-size", "lg")
    await userEvent.click(canvas.getByText("Workspace"))
    await expect(select).toHaveFocus()
  }),
}

// Upstream's native select, copied from its native-select.tsx
// (scripts/replicas.test.ts keeps the copy equal), to compare with.
type UpstreamNativeSelectProps = Omit<
  React.ComponentProps<"select">,
  "size"
> & {
  size?: "sm" | "default"
}

// upstream-replica: native-select NativeSelect
function UpstreamNativeSelect({
  className,
  size = "default",
  ...props
}: UpstreamNativeSelectProps) {
  return (
    <div
      className={cn(
        "cn-native-select-wrapper group/native-select relative w-fit has-[select:disabled]:opacity-50",
        className
      )}
      data-slot="native-select-wrapper"
      data-size={size}
    >
      <select
        data-slot="native-select"
        data-size={size}
        className="cn-native-select outline-none disabled:pointer-events-none disabled:cursor-not-allowed"
        {...props}
      />
      <IconPlaceholder
        lucide="ChevronDownIcon"
        tabler="IconSelector"
        hugeicons="UnfoldMoreIcon"
        phosphor="CaretDownIcon"
        remixicon="RiArrowDownSLine"
        className="cn-native-select-icon pointer-events-none absolute select-none"
        aria-hidden="true"
        data-slot="native-select-icon"
      />
    </div>
  )
}
// end upstream-replica

const upstreamCases = [
  { name: "default", props: { defaultValue: "" } },
  { name: "sm", props: { size: "sm", defaultValue: "" } },
  { name: "invalid", props: { "aria-invalid": true, defaultValue: "" } },
  { name: "disabled", props: { disabled: true, defaultValue: "" } },
  { name: "multiple", props: { multiple: true } },
  { name: "wrapper class", props: { className: "w-48", defaultValue: "" } },
] satisfies { name: string; props: UpstreamNativeSelectProps }[]

/**
 * Runs in every style. With upstream's props only, NativeSelect renders as
 * upstream's: the same elements with the same classes and attributes, and the
 * same computed style and box.
 */
export const NativeSelectMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamCases.map(({ name, props }, index) => (
        <div
          key={name}
          className="grid grid-cols-[14rem_14rem] items-start gap-2"
        >
          <div data-testid={`ours-${index}`} className="flex">
            <NativeSelect aria-label={`${name} ours`} {...props}>
              {options}
            </NativeSelect>
          </div>
          <div data-testid={`upstream-${index}`} className="flex">
            <UpstreamNativeSelect aria-label={`${name} upstream`} {...props}>
              {options}
            </UpstreamNativeSelect>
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
      for (const selector of [
        "div",
        "select",
        "svg",
        "option",
        "optgroup",
      ] as const) {
        const mine = [...ours.querySelectorAll(selector)]
        const other = [...theirs.querySelectorAll(selector)]
        await expect(mine.length, `${name} ${selector}`).toBe(other.length)
        for (const [i, element] of mine.entries()) {
          await expect(
            element.getAttribute("class"),
            `${name} ${selector}`
          ).toBe(other[i]!.getAttribute("class"))
          await expect(
            new Set(element.getAttributeNames()),
            `${name} ${selector}`
          ).toEqual(new Set(other[i]!.getAttributeNames()))
        }
      }
      // The options of a closed dropdown have no box of their own: the
      // browser reports them at the page's origin, which differs between the
      // two columns. Their classes and attributes are compared above.
      const withoutOptions = (root: HTMLElement) =>
        snapshot(root).filter(
          ({ slot }) => !slot?.startsWith("native-select-opt")
        )
      await expectSameSnapshot(withoutOptions(ours), withoutOptions(theirs))
    }
  },
}

/**
 * Runs in every style. `lg` is as high as the style's `Button size="lg"`; no
 * size is upstream's; a number is a dropdown of the default height at 1 and
 * a taller listbox above; the caller's height on the select wins over `lg`.
 * (SIZE_RULES reads only the number in `h-N`, so the table checks the rule's
 * height and this story checks what the browser computes.)
 */
export const NativeSelectSizeInEveryStyle: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      <NativeSelect aria-label="default" className="w-full">
        {options}
      </NativeSelect>
      <UpstreamNativeSelect aria-label="upstream" className="w-full">
        {options}
      </UpstreamNativeSelect>
      <div className="flex items-start gap-2">
        <NativeSelect size="lg" aria-label="lg">
          {options}
        </NativeSelect>
        <Button size="lg">Save</Button>
      </div>
      <NativeSelect
        size="lg"
        selectClassName="h-12"
        aria-label="caller"
        className="w-full"
      >
        {options}
      </NativeSelect>
      <NativeSelect size={1} aria-label="one row" className="w-full">
        {options}
      </NativeSelect>
      <NativeSelect size={4} aria-label="four rows" className="w-full">
        {options}
      </NativeSelect>
    </div>
  ),
  play: async ({ canvas }) => {
    const height = (name: string) =>
      canvas.getByLabelText(name).getBoundingClientRect().height

    await expect(height("lg")).toBe(
      canvas.getByRole("button", { name: "Save" }).getBoundingClientRect()
        .height
    )
    await expect(height("lg")).toBeGreaterThan(height("default"))
    await expect(height("default")).toBe(height("upstream"))
    await expect(height("one row")).toBe(height("default"))
    await expect(height("four rows")).toBeGreaterThan(height("lg"))
    await expect(height("caller")).toBe(48)
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      {(["sm", "default", "lg"] as const).map((size) => (
        <React.Fragment key={size}>
          <NativeSelect
            size={size}
            aria-label={`${size} select`}
            className="w-full"
          >
            {options}
          </NativeSelect>
          <NativeSelect
            size={size}
            aria-label={`${size} invalid`}
            aria-invalid
            className="w-full"
          >
            {options}
          </NativeSelect>
          <NativeSelect
            size={size}
            aria-label={`${size} disabled`}
            disabled
            className="w-full"
          >
            {options}
          </NativeSelect>
        </React.Fragment>
      ))}
      <NativeSelect size={3} aria-label="three rows" className="w-full">
        {options}
      </NativeSelect>
      <NativeSelect
        multiple
        size={3}
        aria-label="multiple rows"
        className="w-full"
      >
        {options}
      </NativeSelect>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
