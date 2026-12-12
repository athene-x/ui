import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  IconCalendar,
  IconCopy,
  IconCurrencyBaht,
  IconCurrencyDollar,
  IconMail,
  IconNote,
  IconSearch,
  IconWorld,
  IconX,
} from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"
import { useRef, useState } from "react"
import { expect, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Field, FieldLabel } from "@athene-x/ui/components/field"
import { Input } from "@athene-x/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "@athene-x/ui/components/input-group"
import { Textarea } from "@athene-x/ui/components/textarea"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

// P15: in maia, luma and rhea upstream's add-on text (InputGroupText, a
// label's text, a ghost button's text) is muted-foreground on the group's
// tinted background, under 4.5:1, and upstream's own examples carry a
// color-contrast exception for it. So visible add-ons here hold icons,
// screen reader text or buttons with a variant of their own; add-on text is
// compared in a hidden container in InputGroupMatchesUpstream.

const meta = {
  title: "Components/Input Group",
  component: InputGroup,
} satisfies Meta<typeof InputGroup>

export default meta
type Story = StoryObj<typeof meta>

// An add-on with `htmlFor` is a <label>: clicking it focuses the control,
// and its text names it.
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
          onChange={(event) => setValue(event.target.value)}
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Search tools" })
    const input = canvas.getByRole("searchbox", { name: "Search customers" })
    const clear = canvas.getByRole("button", { name: "Clear search" })
    const label = canvas.getByText("Search customers").parentElement!
    // nova: upstream's cn-input-group is h-8.
    await expect(group.offsetHeight).toBe(32)
    await expect(label.tagName).toBe("LABEL")
    await expect(label).toHaveAttribute("for", "group-search")
    await expect(label).not.toHaveAttribute("role")
    await expect(clear).toBeDisabled()
    await userEvent.click(label)
    await expect(input).toHaveFocus()
    await userEvent.type(input, "Northpeak")
    await expect(clear).toBeEnabled()
    await userEvent.tab()
    await expect(clear).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(input).toHaveValue("")
    await expect(input).toHaveFocus()
  }),
}

// `htmlFor` also reaches a textarea, which upstream's click handler (it looks
// for an <input>) does not.
export const BlockAccessories: Story = {
  render: () => (
    <InputGroup aria-label="บันทึก" className="w-48">
      <InputGroupAddon align="block-start" htmlFor="group-note">
        <IconNote aria-hidden="true" />
        <span className="sr-only">บันทึก</span>
      </InputGroupAddon>
      <InputGroupTextarea id="group-note" />
      <InputGroupAddon align="block-end">
        <InputGroupButton size="sm" variant="default" className="ml-auto">
          Save
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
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
    const save = canvas.getByRole("button", { name: "Save" })
    await expect(save.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      note.getBoundingClientRect().bottom
    )
    const label = canvas.getByText("บันทึก").parentElement!
    await expect(label.tagName).toBe("LABEL")
    note.blur()
    await userEvent.click(label)
    await expect(note).toHaveFocus()
  }),
}

export const InvalidAndDisabled: Story = {
  render: () => (
    <div className="grid w-56 gap-3">
      <InputGroup>
        <InputGroupInput aria-label="Unavailable" disabled value="Inactive" />
      </InputGroup>
      <InputGroup size="lg">
        <InputGroupAddon>
          <IconCurrencyDollar aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput aria-label="Amount" aria-invalid="true" />
      </InputGroup>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const unavailable = canvas.getByRole("textbox", { name: "Unavailable" })
    const amount = canvas.getByRole("textbox", { name: "Amount" })
    await expect(unavailable).toBeDisabled()
    // nova: upstream's h-8, and `lg` is cn-button-size-lg's h-9.
    await expect(unavailable.parentElement!.offsetHeight).toBe(32)
    await userEvent.tab()
    await expect(amount).toHaveFocus()
    await expect(amount.parentElement!.offsetHeight).toBe(36)
    await expect(amount.parentElement).not.toHaveAttribute("data-size")
    await expect(getComputedStyle(amount.parentElement!).borderTopColor).toBe(
      getComputedStyle(document.documentElement)
        .getPropertyValue("--destructive")
        .trim()
    )
  }),
}

// Without `htmlFor` an add-on is upstream's box, whose click handler focuses
// the group's input.
export const RenderProp: Story = {
  render: () => (
    <InputGroup render={<fieldset aria-label="Price" className="w-56" />}>
      <InputGroupAddon render={<span className="font-mono" />}>
        <IconCurrencyBaht aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput aria-label="Price in baht" inputMode="decimal" />
      <InputGroupAddon align="inline-end">
        <IconCalendar aria-hidden="true" />
      </InputGroupAddon>
    </InputGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Price" })
    await expect(group.tagName).toBe("FIELDSET")
    await expect(group).toHaveAttribute("data-slot", "input-group")
    await expect(group.getBoundingClientRect().width).toBe(224)
    const currency = group.querySelector<HTMLElement>(
      "[data-align=inline-start]"
    )!
    await expect(currency.tagName).toBe("SPAN")
    await expect(currency).toHaveAttribute("data-slot", "input-group-addon")
    await expect(currency).toHaveAttribute("data-align", "inline-start")
    await expect(getComputedStyle(currency).fontFamily).toMatch(/mono/i)
    const input = canvas.getByRole("textbox", { name: "Price in baht" })
    await expect(input).toHaveAttribute("data-slot", "input-group-control")
    const suffix = group.querySelector<HTMLElement>("[data-align=inline-end]")!
    await expect(suffix.tagName).toBe("DIV")
    await expect(suffix).not.toHaveAttribute("for")
    await userEvent.click(suffix)
    await expect(input).toHaveFocus()
    await expect(currency.getBoundingClientRect().right).toBeLessThanOrEqual(
      input.getBoundingClientRect().left
    )
    await expect(input.getBoundingClientRect().right).toBeLessThanOrEqual(
      suffix.getBoundingClientRect().left
    )
  }),
}

// Upstream's input group, copied from its input-group.tsx
// (scripts/replicas.test.ts keeps the copy equal), to compare with. Its
// Button, Input and Textarea are ours, which render as upstream's with
// upstream's props.
// upstream-replica: input-group InputGroup inputGroupAddonVariants InputGroupAddon inputGroupButtonVariants InputGroupButton InputGroupText InputGroupInput InputGroupTextarea
function UpstreamInputGroup({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-group"
      role="group"
      className={cn(
        "group/input-group cn-input-group relative flex w-full min-w-0 items-center outline-none has-[>textarea]:h-auto",
        className
      )}
      {...props}
    />
  )
}

const upstreamInputGroupAddonVariants = cva(
  "cn-input-group-addon flex cursor-text items-center justify-center select-none",
  {
    variants: {
      align: {
        "inline-start": "cn-input-group-addon-align-inline-start order-first",
        "inline-end": "cn-input-group-addon-align-inline-end order-last",
        "block-start":
          "cn-input-group-addon-align-block-start order-first w-full justify-start",
        "block-end":
          "cn-input-group-addon-align-block-end order-last w-full justify-start",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  }
)

function UpstreamInputGroupAddon({
  className,
  align = "inline-start",
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof upstreamInputGroupAddonVariants>) {
  return (
    <div
      role="group"
      data-slot="input-group-addon"
      data-align={align}
      className={cn(upstreamInputGroupAddonVariants({ align }), className)}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("button")) {
          return
        }
        e.currentTarget.parentElement?.querySelector("input")?.focus()
      }}
      {...props}
    />
  )
}

const upstreamInputGroupButtonVariants = cva(
  "cn-input-group-button flex items-center shadow-none",
  {
    variants: {
      size: {
        xs: "cn-input-group-button-size-xs",
        sm: "cn-input-group-button-size-sm",
        "icon-xs": "cn-input-group-button-size-icon-xs",
        "icon-sm": "cn-input-group-button-size-icon-sm",
      },
    },
    defaultVariants: {
      size: "xs",
    },
  }
)

function UpstreamInputGroupButton({
  className,
  type = "button",
  variant = "ghost",
  size = "xs",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "size" | "type"> &
  VariantProps<typeof upstreamInputGroupButtonVariants> & {
    type?: "button" | "submit" | "reset"
  }) {
  return (
    <Button
      type={type}
      data-size={size}
      variant={variant}
      className={cn(upstreamInputGroupButtonVariants({ size }), className)}
      {...props}
    />
  )
}

function UpstreamInputGroupText({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "cn-input-group-text flex items-center [&_svg]:pointer-events-none",
        className
      )}
      {...props}
    />
  )
}

function UpstreamInputGroupInput({
  className,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <Input
      data-slot="input-group-control"
      className={cn("cn-input-group-input flex-1", className)}
      {...props}
    />
  )
}

function UpstreamInputGroupTextarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <Textarea
      data-slot="input-group-control"
      className={cn("cn-input-group-textarea flex-1 resize-none", className)}
      {...props}
    />
  )
}
// end upstream-replica

const upstreamParts = {
  InputGroup: UpstreamInputGroup,
  InputGroupAddon: UpstreamInputGroupAddon,
  InputGroupButton: UpstreamInputGroupButton,
  InputGroupText: UpstreamInputGroupText,
  InputGroupInput: UpstreamInputGroupInput,
  InputGroupTextarea: UpstreamInputGroupTextarea,
}

type Parts = typeof upstreamParts

const ourParts: Parts = {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupInput,
  InputGroupTextarea,
}

type Case = {
  name: string
  render: (parts: Parts, side: string) => React.ReactNode
}

// Each case renders the same markup with our parts and with upstream's;
// `side` keeps names and ids apart.
const upstreamCases: Case[] = [
  {
    name: "input",
    render: (p, side) => (
      <p.InputGroup>
        <p.InputGroupInput
          aria-label={`Customer ${side}`}
          placeholder="Customer name"
        />
      </p.InputGroup>
    ),
  },
  {
    name: "addons on both sides",
    render: (p, side) => (
      <p.InputGroup>
        <p.InputGroupAddon>
          <IconWorld aria-hidden="true" />
        </p.InputGroupAddon>
        <p.InputGroupInput aria-label={`Site ${side}`} defaultValue="acme" />
        <p.InputGroupAddon align="inline-end">
          <p.InputGroupButton size="icon-xs" aria-label="Clear">
            <IconX aria-hidden="true" />
          </p.InputGroupButton>
        </p.InputGroupAddon>
      </p.InputGroup>
    ),
  },
  ...(["xs", "sm", "icon-xs", "icon-sm"] as const).map((size) => ({
    name: `button ${size}`,
    render: (p: Parts, side: string) => (
      <p.InputGroup>
        <p.InputGroupAddon>
          <IconSearch aria-hidden="true" />
        </p.InputGroupAddon>
        <p.InputGroupInput aria-label={`Search ${size} ${side}`} />
        <p.InputGroupAddon align="inline-end">
          {size.startsWith("icon") ? (
            <p.InputGroupButton size={size} aria-label="Copy">
              <IconCopy aria-hidden="true" />
            </p.InputGroupButton>
          ) : (
            <p.InputGroupButton size={size} variant="secondary">
              <IconCopy aria-hidden="true" />
              Copy
            </p.InputGroupButton>
          )}
        </p.InputGroupAddon>
      </p.InputGroup>
    ),
  })),
  {
    name: "block addons with a textarea",
    render: (p, side) => (
      <p.InputGroup>
        <p.InputGroupAddon align="block-start">
          <IconNote aria-hidden="true" />
        </p.InputGroupAddon>
        <p.InputGroupTextarea aria-label={`Note ${side}`} />
        <p.InputGroupAddon align="block-end">
          <p.InputGroupButton size="sm" variant="default" className="ml-auto">
            Send
          </p.InputGroupButton>
        </p.InputGroupAddon>
      </p.InputGroup>
    ),
  },
  {
    name: "block addon with an input",
    render: (p, side) => (
      <p.InputGroup>
        <p.InputGroupInput aria-label={`Title ${side}`} />
        <p.InputGroupAddon align="block-end">
          <p.InputGroupButton size="xs" variant="secondary">
            Generate
          </p.InputGroupButton>
        </p.InputGroupAddon>
      </p.InputGroup>
    ),
  },
  {
    name: "invalid",
    render: (p, side) => (
      <p.InputGroup>
        <p.InputGroupInput
          aria-label={`Email ${side}`}
          aria-invalid="true"
          defaultValue="wrong"
        />
      </p.InputGroup>
    ),
  },
  {
    name: "disabled",
    render: (p, side) => (
      <p.InputGroup>
        <p.InputGroupInput aria-label={`Code ${side}`} disabled />
        <p.InputGroupAddon align="inline-end">
          <IconCalendar aria-hidden="true" />
        </p.InputGroupAddon>
      </p.InputGroup>
    ),
  },
  {
    name: "in a field",
    render: (p, side) => (
      <Field>
        <FieldLabel htmlFor={`field-email-${side}`}>Email</FieldLabel>
        <p.InputGroup>
          <p.InputGroupAddon>
            <IconMail aria-hidden="true" />
          </p.InputGroupAddon>
          <p.InputGroupInput id={`field-email-${side}`} type="email" />
        </p.InputGroup>
      </Field>
    ),
  },
]

// Add-on text, which fails the contrast check in three styles (see the top
// of this file), so these render in a hidden container.
const hiddenCases: Case[] = [
  {
    name: "text addons",
    render: (p, side) => (
      <p.InputGroup>
        <p.InputGroupAddon>
          <p.InputGroupText>https://</p.InputGroupText>
        </p.InputGroupAddon>
        <p.InputGroupInput aria-label={`Domain ${side}`} />
        <p.InputGroupAddon align="inline-end">
          <p.InputGroupText>.com</p.InputGroupText>
          <p.InputGroupButton>Copy</p.InputGroupButton>
        </p.InputGroupAddon>
      </p.InputGroup>
    ),
  },
  {
    name: "block text addons",
    render: (p, side) => (
      <p.InputGroup>
        <p.InputGroupAddon align="block-start">
          <p.InputGroupText>Note</p.InputGroupText>
        </p.InputGroupAddon>
        <p.InputGroupTextarea aria-label={`Comment ${side}`} />
        <p.InputGroupAddon align="block-end">
          <p.InputGroupText>0 of 280</p.InputGroupText>
        </p.InputGroupAddon>
      </p.InputGroup>
    ),
  },
]

function renderCases(cases: Case[], prefix: string) {
  return cases.map(({ name, render }, index) => (
    <div key={name} className="grid grid-cols-[16rem_16rem] gap-3">
      <div data-testid={`${prefix}ours-${index}`}>
        {render(ourParts, "ours")}
      </div>
      <div data-testid={`${prefix}upstream-${index}`}>
        {render(upstreamParts, "upstream")}
      </div>
    </div>
  ))
}

/**
 * Runs in every style. With upstream's props only, the input group renders
 * as upstream's: every element has the same class and attribute names, and
 * the same computed style and box. Review Focus 1: real controls in the
 * group, add-ons on both sides and each of upstream's button sizes.
 */
export const InputGroupMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      {renderCases(upstreamCases, "")}
      <div hidden>{renderCases(hiddenCases, "hidden-")}</div>
    </div>
  ),
  play: async ({ canvas }) => {
    const cases = [
      ...upstreamCases.map(({ name }, index) => ({ name, prefix: "", index })),
      ...hiddenCases.map(({ name }, index) => ({
        name,
        prefix: "hidden-",
        index,
      })),
    ]
    for (const { name, prefix, index } of cases) {
      const ours = canvas.getByTestId(`${prefix}ours-${index}`)
      const theirs = canvas.getByTestId(`${prefix}upstream-${index}`)
      const ourElements = [...ours.querySelectorAll("*")]
      const theirElements = [...theirs.querySelectorAll("*")]
      await expect(ourElements.length, name).toBe(theirElements.length)
      for (const [at, element] of ourElements.entries()) {
        const upstream = theirElements[at]!
        await expect(element.tagName, name).toBe(upstream.tagName)
        await expect(element.getAttribute("class"), name).toBe(
          upstream.getAttribute("class")
        )
        await expect(new Set(element.getAttributeNames()), name).toEqual(
          new Set(upstream.getAttributeNames())
        )
      }
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

const newButtonSizes = ["default", "lg", "icon", "icon-lg"] as const

/**
 * Runs in every style. An `lg` group is as high as the style's
 * `Button size="lg"` and its input follows it; with a block add-on or a
 * textarea it still grows; no prop is upstream's height; the caller's
 * className on the group wins over `lg`, and on the input it loses. The sizes InputGroupButton adds are Button's
 * own, and `lg` buttons fit an `lg` group.
 */
export const InputGroupSizeInEveryStyle: Story = {
  render: () => (
    <div className="grid w-80 gap-3">
      <InputGroup aria-label="default">
        <InputGroupInput aria-label="default input" />
      </InputGroup>
      <UpstreamInputGroup aria-label="upstream">
        <UpstreamInputGroupInput aria-label="upstream input" />
      </UpstreamInputGroup>
      <div className="flex items-start gap-2">
        <InputGroup size="lg" aria-label="lg">
          <InputGroupInput aria-label="lg input" />
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="lg" variant="default">
              Find
            </InputGroupButton>
            <InputGroupButton size="icon-lg" aria-label="Clear">
              <IconX aria-hidden="true" />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <Button size="lg">Save</Button>
      </div>
      <InputGroup size="lg" aria-label="lg block">
        <InputGroupAddon align="block-start">
          <IconNote aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput aria-label="lg block input" />
      </InputGroup>
      <InputGroup size="lg" aria-label="lg textarea">
        <InputGroupTextarea aria-label="lg note" />
      </InputGroup>
      <InputGroup size="lg" className="h-12" aria-label="caller">
        <InputGroupInput aria-label="caller input" />
      </InputGroup>
      <InputGroup size="lg" aria-label="caller on input">
        <InputGroupInput className="h-12" aria-label="caller class on input" />
      </InputGroup>
      {newButtonSizes.map((size) => {
        // Icon buttons are named by aria-label, the others by their text.
        const icon = size.startsWith("icon")
        return (
          <div key={size} className="flex items-start gap-2">
            <InputGroupButton
              size={size}
              aria-label={icon ? `ours ${size}` : undefined}
            >
              <IconCopy aria-hidden="true" />
              {icon ? null : `ours ${size}`}
            </InputGroupButton>
            <Button
              size={size}
              variant="ghost"
              aria-label={icon ? `button ${size}` : undefined}
            >
              <IconCopy aria-hidden="true" />
              {icon ? null : `button ${size}`}
            </Button>
          </div>
        )
      })}
    </div>
  ),
  play: async ({ canvas }) => {
    const box = (element: HTMLElement) => element.getBoundingClientRect()
    const group = (name: string) => canvas.getByRole("group", { name })
    const height = (name: string) => box(group(name)).height
    const inputHeight = (name: string) =>
      box(canvas.getByRole("textbox", { name })).height

    await expect(height("lg")).toBe(
      box(canvas.getByRole("button", { name: "Save" })).height
    )
    await expect(height("lg")).toBeGreaterThan(height("default"))
    await expect(group("lg")).not.toHaveAttribute("data-size")
    // The control follows the group, as upstream's input is as high as
    // upstream's group.
    await expect(inputHeight("default input")).toBe(height("default"))
    await expect(inputHeight("lg input")).toBe(height("lg"))
    for (const name of ["Find", "Clear"]) {
      const button = canvas.getByRole("button", { name })
      await expect(box(button).height, name).toBeLessThanOrEqual(height("lg"))
      await expect(box(button).top, name).toBeGreaterThanOrEqual(
        box(group("lg")).top
      )
    }
    await expect(height("lg block")).toBeGreaterThan(height("lg"))
    await expect(height("lg textarea")).toBeGreaterThan(height("lg"))

    await expect(height("default")).toBe(height("upstream"))
    await expect(inputHeight("default input")).toBe(
      inputHeight("upstream input")
    )

    // The caller's height class wins on the group. Inside an `lg` group the
    // input's height comes from the group, so on InputGroupInput it loses.
    await expect(height("caller")).toBe(48)
    await expect(height("caller on input")).toBe(height("lg"))
    await expect(inputHeight("caller class on input")).toBe(height("lg"))

    for (const size of newButtonSizes) {
      const ours = canvas.getByRole("button", { name: `ours ${size}` })
      const button = canvas.getByRole("button", { name: `button ${size}` })
      await expect(ours, size).toHaveAttribute("data-size", size)
      await expect(box(ours).height, size).toBe(box(button).height)
      if (size.startsWith("icon")) {
        await expect(box(ours).width, size).toBe(box(button).width)
      }
    }
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-80 gap-3">
      {(["default", "lg"] as const).map((size) => (
        <React.Fragment key={size}>
          <InputGroup size={size}>
            <InputGroupAddon>
              <IconSearch aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              aria-label={`${size} search`}
              placeholder="Search"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size={size === "lg" ? "icon-lg" : "icon"}
                aria-label="Clear"
              >
                <IconX aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          <InputGroup size={size}>
            <InputGroupAddon htmlFor={`matrix-${size}-site`}>
              <IconWorld aria-hidden="true" />
              <span className="sr-only">Site</span>
            </InputGroupAddon>
            <InputGroupInput id={`matrix-${size}-site`} defaultValue="acme" />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size={size === "lg" ? "lg" : "default"}
                variant="secondary"
              >
                Visit
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          <InputGroup size={size}>
            <InputGroupInput
              aria-label={`${size} invalid`}
              aria-invalid="true"
              defaultValue="wrong"
            />
          </InputGroup>
          <InputGroup size={size}>
            <InputGroupInput aria-label={`${size} disabled`} disabled />
          </InputGroup>
          <InputGroup size={size}>
            <InputGroupAddon
              align="block-start"
              htmlFor={`matrix-${size}-note`}
            >
              <IconNote aria-hidden="true" />
              <span className="sr-only">Note</span>
            </InputGroupAddon>
            <InputGroupTextarea id={`matrix-${size}-note`} />
            <InputGroupAddon align="block-end">
              <InputGroupButton
                size={size === "lg" ? "lg" : "sm"}
                variant="default"
                className="ml-auto"
              >
                Send
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </React.Fragment>
      ))}
      <InputGroup render={<fieldset aria-label="Price" />}>
        <InputGroupAddon render={<span />}>
          <IconCurrencyBaht aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput aria-label="Price in baht" />
      </InputGroup>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
