import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconPlus } from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"
import { expect, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
} from "@athene-x/ui/components/button-group"
import { Input } from "@athene-x/ui/components/input"
import { Separator } from "@athene-x/ui/components/separator"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Button Group",
  component: ButtonGroup,
} satisfies Meta<typeof ButtonGroup>

export default meta
type Story = StoryObj<typeof meta>

// Upstream joins the controls by removing the border and the rounding on the
// sides that touch (`border-l-0`, `rounded-l-none` on every `data-slot`
// sibling after the first), so the checks read those, not a negative margin.
export const Keyboard: Story = {
  render: function Example() {
    const [page, setPage] = React.useState(1)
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const previous = canvas.getByRole("button", { name: "Previous" })
    const next = canvas.getByRole("button", { name: "Next" })
    await expect(previous).toBeDisabled()
    await expect(getComputedStyle(previous).borderStartEndRadius).toBe("0px")
    await expect(getComputedStyle(next).borderStartStartRadius).toBe("0px")
    await expect(getComputedStyle(next).borderLeftWidth).toBe("0px")
    await userEvent.tab()
    await expect(next).toHaveFocus()
    await expect(getComputedStyle(next).zIndex).toBe("10")
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByRole("status")).toHaveTextContent("Page 2")
    await userEvent.tab({ shift: true })
    await expect(previous).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByRole("status")).toHaveTextContent("Page 1")
  }),
}

export const Vertical: Story = {
  render: () => (
    <ButtonGroup
      orientation="vertical"
      aria-label="Workspace actions"
      className="gap-px"
      render={<section data-region="actions" className="bg-muted" />}
    >
      <Button variant="outline">Open</Button>
      <ButtonGroupSeparator orientation="horizontal" />
      <Button variant="outline" disabled>
        Archive
      </Button>
      <Button variant="outline">Share</Button>
    </ButtonGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    // The rendered element replaces the <div> and keeps the group's role,
    // data-slot and data-orientation; its own props and classes are kept too.
    const group = canvas.getByRole("group", { name: "Workspace actions" })
    await expect(group.tagName).toBe("SECTION")
    await expect(group).toHaveAttribute("data-slot", "button-group")
    await expect(group).toHaveAttribute("data-orientation", "vertical")
    await expect(group).toHaveAttribute("data-region", "actions")
    await expect(group).toHaveClass("bg-muted", "gap-px", "flex-col")
    await expect(getComputedStyle(group).flexDirection).toBe("column")
    const open = canvas.getByRole("button", { name: "Open" })
    const share = canvas.getByRole("button", { name: "Share" })
    await expect(getComputedStyle(open).borderBottomLeftRadius).toBe("0px")
    await expect(getComputedStyle(share).borderTopWidth).toBe("0px")
    await userEvent.tab()
    await expect(open).toHaveFocus()
    await userEvent.tab()
    await expect(share).toHaveFocus()
  }),
}

// Upstream's `border-l-0` and `rounded-r-none` are physical classes (the CLI
// turns them logical when it installs them), so in this right-to-left page the
// button on the left is the one without its left border.
export const NarrowAndTranslated: Story = {
  render: () => (
    <div dir="rtl" className="w-40">
      <ButtonGroup aria-label="تصفية" className="w-full">
        <Input aria-label="مساحة العمل" placeholder="مساحة العمل" />
        <Button variant="outline" size="icon" aria-label="إضافة">
          <IconPlus aria-hidden="true" />
        </Button>
      </ButtonGroup>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "تصفية" })
    const input = canvas.getByRole("textbox", { name: "مساحة العمل" })
    const action = canvas.getByRole("button", { name: "إضافة" })
    await expect(group.offsetWidth).toBe(160)
    await expect(group.scrollWidth).toBe(group.clientWidth)
    await expect(getComputedStyle(action).borderLeftWidth).toBe("0px")
    await userEvent.type(input, "Acme")
    await expect(input).toHaveValue("Acme")
    await userEvent.tab()
    await expect(action).toHaveFocus()
  }),
}

/**
 * `decorative` comes from Separator: a decorative separator has no role and
 * is hidden from assistive technology, one without it is a `separator`. The
 * rest of the separator is upstream's: it stretches to the buttons' height, less upstream's 1px margins,
 * and `data-orientation` is `vertical`.
 */
export const DecorativeSeparator: Story = {
  render: () => (
    <div className="grid gap-2">
      <ButtonGroup aria-label="Import">
        <Button variant="outline">Choose file</Button>
        <ButtonGroupSeparator decorative />
        <Button variant="outline">Import</Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Export">
        <Button variant="outline">Choose folder</Button>
        <ButtonGroupSeparator />
        <Button variant="outline">Export</Button>
      </ButtonGroup>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const decorative = canvas
      .getByRole("group", { name: "Import" })
      .querySelector('[data-slot="button-group-separator"]')!
    await expect(decorative).toHaveAttribute("data-orientation", "vertical")
    await expect(decorative).toHaveAttribute("aria-hidden", "true")
    await expect(decorative).not.toHaveAttribute("role")
    // Upstream's `my-px` leaves a pixel above and below.
    await expect(decorative.getBoundingClientRect().height).toBe(
      canvas
        .getByRole("button", { name: "Choose file" })
        .getBoundingClientRect().height - 2
    )

    // The one without `decorative` is the only separator on the page.
    const separator = canvas.getByRole("separator")
    await expect(separator).toHaveAttribute(
      "data-slot",
      "button-group-separator"
    )
    await expect(separator).toHaveAttribute("aria-orientation", "vertical")
    await expect(separator).not.toHaveAttribute("aria-hidden")
  }),
}

// Upstream's button group, copied from its button-group.tsx
// (scripts/replicas.test.ts keeps the copy equal), to compare with. Its
// separator is our Separator, as upstream's is its own.
// upstream-replica: button-group buttonGroupVariants ButtonGroup ButtonGroupText ButtonGroupSeparator
const upstreamButtonGroupVariants = cva(
  "cn-button-group flex w-fit items-stretch *:focus-visible:relative *:focus-visible:z-10 [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
  {
    variants: {
      orientation: {
        horizontal:
          "cn-button-group-orientation-horizontal *:data-slot:rounded-r-none [&>[data-slot]~[data-slot]]:rounded-l-none [&>[data-slot]~[data-slot]]:border-l-0",
        vertical:
          "cn-button-group-orientation-vertical flex-col *:data-slot:rounded-b-none [&>[data-slot]~[data-slot]]:rounded-t-none [&>[data-slot]~[data-slot]]:border-t-0",
      },
    },
    defaultVariants: {
      orientation: "horizontal",
    },
  }
)

function UpstreamButtonGroup({
  className,
  orientation,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof upstreamButtonGroupVariants>) {
  return (
    <div
      role="group"
      data-slot="button-group"
      data-orientation={orientation}
      className={cn(upstreamButtonGroupVariants({ orientation }), className)}
      {...props}
    />
  )
}

function UpstreamButtonGroupText({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          "cn-button-group-text flex items-center [&_svg]:pointer-events-none",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "button-group-text",
    },
  })
}

function UpstreamButtonGroupSeparator({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="button-group-separator"
      orientation={orientation}
      className={cn(
        "cn-button-group-separator relative self-stretch data-horizontal:mx-px data-horizontal:w-auto data-vertical:my-px data-vertical:h-auto",
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

const upstreamCases = [
  { name: "buttons", orientation: undefined, withText: false },
  { name: "horizontal text", orientation: "horizontal", withText: true },
  { name: "vertical", orientation: "vertical", withText: false },
] as const

/**
 * Runs in every style. With upstream's props only, ButtonGroup, ButtonGroupText
 * and ButtonGroupSeparator render as upstream's: the same elements with the
 * same class and attributes, and the same computed style and boxes.
 */
export const ButtonGroupMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamCases.map(({ name, orientation, withText }, index) => {
        const separator = orientation === "vertical" ? "horizontal" : "vertical"
        return (
          <div
            key={name}
            className="grid grid-cols-[18rem_18rem] items-start gap-2"
          >
            <div data-testid={`ours-${index}`} className="flex">
              <ButtonGroup
                aria-label={`${name} ours`}
                orientation={orientation}
              >
                <Button variant="outline">One</Button>
                <ButtonGroupSeparator orientation={separator} />
                {withText ? <ButtonGroupText>Two</ButtonGroupText> : null}
                <Button variant="outline">Three</Button>
              </ButtonGroup>
            </div>
            <div data-testid={`upstream-${index}`} className="flex">
              <UpstreamButtonGroup
                aria-label={`${name} upstream`}
                orientation={orientation}
              >
                <Button variant="outline">One</Button>
                <UpstreamButtonGroupSeparator orientation={separator} />
                {withText ? (
                  <UpstreamButtonGroupText>Two</UpstreamButtonGroupText>
                ) : null}
                <Button variant="outline">Three</Button>
              </UpstreamButtonGroup>
            </div>
          </div>
        )
      })}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, { name }] of upstreamCases.entries()) {
      const ours = canvas.getByTestId(`ours-${index}`)
      const theirs = canvas.getByTestId(`upstream-${index}`)
      await expect(ours.childNodes, name).toHaveLength(1)
      const mine = [ours.firstElementChild!, ...ours.querySelectorAll("*")]
      const upstream = [
        theirs.firstElementChild!,
        ...theirs.querySelectorAll("*"),
      ]
      await expect(mine.length, name).toBe(upstream.length)
      for (const [part, element] of mine.entries()) {
        // The aria-label is the one thing that names which copy it is.
        const attributes = (node: Element) =>
          new Set(node.getAttributeNames().filter((n) => n !== "aria-label"))
        await expect(element.className, name).toBe(upstream[part]!.className)
        await expect(attributes(element), name).toEqual(
          attributes(upstream[part]!)
        )
      }
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid gap-4">
      {(["horizontal", "vertical"] as const).map((orientation) => (
        <ButtonGroup
          key={orientation}
          aria-label={orientation}
          orientation={orientation}
        >
          <Button variant="outline">One</Button>
          <ButtonGroupSeparator
            decorative
            orientation={orientation === "vertical" ? "horizontal" : "vertical"}
          />
          <ButtonGroupText>Two</ButtonGroupText>
          <Button variant="outline">Three</Button>
        </ButtonGroup>
      ))}
      <ButtonGroup aria-label="as a section" render={<section />}>
        <Button variant="outline">One</Button>
        <Button variant="outline">Two</Button>
      </ButtonGroup>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
