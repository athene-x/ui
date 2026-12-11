import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Direction } from "@athene-x/ui/components/direction"
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@athene-x/ui/components/native-select"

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
  play: async ({ canvas }) => {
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
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="grid w-32 gap-3">
      {(["sm", "default", "lg"] as const).map((size) => (
        <NativeSelect key={size} size={size} aria-label={size} defaultValue="">
          {options}
        </NativeSelect>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const selects = canvas.getAllByRole("combobox")
    await expect(
      selects.map((select) => select.getBoundingClientRect().height)
    ).toEqual([32, 36, 40])
    for (const select of selects) {
      await expect(select.getBoundingClientRect().width).toBe(128)
      await expect(select.parentElement?.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true"
      )
    }
  },
}

export const Multiple: Story = {
  render: () => (
    <NativeSelect
      aria-label="Workspaces"
      multiple
      size={3}
      defaultValue={["sales"]}
    >
      {options}
    </NativeSelect>
  ),
  play: async ({ canvas }) => {
    const select = canvas.getByRole("listbox")
    await expect(select).toHaveAttribute("size", "3")
    await expect(select.parentElement?.querySelector("svg")).toBeNull()
    await userEvent.selectOptions(select, "ops")
    await expect(select).toHaveValue(["sales", "ops"])
  },
}

export const Controlled: Story = {
  render: function Example() {
    const [workspace, setWorkspace] = useState("sales")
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
  play: async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Workspace" })
    await expect(select).toHaveValue("sales")
    await userEvent.selectOptions(select, "ops")
    await expect(select).toHaveValue("ops")
    await expect(canvas.getByRole("status")).toHaveTextContent("ops")
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }))
    await expect(select).toHaveValue("")
    await expect(select).toHaveDisplayValue("Choose a workspace")
  },
}

export const InvalidAndNumericSize: Story = {
  render: () => (
    <div className="grid gap-3">
      <NativeSelect
        aria-label="Plan"
        aria-invalid="true"
        size={1}
        wrapperClassName="w-40"
        className="font-medium"
        defaultValue=""
        // oxlint-disable-next-line jsx-a11y/control-has-associated-label
        render={<select id="plan" className="italic" />}
      >
        {options}
      </NativeSelect>
      <NativeSelect aria-label="Region" wrapperClassName="w-40">
        {options}
      </NativeSelect>
    </div>
  ),
  play: async ({ canvas }) => {
    const plan = canvas.getByLabelText("Plan")
    const region = canvas.getByRole("combobox", { name: "Region" })
    const wrapper = plan.parentElement!
    await expect(wrapper).toHaveAttribute("data-slot", "native-select-wrapper")
    await expect(wrapper.getBoundingClientRect().width).toBe(160)
    await expect(plan).toHaveAttribute("data-slot", "native-select")
    await expect(plan).toHaveAttribute("id", "plan")
    await expect(plan).toHaveClass("font-medium", "italic")
    await expect(plan).toBeInvalid()
    await expect(getComputedStyle(plan).borderTopColor).not.toBe(
      getComputedStyle(region).borderTopColor
    )
    // A size of 1 is still a dropdown: default height, chevron kept.
    await expect(plan).toHaveAttribute("size", "1")
    await expect(plan.getBoundingClientRect().height).toBe(36)
    await expect(
      wrapper.querySelector('[data-slot="native-select-icon"]')
    ).toBeVisible()
    await expect(region).not.toHaveAttribute("size")
    await expect(
      canvas.getAllByRole("option", { name: "Sales" })[0]
    ).toHaveAttribute("data-slot", "native-select-option")
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <Direction
          key={theme}
          direction="rtl"
          data-theme={theme}
          className="bg-background p-2"
        >
          <NativeSelect aria-label={theme} disabled>
            <NativeSelectOption>فريق المبيعات</NativeSelectOption>
          </NativeSelect>
        </Direction>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const selects = canvas.getAllByRole("combobox")
    await expect(document.documentElement).toHaveClass("dark")
    await expect(
      selects.map((select) => getComputedStyle(select).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    for (const select of selects) {
      await expect(select).toBeDisabled()
      await expect(getComputedStyle(select).colorScheme).toBe("dark")
      const icon = select.parentElement!.querySelector("svg")!
      await expect(
        icon.getBoundingClientRect().left - select.getBoundingClientRect().left
      ).toBe(12)
    }
  },
}
