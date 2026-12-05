import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconSearch, IconX } from "@tabler/icons-react"
import { useRef, useState } from "react"
import { expect, userEvent, waitFor } from "storybook/test"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "@athene-x/ui/components/input-group"
import { Kbd } from "@athene-x/ui/components/kbd"

const meta = {
  title: "Components/Input Group",
  component: InputGroup,
} satisfies Meta<typeof InputGroup>

export default meta
type Story = StoryObj<typeof meta>

export const Search: Story = {
  render: function Example() {
    const [value, setValue] = useState("")
    const input = useRef<HTMLInputElement>(null)
    return (
      <InputGroup aria-label="Search tools" className="w-72">
        <InputGroupAddon htmlFor="group-search">
          <IconSearch aria-hidden="true" />
          <span className="sr-only">Search customers</span>
        </InputGroupAddon>
        <InputGroupInput
          id="group-search"
          type="search"
          ref={input}
          value={value}
          onValueChange={setValue}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label="Clear search"
            disabled={!value}
            onClick={() => {
              setValue("")
              input.current?.focus()
            }}
          >
            <IconX aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    )
  },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Search tools" })
    const input = canvas.getByRole("searchbox", { name: "Search customers" })
    const clear = canvas.getByRole("button", { name: "Clear search" })
    await expect(group.offsetHeight).toBe(36)
    await expect(clear).toBeDisabled()
    await userEvent.click(canvas.getByText("Search customers").parentElement!)
    await expect(input).toHaveFocus()
    await userEvent.type(input, "Northpeak")
    await expect(clear).toBeEnabled()
    await userEvent.tab()
    await expect(clear).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(input).toHaveValue("")
    await expect(input).toHaveFocus()
  },
}

export const BlockAccessories: Story = {
  render: () => (
    <InputGroup aria-label="บันทึก" className="w-48">
      <InputGroupAddon align="block-start" htmlFor="group-note">
        บันทึก
      </InputGroupAddon>
      <InputGroupTextarea id="group-note" size="sm" />
      <InputGroupAddon align="block-end">
        <InputGroupText id="group-note-shortcut">
          <Kbd size="sm">Tab</Kbd>
        </InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "บันทึก" })
    const note = canvas.getByRole("textbox", { name: "บันทึก" })
    await userEvent.tab()
    await expect(note).toHaveFocus()
    await userEvent.type(note, "รายละเอียดของลูกค้า")
    await expect(note).toHaveValue("รายละเอียดของลูกค้า")
    await waitFor(() =>
      expect(getComputedStyle(group).borderTopColor).toBe(
        getComputedStyle(document.documentElement)
          .getPropertyValue("--ring")
          .trim()
      )
    )
    await expect(group.offsetHeight).toBeGreaterThan(64)
    const shortcut = canvas.getByText("Tab")
    await expect(shortcut.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      note.getBoundingClientRect().bottom
    )
  },
}

export const InvalidAndDisabled: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <InputGroup size="sm">
        <InputGroupInput aria-label="Unavailable" disabled value="Inactive" />
      </InputGroup>
      <InputGroup size="lg">
        <InputGroupAddon>
          <InputGroupText aria-hidden="true">USD</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Amount" aria-invalid="true" />
      </InputGroup>
    </div>
  ),
  play: async ({ canvas }) => {
    const unavailable = canvas.getByRole("textbox", { name: "Unavailable" })
    const amount = canvas.getByRole("textbox", { name: "Amount" })
    await expect(unavailable).toBeDisabled()
    await expect(unavailable.parentElement!.offsetHeight).toBe(32)
    await userEvent.tab()
    await expect(amount).toHaveFocus()
    await expect(amount.parentElement!.offsetHeight).toBe(40)
    await expect(getComputedStyle(amount.parentElement!).borderTopColor).toBe(
      getComputedStyle(document.documentElement)
        .getPropertyValue("--destructive")
        .trim()
    )
  },
}

export const RenderProp: Story = {
  render: () => (
    <InputGroup render={<fieldset aria-label="Price" className="w-56" />}>
      <InputGroupAddon render={<span className="font-mono" />}>
        ฿
      </InputGroupAddon>
      <InputGroupInput aria-label="Price in baht" inputMode="decimal" />
      <InputGroupAddon align="inline-end">
        <InputGroupText>per month</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Price" })
    await expect(group.tagName).toBe("FIELDSET")
    await expect(group).toHaveAttribute("data-slot", "input-group")
    await expect(group).toHaveAttribute("data-size", "default")
    await expect(group.getBoundingClientRect().width).toBe(224)
    await expect(getComputedStyle(group).display).toBe("grid")
    const currency = canvas.getByText("฿")
    await expect(currency.tagName).toBe("SPAN")
    await expect(currency).toHaveAttribute("data-slot", "input-group-addon")
    await expect(currency).toHaveAttribute("data-align", "inline-start")
    await expect(getComputedStyle(currency).fontFamily).toMatch(/mono/i)
    const input = canvas.getByRole("textbox", { name: "Price in baht" })
    await expect(input).toHaveAttribute("data-slot", "input-group-control")
    const suffix = canvas.getByText("per month").parentElement!
    // Without htmlFor an add-on is a plain box, not a label for the control.
    await expect(suffix.tagName).toBe("DIV")
    await expect(suffix).not.toHaveAttribute("for")
    await userEvent.click(suffix)
    await expect(input).not.toHaveFocus()
    await expect(currency.getBoundingClientRect().right).toBeLessThanOrEqual(
      input.getBoundingClientRect().left
    )
    await expect(input.getBoundingClientRect().right).toBeLessThanOrEqual(
      suffix.getBoundingClientRect().left
    )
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
    <InputGroup aria-label="Workspace address" className="w-48" dir="rtl">
      <InputGroupAddon>
        <InputGroupText aria-hidden="true">https://</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput aria-label="Workspace" />
      <InputGroupAddon align="inline-end">
        <InputGroupText aria-hidden="true">.example</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Workspace address" })
    const input = canvas.getByRole("textbox", { name: "Workspace" })
    await userEvent.tab()
    await expect(input).toHaveFocus()
    const html = document.documentElement
    const theme = getComputedStyle(html)
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(group).borderTopWidth).toBe(
      theme.getPropertyValue("--control-border-width").trim()
    )
    await expect(getComputedStyle(group).backgroundColor).toBe(
      theme.getPropertyValue("--background").trim()
    )
    await expect(group.offsetHeight).toBe(36)
    await expect(group.scrollWidth).toBe(group.clientWidth)
    await expect(
      canvas.getByText("https://").getBoundingClientRect().left
    ).toBeGreaterThan(input.getBoundingClientRect().left)
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
