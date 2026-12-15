import type { Meta, StoryObj } from "@storybook/react-vite"
import { Fragment, useState } from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxValue,
} from "@athene-x/ui/components/combobox"
import { Direction } from "@athene-x/ui/components/direction"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { TagInput } from "@athene-x/ui/components/tag-input"

import {
  inDark,
  referencePlay,
  silenceWarnings,
  spyOnConsole,
} from "../internal/story"

const meta = {
  title: "Components/TagInput",
  component: TagInput,
} satisfies Meta<typeof TagInput>

export default meta
type Story = StoryObj<typeof meta>

const box = (element: Element) => element.getBoundingClientRect()
const rootsOf = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>("[data-slot=tag-input]"),
]
const tagsOf = (root: HTMLElement) =>
  [...root.querySelectorAll("[data-slot=tag-input-tag]")].map(
    (tag) => tag.textContent
  )
const announcer = (root: HTMLElement) =>
  root.querySelector("[data-slot=tag-input-announcer]")!

/** Waits for the transitions running on `element`, so that colours are final. */
async function settled(element: Element) {
  await Promise.all(element.getAnimations().map((motion) => motion.finished))
}

/** What a root shows for rest, focus and invalid: borders, ring and fill. */
function look(element: Element) {
  const style = getComputedStyle(element)
  return {
    borderTopColor: style.borderTopColor,
    borderBottomColor: style.borderBottomColor,
    boxShadow: style.boxShadow,
    backgroundColor: style.backgroundColor,
  }
}

const controlSizes = ["default", "lg"] as const

export const Typing: Story = {
  beforeEach: spyOnConsole,
  args: { onValueChange: fn() },
  render: (args) => (
    <div className="w-96">
      <TagInput {...args} aria-label="Labels" placeholder="Add a label" />
    </div>
  ),
  play: referencePlay(async ({ args, canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Labels" })
    const [field] = rootsOf(canvasElement)
    // nova: min-h-8.
    await expect(box(field!).height).toBe(32)
    await expect(input).toHaveAttribute("placeholder", "Add a label")

    await userEvent.type(input, "design{Enter}")
    await expect(tagsOf(field!)).toEqual(["design"])
    await expect(input).toHaveValue("")
    await expect(input).not.toHaveAttribute("placeholder")
    await expect(announcer(field!)).toHaveTextContent("Added design")
    await expect(args.onValueChange).toHaveBeenLastCalledWith(["design"])

    await userEvent.type(input, " billing ,urgent,")
    await expect(tagsOf(field!)).toEqual(["design", "billing", "urgent"])
    await expect(input).toHaveValue("")

    await userEvent.keyboard("{Backspace}")
    await expect(tagsOf(field!)).toEqual(["design", "billing"])
    await expect(announcer(field!)).toHaveTextContent("Removed urgent")

    await userEvent.click(canvas.getByRole("button", { name: "Remove design" }))
    await expect(tagsOf(field!)).toEqual(["billing"])
    await waitFor(() => expect(input).toHaveFocus())

    await userEvent.type(input, "later")
    await userEvent.tab()
    await expect(tagsOf(field!)).toEqual(["billing", "later"])
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  }),
}

const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// A plain Field has no ids of its own: the label names the input through
// `htmlFor` and `id`, and the description is read from the id the caller gave.
export const Emails: Story = {
  render: () => (
    <div className="w-96">
      <Field>
        <FieldLabel htmlFor="recipients">Recipients</FieldLabel>
        <TagInput
          id="recipients"
          defaultValue={["preeya@company.com"]}
          normalize={(tag) => tag.toLowerCase()}
          validate={(tag) => email.test(tag)}
        />
        <FieldDescription>Separate addresses with a comma.</FieldDescription>
      </Field>
    </div>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Recipients" })
    const [field] = rootsOf(canvasElement)
    await userEvent.click(input)
    await settled(field!)
    const focused = look(field!)

    await userEvent.type(input, "not-an-email{Enter}")
    await expect(input).toHaveValue("not-an-email")
    await expect(input).toHaveAttribute("aria-invalid", "true")
    await settled(field!)
    // Invalid, focused and with the same value shown before: only the invalid
    // state differs.
    await expect(look(field!)).not.toEqual(focused)
    await expect(announcer(field!)).toHaveTextContent(
      "not-an-email isn't valid"
    )
    await userEvent.clear(input)
    await expect(input).not.toHaveAttribute("aria-invalid")
    await settled(field!)
    await expect(look(field!)).toEqual(focused)

    await userEvent.type(input, "Somchai@Company.com{Enter}")
    await expect(tagsOf(field!)).toEqual([
      "preeya@company.com",
      "somchai@company.com",
    ])
    await userEvent.type(input, "PREEYA@company.com{Enter}")
    await expect(input).toHaveValue("preeya@company.com")
    await expect(announcer(field!)).toHaveTextContent(
      "preeya@company.com is already added"
    )
    await userEvent.clear(input)
  }),
}

export const Paste: Story = {
  render: () => (
    <div className="w-96">
      <TagInput aria-label="Recipients" validate={(tag) => email.test(tag)} />
    </div>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Recipients" })
    const [field] = rootsOf(canvasElement)
    await userEvent.click(input)
    await userEvent.paste("a@x.com, b@y.com;\nc@z.com, broken, d@w.com")
    await expect(tagsOf(field!)).toEqual(["a@x.com", "b@y.com", "c@z.com"])
    // The refused address and everything after it stay, so nothing is lost.
    await expect(input).toHaveValue("broken, d@w.com")
    await expect(announcer(field!)).toHaveTextContent(/broken isn't valid/)
    await userEvent.clear(input)
    await userEvent.paste("single")
    await expect(input).toHaveValue("single")
    await expect(tagsOf(field!)).toHaveLength(3)
  }),
}

export const Keyboard: Story = {
  render: () => (
    <div className="w-96">
      <TagInput aria-label="Labels" defaultValue={["one", "two", "three"]} />
    </div>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Labels" })
    const [field] = rootsOf(canvasElement)
    await userEvent.click(input)
    await userEvent.keyboard("{ArrowLeft}")
    const three = canvas.getByRole("button", { name: "Remove three" })
    await expect(three).toHaveFocus()
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}")
    await expect(
      canvas.getByRole("button", { name: "Remove one" })
    ).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}{Delete}")
    await expect(tagsOf(field!)).toEqual(["one", "three"])
    await waitFor(() => expect(three).toHaveFocus())
    await userEvent.keyboard("{Backspace}")
    await expect(tagsOf(field!)).toEqual(["one"])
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
  }),
}

// The remove button is at the end of its tag, so in a right-to-left page the
// tag has no padding on its left and the button pulls in on that side. The
// left-to-right field beside it is the control: it is the other way round.
export const RightToLeft: Story = {
  render: () => (
    <div className="grid w-80 gap-3">
      <Direction direction="rtl">
        <TagInput
          aria-label="الوسوم"
          defaultValue={["أ", "ب"]}
          removeLabel={(tag) => `إزالة ${tag}`}
        />
      </Direction>
      <TagInput aria-label="Tags" defaultValue={["a", "b"]} />
    </div>
  ),
  play: referencePlay(async ({ canvas }) => {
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

    const tagOf = (name: string) =>
      canvas
        .getByRole("button", { name })
        .closest<HTMLElement>("[data-slot=tag-input-tag]")!
    const rtlTag = getComputedStyle(tagOf("إزالة ب"))
    const ltrTag = getComputedStyle(tagOf("Remove b"))
    // nova: px-1.5, and no padding at the end that holds the button.
    await expect(rtlTag.paddingLeft).toBe("0px")
    await expect(rtlTag.paddingRight).toBe("6px")
    await expect(ltrTag.paddingRight).toBe("0px")
    await expect(ltrTag.paddingLeft).toBe("6px")
    // The button is pulled toward its text (-ms-1): its start side is the
    // right in rtl and the left in ltr.
    await expect(getComputedStyle(last).marginRight).toBe("-4px")
    await expect(getComputedStyle(last).marginLeft).toBe("0px")
    const ltrRemove = getComputedStyle(
      canvas.getByRole("button", { name: "Remove b" })
    )
    await expect(ltrRemove.marginLeft).toBe("-4px")
    await expect(ltrRemove.marginRight).toBe("0px")
  }),
}

export const Limit: Story = {
  render: () => (
    <div className="w-96">
      <TagInput aria-label="Reviewers" max={2} defaultValue={["Preeya"]} />
    </div>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Reviewers" })
    await userEvent.type(input, "Somchai{Enter}")
    await expect(input).toHaveAttribute("readonly")
    await userEvent.type(input, "Wanida{Enter}")
    const [field] = rootsOf(canvasElement)
    await expect(tagsOf(field!)).toEqual(["Preeya", "Somchai"])
    await userEvent.keyboard("{Backspace}")
    await expect(tagsOf(field!)).toEqual(["Preeya"])
    await expect(input).not.toHaveAttribute("readonly")
  }),
}

// A paste that crosses `max` adds what fits and drops the rest: leftover text
// would sit in a read-only field the person cannot edit, marked invalid.
export const PasteAcrossMax: Story = {
  render: () => (
    <div className="w-96">
      <TagInput aria-label="Reviewers" max={2} />
      <TagInput aria-label="Emails" validate={(tag) => email.test(tag)} />
    </div>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Reviewers" })
    const [field] = rootsOf(canvasElement)
    // The control: a refused tag does mark its field invalid.
    const emails = canvas.getByRole("textbox", { name: "Emails" })
    await userEvent.click(emails)
    await userEvent.paste("a@x.com, broken")
    await expect(emails).toHaveAttribute("aria-invalid", "true")
    await userEvent.click(input)
    await userEvent.paste("Preeya, Somchai, Wanida")
    await expect(tagsOf(field!)).toEqual(["Preeya", "Somchai"])
    await expect(input).toHaveValue("")
    await expect(input).toHaveAttribute("readonly")
    await expect(input).not.toHaveAttribute("aria-invalid")
    // Blurring must not turn anything into a tag by itself.
    await userEvent.tab()
    await expect(tagsOf(field!)).toEqual(["Preeya", "Somchai"])
  }),
}

// A disabled field is dimmed as a whole, a read-only one is not. `data-disabled`
// is not set on the root; the disabled Button beside it shows the query finds
// that attribute where it is set. Upstream's own `has-disabled:opacity-50`
// takes a tag's text under 4.5:1, which axe cannot tell from a live control
// (a disabled one is exempt), so the tagged disabled field is in a `hidden`
// container: its styles are read, it is not shown.
export const DisabledAndReadOnly: Story = {
  render: () => (
    <div className="flex w-96 flex-col gap-3">
      <div hidden>
        <TagInput aria-label="Disabled" disabled defaultValue={["design"]} />
      </div>
      <TagInput aria-label="Read only" readOnly defaultValue={["billing"]} />
      <Button disabled className="self-start">
        Save
      </Button>
    </div>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    // No remove button on either field.
    await expect(
      canvasElement.querySelectorAll("[data-slot=tag-input-remove]")
    ).toHaveLength(0)
    await expect(canvas.getByLabelText("Disabled")).toBeDisabled()
    const [disabled, readOnly] = rootsOf(canvasElement)
    await expect(getComputedStyle(disabled!).opacity).toBe("0.5")
    await expect(getComputedStyle(readOnly!).opacity).toBe("1")
    await expect(getComputedStyle(disabled!).cursor).toBe("not-allowed")
    await expect(getComputedStyle(readOnly!).cursor).toBe("text")
    // Positive control: the query finds the disabled Button, and only it.
    await expect(
      [...canvasElement.querySelectorAll("[data-disabled]")].map(
        (element) => element.textContent
      )
    ).toEqual(["Save"])
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Read only" }),
      "x{Backspace}{Backspace}"
    )
    await expect(tagsOf(readOnly!)).toEqual(["billing"])
  }),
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
  play: referencePlay(async ({ args, canvas, canvasElement }) => {
    const [readOnly, full] = rootsOf(canvasElement)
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
  }),
}

export const Duplicates: Story = {
  args: { onValueChange: fn() },
  render: (args) => (
    <div className="w-96">
      <TagInput {...args} aria-label="Sizes" allowDuplicates />
    </div>
  ),
  play: referencePlay(async ({ args, canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Sizes" })
    const [field] = rootsOf(canvasElement)
    await userEvent.type(input, "M{Enter}L{Enter}M{Enter}")
    await expect(tagsOf(field!)).toEqual(["M", "L", "M"])
    await expect(input).not.toHaveAttribute("aria-invalid")
    await userEvent.click(
      canvas.getAllByRole("button", { name: "Remove M" })[0]!
    )
    await expect(tagsOf(field!)).toEqual(["L", "M"])
    await expect(args.onValueChange).toHaveBeenLastCalledWith(["L", "M"])
  }),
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
  play: referencePlay(async ({ args, canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Labels" })
    const [field] = rootsOf(canvasElement)
    // Only the empty list needs the text box to be filled in.
    await expect(input).not.toBeRequired()

    await userEvent.type(input, "two{Shift>}{Enter}{/Shift}")
    await expect(tagsOf(field!)).toEqual(["one"])
    await expect(input).toHaveValue("two")
    await userEvent.paste("raw:a,b")
    await expect(tagsOf(field!)).toEqual(["one"])
    await userEvent.keyboard("{Enter}")
    await expect(tagsOf(field!)).toEqual(["one", "two"])

    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}")
    await expect(
      canvas.getByRole("button", { name: "Remove one" })
    ).toHaveFocus()
    await userEvent.keyboard("{End}")
    await expect(input).toHaveFocus()
    await userEvent.keyboard("{ArrowLeft}{Escape}")
    await expect(input).toHaveFocus()

    await userEvent.keyboard("{Backspace}{Backspace}")
    await expect(tagsOf(field!)).toEqual([])
    await expect(args.onValueChange).toHaveBeenLastCalledWith([])
    await expect(input).toBeRequired()
    await userEvent.tab()
    await expect(args.onBlur).toHaveBeenCalled()
  }),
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
  play: referencePlay(async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Labels" })
    await userEvent.type(input, "b{Enter}")
    await expect(canvas.queryByText(/Submitted/)).toBeNull()
    await userEvent.type(input, "c")
    await userEvent.click(canvas.getByRole("button", { name: "Save" }))
    await expect(await canvas.findByText("Submitted: a|b|c")).toBeVisible()
  }),
}

export const Controlled: Story = {
  beforeEach: spyOnConsole,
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
  play: referencePlay(async ({ canvas }) => {
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Labels" }),
      "billing{Enter}"
    )
    await expect(canvas.getByText("Count: 2")).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }))
    await expect(canvas.getByText("Count: 0")).toBeVisible()
    await expect(console.warn).not.toHaveBeenCalled()
  }),
}

const longTags = [
  "ลูกค้าองค์กรขนาดใหญ่ที่มีสัญญาบริการรายปี",
  "REF-000000000000000000000000000000001",
  "VIP",
]

// A tag wider than the field is cut with an ellipsis, like a Combobox chip:
// the whole text stays in `title`, in the remove button's name and in the
// submitted value. The row keeps its width.
export const LongTags: Story = {
  render: () => (
    <div className="w-64 border border-dashed p-2">
      <form>
        <TagInput
          aria-label="ป้ายกำกับ"
          name="labels"
          defaultValue={longTags}
          removeLabel={(tag) => `ลบ ${tag}`}
          addedLabel={(tag) => `เพิ่ม ${tag} แล้ว`}
        />
      </form>
    </div>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const container = canvasElement.querySelector(".border-dashed")!
    await expect(container.scrollWidth).toBe(container.clientWidth)
    const [field] = rootsOf(canvasElement)
    await expect(box(field!).right).toBeLessThanOrEqual(box(container).right)
    const tags = [
      ...field!.querySelectorAll<HTMLElement>("[data-slot=tag-input-tag]"),
    ]
    await expect(tags).toHaveLength(3)
    for (const tag of tags) {
      await expect(box(tag).right).toBeLessThanOrEqual(box(field!).right)
      await expect(box(tag.querySelector("button")!).right).toBeLessThanOrEqual(
        box(tag).right
      )
    }
    const texts = tags.map((tag) => tag.querySelector<HTMLElement>("[title]")!)
    await expect(texts.map((text) => text.getAttribute("title"))).toEqual(
      longTags
    )
    // Cut: the long tags hold more text than they show; the short one doesn't.
    await expect(texts[0]!.scrollWidth).toBeGreaterThan(texts[0]!.clientWidth)
    await expect(texts[1]!.scrollWidth).toBeGreaterThan(texts[1]!.clientWidth)
    await expect(texts[2]!.scrollWidth).toBe(texts[2]!.clientWidth)
    await expect(getComputedStyle(texts[1]!).textOverflow).toBe("ellipsis")
    await expect(
      canvas.getByRole("button", { name: `ลบ ${longTags[1]}` })
    ).toBeVisible()
    const data = new FormData(canvasElement.querySelector("form")!)
    await expect(data.getAll("labels")).toEqual(longTags)
    await userEvent.type(
      canvas.getByRole("textbox", { name: "ป้ายกำกับ" }),
      "ใหม่{Enter}"
    )
    await expect(announcer(field!)).toHaveTextContent("เพิ่ม ใหม่ แล้ว")
  }),
}

// `controlSize` is the height, in nova 32px and 36px (a Button of size lg).
// No `data-size` is set; the span beside shows the query finds one that is.
export const Sizes: Story = {
  render: () => (
    <div className="flex w-96 flex-col gap-3">
      <TagInput aria-label="Default" defaultValue={["design"]} />
      <TagInput aria-label="Large" controlSize="lg" defaultValue={["design"]} />
      <span data-size="lg" className="sr-only">
        control
      </span>
    </div>
  ),
  play: referencePlay(async ({ canvasElement }) => {
    const [normal, large] = rootsOf(canvasElement)
    await expect(box(normal!).height).toBe(32)
    await expect(box(large!).height).toBe(36)
    await expect(canvasElement.querySelectorAll("[data-size]")).toHaveLength(1)
    await expect(canvasElement.querySelector("[data-size]")?.tagName).toBe(
      "SPAN"
    )
  }),
}

export const Misuse: Story = {
  beforeEach: silenceWarnings,
  render: () => <TagInput aria-label="Stuck" value={["fixed"]} />,
  play: referencePlay(async () => {
    await waitFor(() =>
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining("TagInput: `value` is set without")
      )
    )
  }),
}

// Runs in every style. The field is `ComboboxChips`, its tags are
// `ComboboxChip`s: with Combobox's own chips beside it, at either
// `controlSize`, empty, with tags and invalid, the boxes, paddings, radii, text
// and the invalid and focus looks are the same.
export const TagInputFollowsStyle: Story = {
  render: () => (
    <div className="grid w-72 gap-3">
      {controlSizes.map((controlSize) => (
        <Fragment key={controlSize}>
          {[false, true].map((tagged) =>
            [false, true].map((invalid) => {
              const name = `${controlSize} ${tagged ? "tagged" : "empty"} ${invalid ? "invalid" : "valid"}`
              const tags = tagged ? ["design", "billing"] : []
              return (
                <Fragment key={name}>
                  <TagInput
                    controlSize={controlSize}
                    aria-label={`ours ${name}`}
                    aria-invalid={invalid}
                    defaultValue={tags}
                    removeLabel={(tag) => `ours ${name} remove ${tag}`}
                  />
                  <Combobox multiple items={tags} defaultValue={tags}>
                    <ComboboxChips size={controlSize}>
                      <ComboboxValue>
                        {(selected: string[]) =>
                          selected.map((tag) => (
                            <ComboboxChip
                              key={tag}
                              removeLabel={`theirs ${name} remove ${tag}`}
                            >
                              {tag}
                            </ComboboxChip>
                          ))
                        }
                      </ComboboxValue>
                      <ComboboxChipsInput
                        aria-label={`theirs ${name}`}
                        aria-invalid={invalid}
                      />
                    </ComboboxChips>
                  </Combobox>
                </Fragment>
              )
            })
          )}
        </Fragment>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const rootOf = (label: string) =>
      canvas
        .getByLabelText(label)
        .closest<HTMLElement>(
          "[data-slot=tag-input],[data-slot=combobox-chips]"
        )!
    const shape = (root: HTMLElement) => {
      const style = getComputedStyle(root)
      const input = root.querySelector("input")!
      return {
        width: box(root).width,
        height: box(root).height,
        minHeight: style.minHeight,
        padding: style.padding,
        borderWidth: style.borderWidth,
        borderRadius: style.borderRadius,
        gap: style.gap,
        fontSize: style.fontSize,
        lineHeight: style.lineHeight,
        inputHeight: box(input).height,
        tags: [
          ...root.querySelectorAll(
            "[data-slot=tag-input-tag],[data-slot=combobox-chip]"
          ),
        ].map((tag) => {
          const chip = getComputedStyle(tag)
          return {
            height: box(tag).height,
            width: box(tag).width,
            padding: chip.padding,
            borderRadius: chip.borderRadius,
            fontSize: chip.fontSize,
            fontWeight: chip.fontWeight,
            gap: chip.gap,
            backgroundColor: chip.backgroundColor,
            color: chip.color,
          }
        }),
        removes: [
          ...root.querySelectorAll(
            "[data-slot=tag-input-remove],[data-slot=combobox-chip-remove]"
          ),
        ].map((button) => {
          const remove = getComputedStyle(button)
          return {
            width: box(button).width,
            height: box(button).height,
            margin: remove.margin,
            opacity: remove.opacity,
          }
        }),
      }
    }
    const modes = ["valid", "invalid"]
    for (const controlSize of controlSizes) {
      for (const tagged of ["empty", "tagged"]) {
        for (const mode of modes) {
          const name = `${controlSize} ${tagged} ${mode}`
          const ours = rootOf(`ours ${name}`)
          const theirs = rootOf(`theirs ${name}`)
          await expect(shape(ours), name).toEqual(shape(theirs))
          await expect(look(ours), name).toEqual(look(theirs))
          const resting = look(ours)
          const focused = []
          for (const root of [ours, theirs]) {
            root.querySelector("input")!.focus()
            await settled(root)
            focused.push(look(root))
            root.querySelector("input")!.blur()
            await settled(root)
          }
          await expect(focused[0], name).toEqual(focused[1])
          // Guards against two fields that both show nothing on focus. An
          // invalid field has its ring at rest, so only a valid one differs.
          if (mode === "valid")
            await expect(focused[0], name).not.toEqual(resting)
        }
        // Guards against `aria-invalid` reaching neither of them.
        await expect(
          look(rootOf(`ours ${controlSize} ${tagged} invalid`))
        ).not.toEqual(look(rootOf(`ours ${controlSize} ${tagged} valid`)))
      }
    }
    // Guards against a `controlSize` that reaches neither of them, and
    // against the two growing by different amounts.
    const height = (label: string) => box(rootOf(label)).height
    await expect(
      height("ours lg empty valid") - height("ours default empty valid")
    ).toBe(
      height("theirs lg empty valid") - height("theirs default empty valid")
    )
  },
}

// Runs in every style: a plain class of the caller's beats our rule, and its
// width beats the `w-full` the root has so that it fills a flex row. The
// padding that the rule sets while there are tags (upstream's own
// `has-data-[slot=…]:px-*`) is beaten by the same variant, as in
// `ComboboxChips`; a plain `px-*` beats the padding of an empty field.
export const TagInputClassNameWins: Story = {
  render: () => (
    <div className="grid gap-3">
      <div className="flex w-72">
        <TagInput aria-label="Fills" defaultValue={["design"]} />
      </div>
      <div className="flex w-72">
        <TagInput
          aria-label="Styled"
          defaultValue={["design"]}
          className="min-h-20 w-40 cursor-pointer rounded-[7px] border-4 has-data-[slot=tag-input-tag]:px-6"
        />
      </div>
      <div className="flex w-72">
        <TagInput aria-label="Empty" className="px-6" />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const root = (name: string) =>
      canvas
        .getByRole("textbox", { name })
        .closest<HTMLElement>("[data-slot=tag-input]")!
    const fills = root("Fills")
    const styled = root("Styled")
    await expect(box(fills).width).toBe(288)
    await expect(box(styled).width).toBe(160)
    await expect(box(styled).height).toBeGreaterThanOrEqual(80)
    const style = getComputedStyle(styled)
    await expect(style.borderRadius).toBe("7px")
    await expect(style.borderTopWidth).toBe("4px")
    await expect(style.cursor).toBe("pointer")
    await expect(style.paddingLeft).toBe("24px")
    await expect(style.paddingRight).toBe("24px")
    await expect(getComputedStyle(root("Empty")).paddingLeft).toBe("24px")
    // Guards against a rule that already sets these: the control has not got
    // the caller's values.
    await expect(getComputedStyle(fills).cursor).toBe("text")
    await expect(getComputedStyle(fills).borderRadius).not.toBe("7px")
    await expect(getComputedStyle(fills).borderTopWidth).not.toBe("4px")
    await expect(getComputedStyle(fills).paddingLeft).not.toBe("24px")
  },
}

// Runs in every style. A flex item is by default no narrower than its
// content; the root is, so beside a fixed sibling it takes only the room left,
// and the row doesn't overflow.
export const InFlexRow: Story = {
  render: () => (
    <div className="flex w-64 gap-2">
      <Button className="w-40 shrink-0">Add all</Button>
      <TagInput
        aria-label="Squeezed"
        defaultValue={[
          "REF-0000000000000000000000000000000000000000000000000000001",
          "ลูกค้าองค์กรขนาดใหญ่ที่มีสัญญาบริการรายปี",
        ]}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const root = canvas
      .getByRole("textbox", { name: "Squeezed" })
      .closest<HTMLElement>("[data-slot=tag-input]")!
    const row = root.parentElement!
    // 256px less the button and the gap.
    await expect(box(root).width).toBe(256 - 160 - 8)
    await expect(box(root).right).toBeLessThanOrEqual(box(row).right)
    await expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth)
  },
}

// Runs in every style. In a plain Field nothing is wired by itself, so the
// label names the input through `htmlFor` and `id`. What the caller set on the
// Field is read: the ids of its label and description, and its `data-invalid`.
// A caller's own `aria-label`, `aria-describedby` and `aria-invalid` win.
export const InField: Story = {
  render: function Plain() {
    const [invalid, setInvalid] = useState(false)
    return (
      <div className="grid w-96 gap-6">
        <Field data-invalid={invalid ? "true" : undefined}>
          <FieldLabel id="plain-label" htmlFor="plain-tags">
            Recipients
          </FieldLabel>
          <TagInput id="plain-tags" defaultValue={["preeya@company.com"]} />
          <FieldDescription id="plain-hint">
            Separate addresses with a comma.
          </FieldDescription>
        </Field>
        <Button
          className="self-start"
          onClick={() => setInvalid((current) => !current)}
        >
          Toggle invalid
        </Button>
        <Field data-invalid="true">
          <FieldLabel id="own-label" htmlFor="own-tags">
            Field label
          </FieldLabel>
          <TagInput
            id="own-tags"
            aria-label="Own name"
            aria-describedby="own-hint"
            aria-invalid={false}
            defaultValue={["design"]}
          />
          <FieldDescription id="field-hint">From the Field.</FieldDescription>
          <FieldDescription id="own-hint">From the caller.</FieldDescription>
        </Field>
      </div>
    )
  },
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole("textbox", { name: "Recipients" })
    const [field, own] = rootsOf(canvasElement)
    await waitFor(() =>
      expect(input).toHaveAttribute("aria-labelledby", "plain-label")
    )
    await waitFor(() =>
      expect(input).toHaveAccessibleDescription(
        "Separate addresses with a comma."
      )
    )
    await expect(input).not.toHaveAttribute("aria-invalid")
    await userEvent.click(canvas.getByText("Recipients"))
    await expect(input).toHaveFocus()
    input.blur()
    await settled(field!)
    const resting = look(field!)

    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle invalid" })
    )
    await waitFor(() => expect(input).toHaveAttribute("aria-invalid", "true"))
    await settled(field!)
    // The control: the same root before the Field was marked invalid.
    await expect(look(field!)).not.toEqual(resting)
    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle invalid" })
    )
    await waitFor(() => expect(input).not.toHaveAttribute("aria-invalid"))
    await settled(field!)
    await expect(look(field!)).toEqual(resting)

    // Whatever the Field says, the caller's props win. The Field is invalid
    // and has a label, and none of it reaches this input.
    const named = canvas.getByRole("textbox", { name: "Own name" })
    await expect(named).not.toHaveAttribute("aria-labelledby")
    await expect(named).toHaveAccessibleDescription("From the caller.")
    await expect(named).not.toHaveAttribute("aria-invalid", "true")
    await expect(look(own!)).toEqual(resting)
  },
}

// Runs in every style. In a Field with Base UI's Field.Root props, the label,
// description, error, invalid and disabled arrive by themselves. The input is
// a plain one, so the Field's `name` is not the control's: the tags are
// submitted under the control's `name` only. The play ends valid.
export const InConnectedField: Story = {
  beforeEach: spyOnConsole,
  render: function Connected() {
    const [invalid, setInvalid] = useState(false)
    return (
      <form className="grid w-96 gap-4" data-testid="connected-form">
        <Field name="recipients-field" invalid={invalid}>
          <FieldLabel htmlFor="connected-tags">Recipients</FieldLabel>
          <TagInput
            id="connected-tags"
            name="recipients"
            defaultValue={["preeya@company.com", "somchai@company.com"]}
          />
          <FieldDescription>Separate addresses with a comma.</FieldDescription>
          <FieldError>One address is wrong.</FieldError>
        </Field>
        <Button
          type="button"
          className="self-start"
          onClick={() => setInvalid((current) => !current)}
        >
          Toggle invalid
        </Button>
        {/* Hidden: a disabled field's tags are dimmed to 50% by upstream's own
            rule, under 4.5:1 for axe, which exempts only a disabled control. */}
        <div hidden>
          <Field name="cc-field" disabled>
            <FieldLabel>Copy</FieldLabel>
            <TagInput name="cc" defaultValue={["wanida@company.com"]} />
          </Field>
        </div>
      </form>
    )
  },
  play: async ({ canvas, canvasElement }) => {
    const input = (await canvas.findByRole("textbox", {
      name: "Recipients",
    })) as HTMLInputElement
    const label = canvas.getByText("Recipients", { selector: "label" })
    // The label names the input without a `for` of Base UI's: the caller's
    // `htmlFor` is what the label has, and clicking it focuses the input.
    await expect(label).toHaveAttribute("for", input.id)
    await expect(input.id).toBe("connected-tags")
    await expect(label.id).not.toBe("")
    await expect(input).toHaveAttribute("aria-labelledby", label.id)
    await waitFor(() =>
      expect(input).toHaveAccessibleDescription(
        "Separate addresses with a comma."
      )
    )
    const ids = [...canvasElement.querySelectorAll("[id]")].map(({ id }) => id)
    await expect(new Set(ids).size).toBe(ids.length)

    const copy = canvas.getByLabelText("Copy")
    await waitFor(() => expect(copy).toBeDisabled())
    await expect(
      canvasElement.querySelectorAll("[data-slot=tag-input-remove]")
    ).toHaveLength(2)

    // The control's name alone is submitted. The disabled Field's tags are not.
    const form = canvas.getByTestId("connected-form") as HTMLFormElement
    const data = new FormData(form)
    await expect(data.getAll("recipients")).toEqual([
      "preeya@company.com",
      "somchai@company.com",
    ])
    await expect(data.has("recipients-field")).toBe(false)
    await expect(data.has("cc")).toBe(false)
    await expect([...data.keys()]).toEqual(["recipients", "recipients"])

    await userEvent.click(label)
    await expect(input).toHaveFocus()
    input.blur()
    const [field] = rootsOf(canvasElement)
    await settled(field!)
    const resting = look(field!)

    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle invalid" })
    )
    await waitFor(() => expect(input).toHaveAttribute("aria-invalid", "true"))
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "One address is wrong."
    )
    await expect(input).toHaveAccessibleDescription(
      "Separate addresses with a comma. One address is wrong."
    )
    await settled(field!)
    await expect(look(field!)).not.toEqual(resting)

    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle invalid" })
    )
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
    await waitFor(() => expect(input).not.toHaveAttribute("aria-invalid"))
    await settled(field!)
    await expect(look(field!)).toEqual(resting)
    await expect(console.error).not.toHaveBeenCalled()
    await expect(console.warn).not.toHaveBeenCalled()
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-80 gap-2">
      {controlSizes.map((controlSize) => (
        <Fragment key={controlSize}>
          <TagInput
            controlSize={controlSize}
            aria-label={`${controlSize} empty`}
            placeholder="Add a label"
          />
          <TagInput
            controlSize={controlSize}
            aria-label={`${controlSize} filled`}
            defaultValue={["design", "billing", "urgent"]}
          />
          <TagInput
            controlSize={controlSize}
            aria-label={`${controlSize} invalid`}
            aria-invalid
            defaultValue={["design"]}
          />
          {/* No tags: a disabled field dims them to 50%, under 4.5:1 for axe,
              which exempts only a disabled control (see DisabledAndReadOnly). */}
          <TagInput
            controlSize={controlSize}
            aria-label={`${controlSize} disabled`}
            disabled
          />
          <TagInput
            controlSize={controlSize}
            aria-label={`${controlSize} read only`}
            readOnly
            defaultValue={["design"]}
          />
          <TagInput
            controlSize={controlSize}
            aria-label={`${controlSize} long`}
            defaultValue={longTags}
          />
        </Fragment>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
