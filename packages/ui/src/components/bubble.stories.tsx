import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import type * as React from "react"
import { expect, userEvent, within } from "storybook/test"

import {
  Bubble,
  BubbleContent,
  BubbleGroup,
  BubbleReactions,
} from "@athene-x/ui/components/bubble"
import { Message, MessageContent } from "@athene-x/ui/components/message"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Bubble",
  component: Bubble,
} satisfies Meta<typeof Bubble>
export default meta
type Story = StoryObj<typeof meta>

// upstream-replica: bubble BubbleGroup bubbleVariants Bubble BubbleContent bubbleReactionsVariants BubbleReactions
function UpstreamBubbleGroup({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="bubble-group"
      className={cn("cn-bubble-group flex min-w-0 flex-col", className)}
      {...props}
    />
  )
}

const upstreamBubbleVariants = cva(
  "cn-bubble group/bubble relative flex w-fit min-w-0 flex-col",
  {
    variants: {
      variant: {
        default: "cn-bubble-variant-default",
        secondary: "cn-bubble-variant-secondary",
        muted: "cn-bubble-variant-muted",
        tinted: "cn-bubble-variant-tinted",
        outline: "cn-bubble-variant-outline",
        ghost: "cn-bubble-variant-ghost",
        destructive: "cn-bubble-variant-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function UpstreamBubble({
  variant = "default",
  align = "start",
  className,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof upstreamBubbleVariants> & {
    align?: "start" | "end"
  }) {
  return (
    <div
      data-slot="bubble"
      data-variant={variant}
      data-align={align}
      className={cn(upstreamBubbleVariants({ variant }), className)}
      {...props}
    />
  )
}

function UpstreamBubbleContent({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          "cn-bubble-content w-fit max-w-full min-w-0 overflow-hidden wrap-break-word [button]:text-left [button,a]:transition-colors",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "bubble-content",
    },
  })
}

const upstreamBubbleReactionsVariants = cva(
  "cn-bubble-reactions absolute z-10 flex w-fit items-center justify-center",
  {
    variants: {
      side: {
        top: "cn-bubble-reactions-side-top",
        bottom: "cn-bubble-reactions-side-bottom",
      },
      align: {
        start: "cn-bubble-reactions-align-start",
        end: "cn-bubble-reactions-align-end",
      },
    },
    defaultVariants: {
      side: "bottom",
      align: "end",
    },
  }
)

function UpstreamBubbleReactions({
  side = "bottom",
  align = "end",
  className,
  ...props
}: React.ComponentProps<"div"> & {
  align?: "start" | "end"
  side?: "top" | "bottom"
}) {
  return (
    <div
      data-slot="bubble-reactions"
      data-align={align}
      data-side={side}
      className={cn(
        upstreamBubbleReactionsVariants({ side, align }),
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

const variants = [
  "default",
  "secondary",
  "muted",
  "tinted",
  "outline",
  "ghost",
  "destructive",
] as const

// `destructive` fails 4.5:1 by upstream's own colours, so visible stories leave
// it out.
const visibleVariants = variants.filter((value) => value !== "destructive")

export const Matrix: Story = {
  render: () => (
    <BubbleGroup className="w-72 gap-6">
      {visibleVariants.map((variant) => (
        <Bubble key={variant} variant={variant}>
          <BubbleContent>{variant}</BubbleContent>
          <BubbleContent spacing="sm">{variant} sm</BubbleContent>
        </Bubble>
      ))}
    </BubbleGroup>
  ),
}

export const MatrixDark: Story = inDark(Matrix)

export const Variants: Story = {
  render: () => (
    <BubbleGroup className="w-72">
      {visibleVariants.map((variant) => (
        <Bubble key={variant} variant={variant}>
          <BubbleContent>{variant}</BubbleContent>
        </Bubble>
      ))}
      <div hidden>
        <Bubble variant="destructive">
          <BubbleContent>destructive</BubbleContent>
        </Bubble>
      </div>
    </BubbleGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const look = (variant: string) =>
      getComputedStyle(canvas.getByText(variant))
    await expect(look("default").fontSize).toBe("14px")
    await expect(look("default").paddingLeft).toBe("12px")
    await expect(look("ghost").paddingLeft).toBe("0px")
    await expect(look("ghost").backgroundColor).toBe("rgba(0, 0, 0, 0)")
    for (const variant of variants.filter((value) => value !== "ghost")) {
      await expect(look(variant).backgroundColor).not.toBe("rgba(0, 0, 0, 0)")
    }
  }),
}

export const NarrowWithAction: Story = {
  render: () => (
    <BubbleGroup className="w-44 pt-6">
      <Bubble align="end" variant="outline">
        <BubbleContent
          spacing="sm"
          render={
            <a
              href="#customer"
              aria-label="CustomerNotificationPreferencesWithoutSpaces"
            />
          }
        >
          CustomerNotificationPreferencesWithoutSpaces
        </BubbleContent>
        <BubbleReactions side="top">
          <button type="button" aria-label="Helpful">
            👍
          </button>
        </BubbleReactions>
      </Bubble>
    </BubbleGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: /WithoutSpaces/ })
    const bubble = link.closest<HTMLElement>('[data-slot="bubble"]')!
    const reactions = bubble.querySelector('[data-slot="bubble-reactions"]')!
    await expect(link).toHaveAttribute("data-slot", "bubble-content")
    await expect(link).toHaveAttribute("data-spacing", "sm")
    await expect(bubble.getBoundingClientRect().right).toBeCloseTo(
      bubble.parentElement!.getBoundingClientRect().right
    )
    await expect(link.scrollWidth).toBeLessThanOrEqual(link.clientWidth)
    await expect(reactions.getBoundingClientRect().top).toBeLessThan(
      link.getBoundingClientRect().top
    )
    await userEvent.tab()
    await expect(link).toHaveFocus()
    await userEvent.tab()
    await expect(
      within(bubble).getByRole("button", { name: "Helpful" })
    ).toHaveFocus()
  }),
}

/** Regression: a bubble takes its side from the surrounding message. */
export const AlignFromMessage: Story = {
  render: () => (
    <div className="grid w-72 gap-4">
      <Message align="end">
        <MessageContent>
          <Bubble variant="secondary">
            <BubbleContent>Inherited</BubbleContent>
          </Bubble>
          <Bubble variant="secondary" align="start">
            <BubbleContent>Explicit start</BubbleContent>
          </Bubble>
          <Bubble variant="muted">
            <BubbleContent
              render={<button type="button">Open thread</button>}
            />
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent>
          <Bubble variant="secondary">
            <BubbleContent>Incoming</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const bubble = (text: string) =>
      canvas.getByText(text).closest<HTMLElement>('[data-slot="bubble"]')!
    const box = (text: string) => bubble(text).getBoundingClientRect()
    const row = bubble("Inherited").parentElement!.getBoundingClientRect()
    await expect(box("Inherited").right).toBeCloseTo(row.right)
    await expect(box("Incoming").left).toBeCloseTo(row.left)
    // As upstream: the message's side also moves a bubble that says `start`.
    await expect(box("Explicit start").right).toBeCloseTo(row.right)

    const button = canvas.getByRole("button", { name: "Open thread" })
    await expect(button).toHaveAttribute("data-slot", "bubble-content")
    await expect(button.getBoundingClientRect().right).toBeCloseTo(row.right)
    await userEvent.tab()
    await expect(button).toHaveFocus()
  }),
}

type Parts = {
  BubbleGroup: typeof BubbleGroup
  Bubble: typeof Bubble
  BubbleContent: React.ComponentType<useRender.ComponentProps<"div">>
  BubbleReactions: typeof BubbleReactions
}

function AllParts(parts: Parts) {
  return (
    <parts.BubbleGroup className="w-72 gap-6 py-6">
      {variants.map((variant) => (
        <parts.Bubble key={variant} variant={variant}>
          <parts.BubbleContent>{variant}</parts.BubbleContent>
        </parts.Bubble>
      ))}
      <parts.Bubble align="end" variant="secondary">
        <parts.BubbleContent render={<button type="button" />}>
          Button
        </parts.BubbleContent>
        <parts.BubbleReactions side="top" align="start">
          👍
        </parts.BubbleReactions>
      </parts.Bubble>
      <parts.Bubble variant="muted">
        <parts.BubbleContent render={<a href="#link" />} className="p-4">
          Link
        </parts.BubbleContent>
        <parts.BubbleReactions>🎉</parts.BubbleReactions>
      </parts.Bubble>
    </parts.BubbleGroup>
  )
}

export const BubbleMatchesUpstream: Story = {
  render: () => (
    // Hidden from axe: upstream's own `destructive` fails contrast.
    <div className="flex items-start gap-4" aria-hidden="true" inert>
      <div data-testid="ours">
        <AllParts
          BubbleGroup={BubbleGroup}
          Bubble={Bubble}
          BubbleContent={BubbleContent}
          BubbleReactions={BubbleReactions}
        />
      </div>
      <div data-testid="replica">
        <AllParts
          BubbleGroup={UpstreamBubbleGroup}
          Bubble={UpstreamBubble}
          BubbleContent={UpstreamBubbleContent}
          BubbleReactions={UpstreamBubbleReactions}
        />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const replica = canvas.getByTestId("replica")
    await expect(ours.innerHTML).toBe(replica.innerHTML)
    await expectSameSnapshot(snapshot(ours), snapshot(replica))
  },
}

/**
 * `spacing="sm"` is one step under the style's padding, a ghost bubble stays
 * without padding, and the caller's classes beat the rule.
 */
export const BubbleSpacingInEveryStyle: Story = {
  render: () => (
    <BubbleGroup className="w-64">
      <UpstreamBubble variant="secondary">
        <UpstreamBubbleContent data-testid="replica">x</UpstreamBubbleContent>
      </UpstreamBubble>
      <Bubble variant="secondary">
        <BubbleContent data-testid="bare">x</BubbleContent>
      </Bubble>
      <Bubble variant="secondary">
        <BubbleContent data-testid="named" spacing="default">
          x
        </BubbleContent>
      </Bubble>
      <Bubble variant="secondary">
        <BubbleContent data-testid="sm" spacing="sm">
          x
        </BubbleContent>
      </Bubble>
      <Bubble variant="secondary">
        <BubbleContent data-testid="caller" spacing="sm" className="px-6 py-5">
          x
        </BubbleContent>
      </Bubble>
      <Bubble variant="ghost">
        <BubbleContent data-testid="ghost" spacing="sm">
          x
        </BubbleContent>
      </Bubble>
    </BubbleGroup>
  ),
  play: async ({ canvas }) => {
    const padding = (id: string) => {
      const style = getComputedStyle(canvas.getByTestId(id))
      return [style.paddingLeft, style.paddingTop]
    }
    // One step under the style's own padding (decision D1).
    const down: Record<string, string> = {
      "16px": "12px",
      "14px": "10px",
      "12px": "8px",
      "10px": "8px",
      "8px": "6px",
      "6px": "4px",
    }
    const replica = padding("replica")
    const sm = replica.map((value) => down[value]!)
    await expect(sm).not.toContain(undefined)
    await expect(padding("bare")).toEqual(replica)
    await expect(padding("named")).toEqual(replica)
    await expect(padding("sm")).toEqual(sm)
    await expect(padding("caller")).toEqual(["24px", "20px"])
    await expect(padding("ghost")).toEqual(["0px", "0px"])
    await expect(canvas.getByTestId("sm")).toHaveAttribute("data-spacing", "sm")
    await expect(canvas.getByTestId("bare")).not.toHaveAttribute("data-spacing")
  },
}
