import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconPlus } from "@tabler/icons-react"
import { useState } from "react"
import { expect, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
} from "@athene-x/ui/components/button-group"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"

const meta = {
  title: "Components/Button Group",
  component: ButtonGroup,
} satisfies Meta<typeof ButtonGroup>

export default meta
type Story = StoryObj<typeof meta>

export const Keyboard: Story = {
  render: function Example() {
    const [page, setPage] = useState(1)
    return (
      <ButtonGroup aria-label="Change page">
        <Button
          variant="outline"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </Button>
        <ButtonGroupText render={<output />}>Page {page}</ButtonGroupText>
        <Button variant="outline" onClick={() => setPage(page + 1)}>
          Next
        </Button>
      </ButtonGroup>
    )
  },
  play: async ({ canvas }) => {
    const previous = canvas.getByRole("button", { name: "Previous" })
    const next = canvas.getByRole("button", { name: "Next" })
    await expect(previous).toBeDisabled()
    await expect(getComputedStyle(previous).borderStartEndRadius).toBe("0px")
    await expect(getComputedStyle(next).borderStartStartRadius).toBe("0px")
    await expect(getComputedStyle(next).marginInlineStart).toBe("-1px")
    await userEvent.tab()
    await expect(next).toHaveFocus()
    await expect(getComputedStyle(next).zIndex).toBe("10")
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByRole("status")).toHaveTextContent("Page 2")
    await userEvent.tab({ shift: true })
    await expect(previous).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByRole("status")).toHaveTextContent("Page 1")
  },
}

export const Vertical: Story = {
  render: () => (
    <ButtonGroup
      orientation="vertical"
      aria-label="Workspace actions"
      render={<section />}
    >
      <Button variant="outline">Open</Button>
      <ButtonGroupSeparator orientation="horizontal" />
      <Button variant="outline" disabled>
        Archive
      </Button>
      <Button variant="outline">Share</Button>
    </ButtonGroup>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Workspace actions" })
    await expect(group.tagName).toBe("SECTION")
    await expect(getComputedStyle(group).flexDirection).toBe("column")
    const open = canvas.getByRole("button", { name: "Open" })
    const share = canvas.getByRole("button", { name: "Share" })
    await expect(getComputedStyle(open).borderBottomLeftRadius).toBe("0px")
    await expect(getComputedStyle(share).marginTop).toBe("-1px")
    await userEvent.tab()
    await expect(open).toHaveFocus()
    await userEvent.tab()
    await expect(share).toHaveFocus()
  },
}

export const NarrowAndTranslated: Story = {
  render: () => (
    <div dir="rtl" className="w-40">
      <ButtonGroup aria-label="تصفية" className="w-full">
        <Label htmlFor="workspace-filter" className="sr-only">
          مساحة العمل
        </Label>
        <Input id="workspace-filter" placeholder="مساحة العمل" />
        <Button variant="outline" size="icon" aria-label="إضافة">
          <IconPlus aria-hidden="true" />
        </Button>
      </ButtonGroup>
    </div>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "تصفية" })
    const input = canvas.getByRole("textbox", { name: "مساحة العمل" })
    const action = canvas.getByRole("button", { name: "إضافة" })
    await expect(group.offsetWidth).toBe(160)
    await expect(group.scrollWidth).toBe(group.clientWidth)
    await expect(getComputedStyle(action).marginRight).toBe("-1px")
    await userEvent.type(input, "Acme")
    await expect(input).toHaveValue("Acme")
    await userEvent.tab()
    await expect(action).toHaveFocus()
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
    <ButtonGroup aria-label="History">
      <Button variant="outline">Undo</Button>
      <Button variant="outline">Redo</Button>
    </ButtonGroup>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "History" })
    const undo = canvas.getByRole("button", { name: "Undo" })
    const redo = canvas.getByRole("button", { name: "Redo" })
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    const border = getComputedStyle(html)
      .getPropertyValue("--control-border-width")
      .trim()
    await expect(getComputedStyle(redo).marginInlineStart).toBe(`-${border}`)
    await expect(
      getComputedStyle(undo).getPropertyValue("--tw-shadow").trim()
    ).toBe("0 0 #0000")
    await expect(
      getComputedStyle(group).getPropertyValue("--tw-shadow").trim()
    ).toBe(getComputedStyle(html).getPropertyValue("--control-shadow").trim())
    await userEvent.tab()
    await expect(undo).toHaveFocus()
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}

export const HiddenChildren: Story = {
  render: () => (
    <form aria-label="Import customers">
      <ButtonGroup aria-label="Import">
        <input type="hidden" name="source" value="csv" />
        <Button variant="outline">Choose file</Button>
        <ButtonGroupSeparator />
        <Button variant="outline" type="submit">
          Import
        </Button>
        <span className="sr-only">CSV files only</span>
      </ButtonGroup>
    </form>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Import" })
    const choose = canvas.getByRole("button", { name: "Choose file" })
    const submit = canvas.getByRole("button", { name: "Import" })
    await expect(group).toHaveAttribute("data-orientation", "horizontal")
    // Hidden and screen-reader-only children don't count as neighbours, so
    // the outer corners of the visible controls stay rounded.
    await expect(getComputedStyle(choose).borderStartStartRadius).not.toBe(
      "0px"
    )
    await expect(getComputedStyle(choose).marginInlineStart).toBe("0px")
    await expect(getComputedStyle(choose).borderStartEndRadius).toBe("0px")
    await expect(getComputedStyle(submit).borderStartEndRadius).not.toBe("0px")

    const separator = group.querySelector(
      '[data-slot="button-group-separator"]'
    )!
    await expect(separator).toHaveAttribute("data-orientation", "vertical")
    await expect(canvas.queryByRole("separator")).toBeNull()
    await expect(separator.getBoundingClientRect().height).toBe(
      choose.getBoundingClientRect().height
    )
  },
}
