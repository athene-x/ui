import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn, userEvent } from "storybook/test"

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
