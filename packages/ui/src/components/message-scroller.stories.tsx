import { MessageScroller as MessageScrollerPrimitive } from "@shadcn/react/message-scroller"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { useState } from "react"
import { expect, fn, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Card } from "@athene-x/ui/components/card"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@athene-x/ui/components/message-scroller"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Message Scroller",
  component: MessageScroller,
} satisfies Meta<typeof MessageScroller>
export default meta
type Story = StoryObj<typeof meta>

// upstream-replica: message-scroller MessageScrollerProvider MessageScroller MessageScrollerViewport MessageScrollerContent MessageScrollerItem MessageScrollerButton
function UpstreamMessageScrollerProvider(
  props: React.ComponentProps<typeof MessageScrollerPrimitive.Provider>
) {
  return <MessageScrollerPrimitive.Provider {...props} />
}

function UpstreamMessageScroller({
  className,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Root>) {
  return (
    <MessageScrollerPrimitive.Root
      data-slot="message-scroller"
      className={cn(
        "cn-message-scroller group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden",
        className
      )}
      {...props}
    />
  )
}

function UpstreamMessageScrollerViewport({
  className,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Viewport>) {
  return (
    <MessageScrollerPrimitive.Viewport
      data-slot="message-scroller-viewport"
      className={cn(
        "cn-message-scroller-viewport size-full min-h-0 min-w-0 scroll-fade-b scrollbar-thin scrollbar-gutter-stable overflow-y-auto overscroll-contain contain-content data-autoscrolling:scrollbar-thumb-transparent data-autoscrolling:scrollbar-track-transparent data-pending-scroll:invisible",
        className
      )}
      {...props}
    />
  )
}

function UpstreamMessageScrollerContent({
  className,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Content>) {
  return (
    <MessageScrollerPrimitive.Content
      data-slot="message-scroller-content"
      className={cn(
        "cn-message-scroller-content flex h-max min-h-full flex-col",
        className
      )}
      {...props}
    />
  )
}

function UpstreamMessageScrollerItem({
  className,
  scrollAnchor = false,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Item>) {
  return (
    <MessageScrollerPrimitive.Item
      data-slot="message-scroller-item"
      scrollAnchor={scrollAnchor}
      className={cn(
        "cn-message-scroller-item min-w-0 shrink-0 [contain-intrinsic-size:auto_10rem] [content-visibility:auto]",
        className
      )}
      {...props}
    />
  )
}

function UpstreamMessageScrollerButton({
  direction = "end",
  className,
  children,
  render,
  variant = "secondary",
  size = "icon-sm",
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Button> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <MessageScrollerPrimitive.Button
      data-slot="message-scroller-button"
      data-direction={direction}
      data-variant={variant}
      data-size={size}
      direction={direction}
      className={cn(
        "cn-message-scroller-button absolute inset-s-1/2 -translate-x-1/2 border-border bg-background text-foreground transition-[translate,scale,opacity] duration-200 hover:bg-muted hover:text-foreground data-[active=false]:pointer-events-none data-[active=false]:scale-95 data-[active=false]:opacity-0 data-[active=false]:duration-400 data-[active=false]:ease-[cubic-bezier(0.7,0,0.84,0)] data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100 data-[active=true]:ease-[cubic-bezier(0.23,1,0.32,1)] data-[direction=end]:bottom-4 data-[direction=end]:data-[active=false]:translate-y-full data-[direction=start]:top-4 data-[direction=start]:data-[active=false]:-translate-y-full rtl:translate-x-1/2 data-[direction=start]:[&_svg]:rotate-180",
        className
      )}
      render={render ?? <Button variant={variant} size={size} />}
      {...props}
    >
      {children ?? (
        <>
          <IconPlaceholder
            lucide="ArrowDownIcon"
            tabler="IconArrowDown"
            hugeicons="ArrowDown02Icon"
            phosphor="ArrowDownIcon"
            remixicon="RiArrowDownLine"
          />
          <span className="sr-only">
            {direction === "end" ? "Scroll to end" : "Scroll to start"}
          </span>
        </>
      )}
    </MessageScrollerPrimitive.Button>
  )
}
// end upstream-replica

const OURS = {
  Provider: MessageScrollerProvider,
  Root: MessageScroller,
  Viewport: MessageScrollerViewport,
  Content: MessageScrollerContent,
  Item: MessageScrollerItem,
  Button: MessageScrollerButton,
}
const THEIRS = {
  Provider: UpstreamMessageScrollerProvider,
  Root: UpstreamMessageScroller,
  Viewport: UpstreamMessageScrollerViewport,
  Content: UpstreamMessageScrollerContent,
  Item: UpstreamMessageScrollerItem,
  Button: UpstreamMessageScrollerButton,
}

function messages(count: number, Item = MessageScrollerItem) {
  return Array.from({ length: count }, (_, index) => (
    <Item messageId={String(index + 1)} key={index}>
      <p className="min-h-12 wrap-anywhere">Message {index + 1}</p>
    </Item>
  ))
}

function distanceFromEnd(viewport: HTMLElement) {
  return viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight
}

async function atEnd(viewport: HTMLElement) {
  await waitFor(() => expect(distanceFromEnd(viewport)).toBeLessThanOrEqual(2))
}

function Conversation() {
  const [count, setCount] = useState(8)
  return (
    <div className="grid w-56 max-w-full gap-2">
      <MessageScrollerProvider defaultScrollPosition="end" autoScroll>
        <MessageScroller className="h-44">
          <MessageScrollerViewport>
            <MessageScrollerContent>{messages(count)}</MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton direction="start" behavior="instant" />
          <MessageScrollerButton behavior="instant" />
        </MessageScroller>
      </MessageScrollerProvider>
      <button
        type="button"
        onClick={() => setCount((previous) => previous + 1)}
      >
        Add message
      </button>
    </div>
  )
}

export const FollowNewMessages: Story = {
  render: () => <Conversation />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "Messages" })
    await expect(getComputedStyle(viewport).overflowY).toBe("auto")
    await atEnd(viewport)
    const first = canvas.getByRole("button", { name: "Scroll to start" })
    await waitFor(() => expect(first).toHaveAttribute("data-active", "true"))
    await userEvent.click(first)
    await waitFor(() => expect(viewport.scrollTop).toBe(0))

    const add = canvas.getByRole("button", { name: "Add message" })
    await userEvent.click(add)
    await expect(within(viewport).getByText("Message 9")).toBeInTheDocument()
    await expect(viewport.scrollTop).toBe(0)

    const latest = canvas.getByRole("button", { name: "Scroll to end" })
    await waitFor(() => expect(latest).toHaveAttribute("data-active", "true"))
    await userEvent.click(latest)
    await atEnd(viewport)
    await userEvent.click(add)
    await expect(within(viewport).getByText("Message 10")).toBeInTheDocument()
    await atEnd(viewport)
    await waitFor(() => expect(latest).toHaveAttribute("data-active", "false"))
  }),
}

/**
 * **a11y fix:** upstream's primitive blurs the jump button, which leaves the
 * focus on the page; it moves to the viewport instead.
 */
export const JumpKeepsFocus: Story = {
  render: () => <Conversation />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "Messages" })
    const add = canvas.getByRole("button", { name: "Add message" })
    await atEnd(viewport)
    for (const [name, key] of [
      ["Scroll to start", "{Enter}"],
      ["Scroll to end", " "],
    ] as const) {
      const button = canvas.getByRole("button", { name })
      await waitFor(() => expect(button).toHaveAttribute("data-active", "true"))
      button.focus()
      await expect(button).toHaveFocus()
      await userEvent.keyboard(key)
      await waitFor(() =>
        expect(button).toHaveAttribute("data-active", "false")
      )
      await expect(viewport).toHaveFocus()
    }
    // A click on a button that does not hold the focus leaves the focus alone.
    const first = canvas.getByRole("button", { name: "Scroll to start" })
    add.focus()
    first.click()
    await waitFor(() => expect(viewport.scrollTop).toBe(0))
    await expect(add).toHaveFocus()
  }),
}

const jump = fn()

/**
 * An item that is laid out at once. With upstream's `content-visibility:auto`
 * it holds an estimated 10rem until it is first rendered, so under load
 * `atEnd` can pass at the end of the estimated log, and the scroll position
 * read there changes a frame later without any jump.
 */
function RenderedItem(props: React.ComponentProps<typeof MessageScrollerItem>) {
  return (
    <MessageScrollerItem className="[content-visibility:visible]" {...props} />
  )
}

export const CustomJumpButton: Story = {
  beforeEach: () => jump.mockClear(),
  render: () => (
    <MessageScrollerProvider defaultScrollPosition="end">
      <MessageScroller className="h-44 w-56">
        <MessageScrollerViewport>
          <MessageScrollerContent>
            {messages(8, RenderedItem)}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton
          direction="start"
          // A jump that was not prevented has moved by the next assertion.
          behavior="instant"
          aria-label="Load earlier messages"
          jumpLabel="Not used with children"
          variant="outline"
          size="sm"
          onClick={(event) => {
            jump()
            event.preventDefault()
          }}
        >
          Earlier
        </MessageScrollerButton>
      </MessageScroller>
    </MessageScrollerProvider>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "Messages" })
    // The log at its real height, not the 10rem per item of the estimate.
    await expect(viewport.scrollHeight).toBeLessThan(8 * 160)
    await atEnd(viewport)
    const button = canvas.getByRole("button", {
      name: "Load earlier messages",
    })
    await waitFor(() => expect(button).toHaveAttribute("data-active", "true"))
    await expect(button.innerHTML).toBe("Earlier")
    await expect(button).toHaveAttribute("data-direction", "start")
    await expect(getComputedStyle(button).height).toBe("28px")
    // Preventing the click keeps the scroll position and the focus.
    const before = viewport.scrollTop
    button.focus()
    await userEvent.keyboard("{Enter}")
    await expect(jump).toHaveBeenCalledOnce()
    await expect(viewport.scrollTop).toBe(before)
    await expect(button).toHaveFocus()
  }),
}

export const Empty: Story = {
  render: () => (
    <MessageScrollerProvider>
      <MessageScroller className="h-40 w-56">
        <MessageScrollerViewport viewportLabel="ข้อความ">
          <MessageScrollerContent logLabel="การสนทนา" emptyLabel="ยังไม่มีข้อความ">
            {([] as string[]).map((text) => (
              <p key={text}>{text}</p>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton jumpLabel="ไปที่ข้อความล่าสุด" />
      </MessageScroller>
    </MessageScrollerProvider>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const viewport = canvas.getByRole("region", { name: "ข้อความ" })
    const log = within(viewport).getByRole("log", { name: "การสนทนา" })
    const empty = within(viewport).getByText("ยังไม่มีข้อความ")
    await expect(empty.tagName).toBe("P")
    await expect(empty).toHaveAttribute("data-slot", "message-scroller-empty")
    await expect(empty).toBeVisible()
    await expect(getComputedStyle(empty).fontSize).toBe("14px")
    // Beside the log: an element inside it would count as a message.
    await expect(log).not.toContainElement(empty)
    const [outer, inner] = [viewport, empty].map((element) =>
      element.getBoundingClientRect()
    )
    await expect(inner!.height).toBe(outer!.height)
    await expect(inner!.top).toBe(outer!.top)
    await expect(viewport.scrollHeight).toBe(viewport.clientHeight)
    const button = canvasElement.querySelector(
      '[data-slot="message-scroller-button"]'
    )!
    await expect(button).toHaveTextContent("ไปที่ข้อความล่าสุด")
    await expect(button).toHaveAttribute("data-active", "false")
    await expect(button).not.toHaveAttribute("jumplabel")
    await userEvent.tab()
    await expect(viewport).toHaveFocus()
  }),
}

/** Names, the empty element and `data-appearance` exist only when asked for. */
export const OnlyWithProps: Story = {
  render: () => (
    <div className="grid w-56 gap-2">
      {[false, true].map((ours) => (
        <div key={String(ours)} data-testid={ours ? "with" : "without"}>
          <MessageScrollerProvider>
            <MessageScroller
              className="h-24"
              appearance={ours ? "outline" : "plain"}
            >
              <MessageScrollerViewport
                viewportLabel={ours ? "Thread" : undefined}
              >
                <MessageScrollerContent
                  logLabel={ours ? "Updates" : undefined}
                  emptyLabel={ours ? "Nothing yet" : undefined}
                />
              </MessageScrollerViewport>
              <MessageScrollerButton jumpLabel={ours ? "Latest" : undefined} />
            </MessageScroller>
          </MessageScrollerProvider>
        </div>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    for (const [id, ours] of [
      ["with", true],
      ["without", false],
    ] as const) {
      const part = (slot: string) =>
        canvas
          .getByTestId(id)
          .querySelector(`[data-slot="message-scroller${slot}"]`)
      await expect(part("")!.getAttribute("data-appearance")).toBe(
        ours ? "outline" : null
      )
      await expect(part("-viewport")!.getAttribute("aria-label")).toBe(
        ours ? "Thread" : "Messages"
      )
      await expect(part("-content")!.getAttribute("aria-label")).toBe(
        ours ? "Updates" : null
      )
      await expect(part("-content")!.hasAttribute("emptylabel")).toBe(false)
      await expect(part("-empty")?.textContent).toBe(
        ours ? "Nothing yet" : undefined
      )
      await expect(part("-button")!.textContent).toBe(
        ours ? "Latest" : "Scroll to end"
      )
    }
  }),
}

function Nothing() {
  return null
}

const startButton = (id: string) => <button type="button">Start {id}</button>

/** `empty` takes a node; both show only when there are no children. */
export const EmptyNode: Story = {
  render: () => (
    <div className="grid w-56 gap-2">
      {(
        [
          ["none", startButton("none"), undefined],
          ["null", startButton("null"), null],
          ["false", startButton("false"), false],
          ["list", startButton("list"), []],
          [
            "message",
            startButton("message"),
            <p key="message">Cached message</p>,
          ],
          ["component", startButton("component"), <Nothing key="nothing" />],
          ["boolean", true, undefined],
        ] as const
      ).map(([id, empty, children]) => (
        <div key={id} data-testid={id}>
          <MessageScrollerProvider>
            <MessageScroller className="h-24">
              <MessageScrollerViewport viewportLabel={id}>
                <MessageScrollerContent
                  empty={empty}
                  emptyLabel={`Label ${id}`}
                >
                  {children}
                </MessageScrollerContent>
              </MessageScrollerViewport>
            </MessageScroller>
          </MessageScrollerProvider>
        </div>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    for (const id of ["none", "null", "false", "list"]) {
      const button = canvas.getByRole("button", { name: `Start ${id}` })
      await expect(button.parentElement).toHaveAttribute(
        "data-slot",
        "message-scroller-empty"
      )
      await expect(button.parentElement!.tagName).toBe("DIV")
      await expect(canvas.queryByText(`Label ${id}`)).toBeNull()
    }
    // A boolean is no node, so the label shows.
    await expect(canvas.getByText("Label boolean").tagName).toBe("P")
    // A child counts even when it renders nothing.
    for (const id of ["message", "component"]) {
      await expect(
        canvas.queryByRole("button", { name: `Start ${id}` })
      ).toBeNull()
      await expect(canvas.queryByText(`Label ${id}`)).toBeNull()
    }
    await expect(canvas.getByText("Cached message")).toBeVisible()
  }),
}

function Loading({
  parts,
  emptyLabel,
}: {
  parts: typeof OURS | typeof THEIRS
  emptyLabel?: string
}) {
  const [count, setCount] = useState(0)
  return (
    <div>
      <parts.Provider defaultScrollPosition="end">
        <parts.Root className="h-44 w-56">
          <parts.Viewport aria-label={emptyLabel ? "Ours" : "Theirs"}>
            <parts.Content {...(emptyLabel ? { emptyLabel } : {})}>
              {messages(count, parts.Item)}
            </parts.Content>
          </parts.Viewport>
        </parts.Root>
      </parts.Provider>
      <button type="button" onClick={() => setCount(8)}>
        Load {emptyLabel ? "ours" : "theirs"}
      </button>
    </div>
  )
}

/**
 * Messages that arrive after the empty state open where upstream opens them:
 * the empty element is not counted as a message.
 */
export const FirstMessagesAfterEmpty: Story = {
  render: () => (
    <div className="flex gap-4">
      <Loading parts={OURS} emptyLabel="No messages yet" />
      <Loading parts={THEIRS} />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.getByText("No messages yet")).toBeVisible()
    for (const [name, button] of [
      ["Theirs", "Load theirs"],
      ["Ours", "Load ours"],
    ] as const) {
      const viewport = canvas.getByRole("region", { name })
      await userEvent.click(canvas.getByRole("button", { name: button }))
      await atEnd(viewport)
      await expect(viewport.scrollTop).toBeGreaterThan(0)
    }
    await expect(canvas.queryByText("No messages yet")).toBeNull()
  }),
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-64 gap-3">
      {(["plain", "outline"] as const).map((appearance) => (
        <MessageScrollerProvider key={appearance} defaultScrollPosition="start">
          <MessageScroller className="h-32" appearance={appearance}>
            <MessageScrollerViewport viewportLabel={appearance}>
              <MessageScrollerContent>{messages(6)}</MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton jumpLabel={`Latest, ${appearance}`} />
          </MessageScroller>
        </MessageScrollerProvider>
      ))}
      <MessageScrollerProvider>
        <MessageScroller className="h-24" appearance="outline">
          <MessageScrollerViewport viewportLabel="Empty">
            <MessageScrollerContent emptyLabel="No messages yet" />
          </MessageScrollerViewport>
        </MessageScroller>
      </MessageScrollerProvider>
    </div>
  ),
}

export const MatrixDark: Story = inDark(Matrix)

const VARIANTS = [
  "default",
  "outline",
  "secondary",
  "ghost",
  "destructive",
  "link",
] as const
const SIZES = [
  "default",
  "xs",
  "sm",
  "lg",
  "icon",
  "icon-xs",
  "icon-sm",
  "icon-lg",
] as const

function Copy({ parts }: { parts: typeof OURS | typeof THEIRS }) {
  return (
    <>
      {(["start", "end"] as const).map((position) => (
        <parts.Provider key={position} defaultScrollPosition={position}>
          <parts.Root className="h-40 w-64">
            <parts.Viewport>
              <parts.Content>
                {messages(6, parts.Item)}
                <parts.Item messageId="anchor" scrollAnchor>
                  Anchor
                </parts.Item>
              </parts.Content>
            </parts.Viewport>
            <parts.Button />
            <parts.Button direction="start" />
            {VARIANTS.map((variant) => (
              <parts.Button key={variant} variant={variant} />
            ))}
            {SIZES.map((size) => (
              <parts.Button key={size} direction="start" size={size}>
                {size}
              </parts.Button>
            ))}
            <parts.Button render={<button title="Rendered" />} />
          </parts.Root>
        </parts.Provider>
      ))}
    </>
  )
}

export const MessageScrollerMatchesUpstream: Story = {
  // Hidden from axe: the two copies repeat every landmark and name.
  render: () => (
    <div className="flex items-start gap-4" aria-hidden="true" inert>
      <div data-testid="ours">
        <Copy parts={OURS} />
      </div>
      <div data-testid="theirs">
        <Copy parts={THEIRS} />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const [ours, theirs] = [
      canvas.getByTestId("ours"),
      canvas.getByTestId("theirs"),
    ]
    await waitFor(async () => {
      for (const copy of [ours!, theirs!]) {
        const [start, end] = copy.querySelectorAll<HTMLElement>(
          '[data-slot="message-scroller-viewport"]'
        )
        await expect(start!.scrollTop).toBe(0)
        await expect(distanceFromEnd(end!)).toBeLessThanOrEqual(2)
        await expect(
          copy.querySelectorAll('[data-active="true"]').length
        ).toBeGreaterThan(0)
        await expect(
          copy.querySelector("[data-autoscrolling], [data-pending-scroll]")
        ).toBeNull()
      }
      await expect(ours!.innerHTML).toBe(theirs!.innerHTML)
    })
    // Not the viewport's scroll-driven fade, which never finishes.
    await Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation instanceof CSSTransition)
        .map((animation) => animation.finished)
    )
    // The primitive's hidden spacer has no box, so its offset from the copy's
    // own corner only says where the copy is.
    const boxes = (copy: HTMLElement) =>
      snapshot(copy).map((part) =>
        part.values.display === "none" ? { ...part, box: [] } : part
      )
    await expectSameSnapshot(boxes(ours!), boxes(theirs!))
  },
}

export const MessageScrollerAppearanceInEveryStyle: Story = {
  render: () => (
    <div className="grid w-56 gap-2">
      <Card data-testid="card">Card</Card>
      {(
        [
          ["omitted", {}],
          ["plain", { appearance: "plain" }],
          ["outline", { appearance: "outline" }],
          [
            "mine",
            {
              appearance: "outline",
              className: "rounded-[3px] border-4",
            },
          ],
        ] as const
      ).map(([id, props]) => (
        <div key={id} data-testid={id}>
          <MessageScrollerProvider>
            <MessageScroller {...props}>
              <MessageScrollerViewport viewportLabel={id}>
                <MessageScrollerContent emptyLabel="Empty">
                  {null}
                </MessageScrollerContent>
              </MessageScrollerViewport>
            </MessageScroller>
          </MessageScrollerProvider>
        </div>
      ))}
      <div data-testid="upstream">
        <UpstreamMessageScrollerProvider>
          <UpstreamMessageScroller />
        </UpstreamMessageScrollerProvider>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const root = (id: string) =>
      getComputedStyle(canvas.getByTestId(id).firstElementChild!)
    const look = (id: string) => {
      const style = root(id)
      return [style.borderTopWidth, style.borderRadius, style.padding]
    }
    await expect(look("omitted")).toEqual(look("upstream"))
    await expect(look("plain")).toEqual(look("upstream"))
    const card = getComputedStyle(canvas.getByTestId("card")).borderRadius
    await expect(look("outline")).toEqual(["1px", card, "0px"])
    await expect(look("mine")).toEqual(["4px", "3px", "0px"])
    const empty = canvas
      .getByTestId("omitted")
      .querySelector('[data-slot="message-scroller-empty"]')!
    await expect(
      parseFloat(getComputedStyle(empty).paddingTop)
    ).toBeGreaterThan(0)
  },
}
