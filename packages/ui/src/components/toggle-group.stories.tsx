import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  IconAlignCenter,
  IconAlignLeft,
  IconAlignRight,
} from "@tabler/icons-react"
import { expect, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@athene-x/ui/components/toggle-group"

const meta = {
  title: "Components/Toggle Group",
  component: ToggleGroup,
} satisfies Meta<typeof ToggleGroup>

export default meta
type Story = StoryObj<typeof meta>

export const SingleSelection: Story = {
  render: () => (
    <div className="flex gap-4">
      <ToggleGroup
        aria-label="Alignment"
        defaultValue={["left"]}
        variant="outline"
        size="icon"
        spacing={0}
      >
        <ToggleGroupItem value="left" aria-label="Align left">
          <IconAlignLeft aria-hidden="true" />
        </ToggleGroupItem>
        <ToggleGroupItem value="center" aria-label="Center align">
          <IconAlignCenter aria-hidden="true" />
        </ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Align right">
          <IconAlignRight aria-hidden="true" />
        </ToggleGroupItem>
      </ToggleGroup>
      <Button variant="outline">Apply</Button>
    </div>
  ),
  play: async ({ canvas }) => {
    const left = canvas.getByRole("button", { name: "Align left" })
    const center = canvas.getByRole("button", { name: "Center align" })
    await userEvent.tab()
    await expect(left).toHaveFocus()
    await expect(left).toHaveAttribute("aria-pressed", "true")
    await expect(getComputedStyle(left).height).toBe("36px")
    await expect(getComputedStyle(left).borderStartEndRadius).toBe("0px")
    await userEvent.keyboard("{ArrowRight}")
    await expect(center).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(center).toHaveAttribute("aria-pressed", "true")
    await expect(left).toHaveAttribute("aria-pressed", "false")
    await userEvent.tab()
    await expect(canvas.getByRole("button", { name: "Apply" })).toHaveFocus()
  },
}

export const MultipleVertical: Story = {
  render: () => (
    <ToggleGroup
      aria-label="Text styles"
      orientation="vertical"
      multiple
      defaultValue={["bold"]}
      size="sm"
    >
      <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
      <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
      <ToggleGroupItem value="underline" disabled>
        Underline
      </ToggleGroupItem>
    </ToggleGroup>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Text styles" })
    const bold = canvas.getByRole("button", { name: "Bold" })
    const italic = canvas.getByRole("button", { name: "Italic" })
    await expect(getComputedStyle(group).flexDirection).toBe("column")
    await expect(getComputedStyle(group).rowGap).toBe("8px")
    await expect(getComputedStyle(italic).minHeight).toBe("32px")
    await userEvent.tab()
    await expect(bold).toHaveFocus()
    await userEvent.keyboard("{ArrowDown}{Enter}")
    await expect(italic).toHaveAttribute("aria-pressed", "true")
    await expect(bold).toHaveAttribute("aria-pressed", "true")
    const unavailable = canvas.getByRole("button", { name: "Underline" })
    await expect(unavailable).toHaveAttribute("aria-disabled", "true")
    await userEvent.click(unavailable)
    await expect(unavailable).toHaveAttribute("aria-pressed", "false")
  },
}

export const NarrowTranslated: Story = {
  render: () => (
    <ToggleGroup
      aria-label="มุมมอง"
      className="w-36"
      style={{ padding: "4px" }}
      spacing={1}
    >
      <ToggleGroupItem value="cards" size="lg" variant="outline">
        การ์ด
      </ToggleGroupItem>
      <ToggleGroupItem value="table" size="lg" variant="outline">
        รายละเอียดในรูปแบบตาราง
      </ToggleGroupItem>
    </ToggleGroup>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "มุมมอง" })
    await expect(getComputedStyle(group).paddingLeft).toBe("4px")
    await expect(getComputedStyle(group).columnGap).toBe("4px")
    const option = canvas.getByRole("button", { name: "รายละเอียดในรูปแบบตาราง" })
    await expect(getComputedStyle(option).minHeight).toBe("40px")
    await expect(group.scrollWidth).toBe(group.clientWidth)
    await userEvent.click(option)
    await expect(option).toHaveAttribute("aria-pressed", "true")
  },
}

function documentTheme(theme: "bold" | "soft" | "editorial") {
  return () => {
    const html = document.documentElement
    const previous = html.dataset.theme
    html.dataset.theme = theme
    return () => {
      if (previous === undefined) delete html.dataset.theme
      else html.dataset.theme = previous
    }
  }
}

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => (
    <ToggleGroup
      aria-label="Density"
      defaultValue={["compact"]}
      variant="outline"
      spacing={0}
    >
      <ToggleGroupItem value="compact">Compact</ToggleGroupItem>
      <ToggleGroupItem value="comfortable">Comfortable</ToggleGroupItem>
    </ToggleGroup>
  ),
  play: async ({ canvas }) => {
    const compact = canvas.getByRole("button", { name: "Compact" })
    const comfortable = canvas.getByRole("button", { name: "Comfortable" })
    const html = document.documentElement
    const theme = getComputedStyle(html)
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(compact).borderTopWidth).toBe(
      theme.getPropertyValue("--control-border-width").trim()
    )
    await expect(getComputedStyle(compact).backgroundColor).toBe(
      theme.getPropertyValue("--primary").trim()
    )
    await userEvent.click(comfortable)
    await expect(comfortable).toHaveAttribute("aria-pressed", "true")
    await expect(compact).toHaveAttribute("aria-pressed", "false")
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
