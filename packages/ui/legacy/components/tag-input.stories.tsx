import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Direction } from "@athene-x/ui/components/direction"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { TagInput } from "@athene-x/ui/components/tag-input"

const meta = {
  title: "Components/TagInput",
  component: TagInput,
} satisfies Meta<typeof TagInput>

export default meta
type Story = StoryObj<typeof meta>

const box = (element: Element) => element.getBoundingClientRect()
const tagsOf = (root: HTMLElement) =>
  [...root.querySelectorAll("[data-slot=tag-input-tag]")].map(
    (tag) => tag.textContent
  )
const announcer = (root: HTMLElement) =>
  root.querySelector("[data-slot=tag-input-announcer]")!

function spyConsole() {
  const warn = spyOn(console, "warn")
  const error = spyOn(console, "error")
  return () => {
    warn.mockRestore()
    error.mockRestore()
  }
}

export const Typing: Story = {
  beforeEach: spyConsole,
  args: { onValueChange: fn() },
  render: (args) => (
    <div className="w-96">
      <TagInput {...args} aria-label="Labels" placeholder="Add a label" />
    </div>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Labels" })
    const field = canvasElement.querySelector<HTMLElement>(
      "[data-slot=tag-input]"
    )!
    await expect(box(field).height).toBe(36)
    await expect(input).toHaveAttribute("placeholder", "Add a label")

    await userEvent.type(input, "design{Enter}")
    await expect(tagsOf(field)).toEqual(["design"])
    await expect(input).toHaveValue("")
    await expect(input).not.toHaveAttribute("placeholder")
    await expect(announcer(field)).toHaveTextContent("Added design")
    await expect(args.onValueChange).toHaveBeenLastCalledWith(["design"])

    await userEvent.type(input, " billing ,urgent,")
    await expect(tagsOf(field)).toEqual(["design", "billing", "urgent"])
    await expect(input).toHaveValue("")

    await userEvent.keyboard("{Backspace}")
    await expect(tagsOf(field)).toEqual(["design", "billing"])
    await expect(announcer(field)).toHaveTextContent("Removed urgent")

    await userEvent.click(canvas.getByRole("button", { name: "Remove design" }))
    await expect(tagsOf(field)).toEqual(["billing"])
    await waitFor(() => expect(input).toHaveFocus())

    await userEvent.type(input, "later")
    await userEvent.tab()
    await expect(tagsOf(field)).toEqual(["billing", "later"])
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  },
}

const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const Emails: Story = {
  render: () => (
    <div className="w-96">
      <Field>
        <FieldLabel>Recipients</FieldLabel>
        <TagInput
          defaultValue={["preeya@company.com"]}
          normalize={(tag) => tag.toLowerCase()}
          validate={(tag) => email.test(tag)}
        />
        <FieldDescription>Separate addresses with a comma.</FieldDescription>
      </Field>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Recipients" })
    const field = canvasElement.querySelector<HTMLElement>(
      "[data-slot=tag-input]"
    )!
    await userEvent.type(input, "not-an-email{Enter}")
    await expect(input).toHaveValue("not-an-email")
    await expect(input).toHaveAttribute("aria-invalid", "true")
    await expect(getComputedStyle(field).borderColor).not.toBe(
      getComputedStyle(canvas.getByText("Recipients")).color
    )
    await expect(announcer(field)).toHaveTextContent("not-an-email isn't valid")
    await userEvent.clear(input)
    await expect(input).not.toHaveAttribute("aria-invalid")

    await userEvent.type(input, "Somchai@Company.com{Enter}")
    await expect(tagsOf(field)).toEqual([
      "preeya@company.com",
      "somchai@company.com",
    ])
    await userEvent.type(input, "PREEYA@company.com{Enter}")
    await expect(input).toHaveValue("preeya@company.com")
    await expect(announcer(field)).toHaveTextContent(
      "preeya@company.com is already added"
    )
  },
}

export const Paste: Story = {
  render: () => (
    <div className="w-96">
      <TagInput aria-label="Recipients" validate={(tag) => email.test(tag)} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Recipients" })
    const field = canvasElement.querySelector<HTMLElement>(
      "[data-slot=tag-input]"
    )!
    await userEvent.click(input)
    await userEvent.paste("a@x.com, b@y.com;\nc@z.com, broken, d@w.com")
    await expect(tagsOf(field)).toEqual(["a@x.com", "b@y.com", "c@z.com"])
    // The refused address and everything after it stay, so nothing is lost.
    await expect(input).toHaveValue("broken, d@w.com")
    await expect(announcer(field)).toHaveTextContent(/broken isn't valid/)
    await userEvent.clear(input)
    await userEvent.paste("single")
    await expect(input).toHaveValue("single")
    await expect(tagsOf(field)).toHaveLength(3)
  },
}

export const Keyboard: Story = {
  render: () => (
    <div className="w-96">
      <TagInput aria-label="Labels" defaultValue={["one", "two", "three"]} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Labels" })
    const field = canvasElement.querySelector<HTMLElement>(
      "[data-slot=tag-input]"
    )!
    await userEvent.click(input)
    await userEvent.keyboard("{ArrowLeft}")
    const three = canvas.getByRole("button", { name: "Remove three" })
    await expect(three).toHaveFocus()
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}")
    await expect(
      canvas.getByRole("button", { name: "Remove one" })
    ).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}{Delete}")
    await expect(tagsOf(field)).toEqual(["one", "three"])
    await waitFor(() => expect(three).toHaveFocus())
    await userEvent.keyboard("{Backspace}")
    await expect(tagsOf(field)).toEqual(["one"])
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Remove one" })).toHaveFocus()
    )
    await userEvent.keyboard("{ArrowRight}")
    await expect(input).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(input).not.toHaveFocus()
    await expect(document.activeElement?.getAttribute("data-slot")).not.toBe(
      "tag-input-remove"
    )
  },
}

export const RightToLeft: Story = {
  render: () => (
    <Direction direction="rtl" className="w-80">
      <TagInput
        aria-label="الوسوم"
        defaultValue={["أ", "ب"]}
        removeLabel={(tag) => `إزالة ${tag}`}
      />
    </Direction>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "الوسوم" })
    await userEvent.click(input)
    await userEvent.keyboard("{ArrowLeft}")
    await expect(input).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    const last = canvas.getByRole("button", { name: "إزالة ب" })
    await expect(last).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(canvas.getByRole("button", { name: "إزالة أ" })).toHaveFocus()
    await expect(box(last).left).toBeLessThan(
      box(canvas.getByRole("button", { name: "إزالة أ" })).left
    )
  },
}

export const Limit: Story = {
  render: () => (
    <div className="w-96">
      <TagInput aria-label="Reviewers" max={2} defaultValue={["Preeya"]} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Reviewers" })
    await userEvent.type(input, "Somchai{Enter}")
    await expect(input).toHaveAttribute("readonly")
    await userEvent.type(input, "Wanida{Enter}")
    const field = canvasElement.querySelector<HTMLElement>(
      "[data-slot=tag-input]"
    )!
    await expect(tagsOf(field)).toEqual(["Preeya", "Somchai"])
    await userEvent.keyboard("{Backspace}")
    await expect(tagsOf(field)).toEqual(["Preeya"])
    await expect(input).not.toHaveAttribute("readonly")
  },
}

export const DisabledAndReadOnly: Story = {
  render: () => (
    <div className="flex w-96 flex-col gap-3">
      <TagInput aria-label="Disabled" disabled defaultValue={["design"]} />
      <TagInput aria-label="Read only" readOnly defaultValue={["billing"]} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryAllByRole("button")).toHaveLength(0)
    await expect(
      canvas.getByRole("textbox", { name: "Disabled" })
    ).toBeDisabled()
    const [disabled, readOnly] = canvasElement.querySelectorAll<HTMLElement>(
      "[data-slot=tag-input]"
    )
    await expect(getComputedStyle(disabled!).backgroundColor).not.toBe(
      getComputedStyle(readOnly!).backgroundColor
    )
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Read only" }),
      "x{Backspace}{Backspace}"
    )
    await expect(tagsOf(readOnly!)).toEqual(["billing"])
  },
}

export const LockedPaste: Story = {
  args: { onValueChange: fn() },
  render: (args) => (
    <div className="flex w-96 flex-col gap-3">
      <TagInput
        {...args}
        aria-label="Read only"
        readOnly
        defaultValue={["billing"]}
      />
      <TagInput {...args} aria-label="Full" max={1} defaultValue={["design"]} />
    </div>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    const [readOnly, full] = canvasElement.querySelectorAll<HTMLElement>(
      "[data-slot=tag-input]"
    )
    const locked = canvas.getByRole("textbox", { name: "Read only" })
    await userEvent.click(locked)
    await userEvent.paste("urgent, later")
    await expect(tagsOf(readOnly!)).toEqual(["billing"])
    await expect(locked).toHaveValue("")

    // At the limit the field can't be edited, so pasted text must not land
    // in it either.
    const limited = canvas.getByRole("textbox", { name: "Full" })
    await userEvent.click(limited)
    await userEvent.paste("urgent, later")
    await expect(tagsOf(full!)).toEqual(["design"])
    await expect(limited).toHaveValue("")
    await expect(limited).not.toHaveAttribute("aria-invalid")
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

export const Duplicates: Story = {
  args: { onValueChange: fn() },
  render: (args) => (
    <div className="w-96">
      <TagInput {...args} aria-label="Sizes" allowDuplicates />
    </div>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Sizes" })
    const field = canvasElement.querySelector<HTMLElement>(
      "[data-slot=tag-input]"
    )!
    await userEvent.type(input, "M{Enter}L{Enter}M{Enter}")
    await expect(tagsOf(field)).toEqual(["M", "L", "M"])
    await expect(input).not.toHaveAttribute("aria-invalid")
    await userEvent.click(
      canvas.getAllByRole("button", { name: "Remove M" })[0]!
    )
    await expect(tagsOf(field)).toEqual(["L", "M"])
    await expect(args.onValueChange).toHaveBeenLastCalledWith(["L", "M"])
  },
}

export const OwnHandlers: Story = {
  args: { onValueChange: fn(), onBlur: fn() },
  render: (args) => (
    <div className="w-96">
      <TagInput
        {...args}
        aria-label="Labels"
        required
        defaultValue={["one"]}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.shiftKey) event.preventDefault()
        }}
        onPaste={(event) => {
          if (event.clipboardData.getData("text").startsWith("raw:"))
            event.preventDefault()
        }}
      />
    </div>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Labels" })
    const field = canvasElement.querySelector<HTMLElement>(
      "[data-slot=tag-input]"
    )!
    // Only the empty list needs the text box to be filled in.
    await expect(input).not.toBeRequired()

    await userEvent.type(input, "two{Shift>}{Enter}{/Shift}")
    await expect(tagsOf(field)).toEqual(["one"])
    await expect(input).toHaveValue("two")
    await userEvent.paste("raw:a,b")
    await expect(tagsOf(field)).toEqual(["one"])
    await userEvent.keyboard("{Enter}")
    await expect(tagsOf(field)).toEqual(["one", "two"])

    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}")
    await expect(
      canvas.getByRole("button", { name: "Remove one" })
    ).toHaveFocus()
    await userEvent.keyboard("{End}")
    await expect(input).toHaveFocus()
    await userEvent.keyboard("{ArrowLeft}{Escape}")
    await expect(input).toHaveFocus()

    await userEvent.keyboard("{Backspace}{Backspace}")
    await expect(tagsOf(field)).toEqual([])
    await expect(args.onValueChange).toHaveBeenLastCalledWith([])
    await expect(input).toBeRequired()
    await userEvent.tab()
    await expect(args.onBlur).toHaveBeenCalled()
  },
}

export const InForm: Story = {
  args: { onValueChange: fn() },
  render: function Form() {
    const [submitted, setSubmitted] = useState<string[] | null>(null)
    return (
      <form
        className="flex w-96 flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          setSubmitted(
            new FormData(event.currentTarget).getAll("labels").map(String)
          )
        }}
      >
        <TagInput aria-label="Labels" name="labels" defaultValue={["a"]} />
        <Button type="submit" className="self-start">
          Save
        </Button>
        {submitted && <p>Submitted: {submitted.join("|")}</p>}
      </form>
    )
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Labels" })
    await userEvent.type(input, "b{Enter}")
    await expect(canvas.queryByText(/Submitted/)).toBeNull()
    await userEvent.type(input, "c")
    await userEvent.click(canvas.getByRole("button", { name: "Save" }))
    await expect(await canvas.findByText("Submitted: a|b|c")).toBeVisible()
  },
}

export const Controlled: Story = {
  beforeEach: spyConsole,
  render: function ControlledTags() {
    const [tags, setTags] = useState(["urgent"])
    return (
      <div className="flex w-96 flex-col gap-2">
        <TagInput aria-label="Labels" value={tags} onValueChange={setTags} />
        <Button className="self-start" onClick={() => setTags([])}>
          Clear
        </Button>
        <p>Count: {tags.length}</p>
      </div>
    )
  },
  play: async ({ canvas }) => {
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Labels" }),
      "billing{Enter}"
    )
    await expect(canvas.getByText("Count: 2")).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }))
    await expect(canvas.getByText("Count: 0")).toBeVisible()
    await expect(console.warn).not.toHaveBeenCalled()
  },
}

export const LongTags: Story = {
  render: () => (
    <div className="w-64 border border-dashed p-2">
      <TagInput
        aria-label="ป้ายกำกับ"
        defaultValue={[
          "ลูกค้าองค์กรขนาดใหญ่ที่มีสัญญาบริการรายปี",
          "REF-000000000000000000000000000000001",
          "VIP",
        ]}
        removeLabel={(tag) => `ลบ ${tag}`}
        addedLabel={(tag) => `เพิ่ม ${tag} แล้ว`}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const container = canvasElement.querySelector(".border-dashed")!
    await expect(container.scrollWidth).toBe(container.clientWidth)
    const field = canvasElement.querySelector<HTMLElement>(
      "[data-slot=tag-input]"
    )!
    await expect(box(field).height).toBeGreaterThan(70)
    await expect(canvas.getByRole("button", { name: "ลบ VIP" })).toBeVisible()
    await userEvent.type(
      canvas.getByRole("textbox", { name: "ป้ายกำกับ" }),
      "ใหม่{Enter}"
    )
    await expect(announcer(field)).toHaveTextContent("เพิ่ม ใหม่ แล้ว")
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="flex w-96 flex-col gap-3">
      <TagInput aria-label="Default" defaultValue={["design"]} />
      <TagInput aria-label="Small" size="sm" defaultValue={["design"]} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [large, small] = canvasElement.querySelectorAll<HTMLElement>(
      "[data-slot=tag-input]"
    )
    await expect(box(large!).height).toBe(36)
    await expect(box(small!).height).toBe(32)
    const smallTag = small!.querySelector("[data-slot=tag-input-tag]")!
    await expect(getComputedStyle(smallTag).fontSize).toBe("12px")
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-col gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="w-96 bg-background p-3 text-foreground"
        >
          <TagInput aria-label={theme} defaultValue={["design", "billing"]} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const fields = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-slot=tag-input]"),
    ]
    await expect(
      fields.map((field) => getComputedStyle(field).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    const tag = fields[0]!.querySelector("[data-slot=tag-input-tag]")!
    await expect(getComputedStyle(tag).fontWeight).toBe("700")
  },
}

export const Misuse: Story = {
  beforeEach: spyConsole,
  render: () => <TagInput aria-label="Stuck" value={["fixed"]} />,
  play: async () => {
    await waitFor(() =>
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining("TagInput: `value` is set without")
      )
    )
  },
}
