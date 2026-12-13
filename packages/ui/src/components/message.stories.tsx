import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import type * as React from "react"
import { useState } from "react"
import { expect, userEvent, within } from "storybook/test"

import { Bubble, BubbleContent } from "@athene-x/ui/components/bubble"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "@athene-x/ui/components/message"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Message",
  component: Message,
} satisfies Meta<typeof Message>
export default meta
type Story = StoryObj<typeof meta>

// upstream-replica: message MessageGroup Message MessageAvatar MessageContent MessageHeader MessageFooter
function UpstreamMessageGroup({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-group"
      className={cn("cn-message-group flex min-w-0 flex-col", className)}
      {...props}
    />
  )
}

function UpstreamMessage({
  className,
  align = "start",
  ...props
}: React.ComponentProps<"div"> & { align?: "start" | "end" }) {
  return (
    <div
      data-slot="message"
      data-align={align}
      className={cn(
        "cn-message group/message relative flex w-full min-w-0 data-[align=end]:flex-row-reverse",
        className
      )}
      {...props}
    />
  )
}

function UpstreamMessageAvatar({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-avatar"
      className={cn(
        "cn-message-avatar flex w-fit shrink-0 items-center justify-center self-end overflow-hidden rounded-full bg-muted",
        className
      )}
      {...props}
    />
  )
}

function UpstreamMessageContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-content"
      className={cn(
        "cn-message-content flex w-full min-w-0 flex-col wrap-break-word",
        className
      )}
      {...props}
    />
  )
}

function UpstreamMessageHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-header"
      className={cn(
        "cn-message-header flex max-w-full min-w-0 items-center",
        className
      )}
      {...props}
    />
  )
}

function UpstreamMessageFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-footer"
      className={cn(
        "cn-message-footer flex max-w-full min-w-0 items-center group-data-[align=end]/message:justify-end",
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

function Thread() {
  return (
    <MessageGroup className="w-56 max-w-full">
      <Message render={<article aria-label="Incoming message" />}>
        <MessageAvatar aria-hidden="true">A</MessageAvatar>
        <MessageContent>
          <MessageHeader>Acme support</MessageHeader>
          <Bubble variant="muted">
            <BubbleContent>How can we help?</BubbleContent>
          </Bubble>
          <MessageFooter>
            <time dateTime="09:00">9:00 AM</time>
          </MessageFooter>
        </MessageContent>
      </Message>
      <Message render={<article aria-label="Outgoing message" />} align="end">
        <MessageAvatar aria-hidden="true">S</MessageAvatar>
        <MessageContent>
          <MessageHeader>Sam</MessageHeader>
          <Bubble variant="secondary">
            <BubbleContent>I need help with my order.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </MessageGroup>
  )
}

export const Matrix: Story = {
  render: () => (
    <MessageGroup className="w-72">
      {(["start", "end"] as const).map((align) => (
        <Message key={align} align={align}>
          <MessageAvatar aria-hidden="true">A</MessageAvatar>
          <MessageContent>
            <MessageHeader>{align}</MessageHeader>
            <Bubble variant="muted">
              <BubbleContent>Sending</BubbleContent>
            </Bubble>
            <MessageFooter loading />
          </MessageContent>
        </Message>
      ))}
      <Message render={<article />}>
        <MessageContent>
          <Bubble variant="muted">
            <BubbleContent>Sent</BubbleContent>
          </Bubble>
          <MessageFooter loading={false}>Delivered</MessageFooter>
        </MessageContent>
      </Message>
    </MessageGroup>
  ),
}

export const MatrixDark: Story = inDark(Matrix)

export const Narrow: Story = {
  render: () => <Thread />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const outgoing = canvas.getByRole("article", { name: "Outgoing message" })
    const avatar = within(outgoing).getByText("S")
    const bubble = within(outgoing).getByText("I need help with my order.")
    await expect(getComputedStyle(outgoing).flexDirection).toBe("row-reverse")
    await expect(bubble.getBoundingClientRect().right).toBeLessThanOrEqual(
      avatar.getBoundingClientRect().left
    )
  }),
}

export const Sending: Story = {
  render: function Example() {
    const [pending, setPending] = useState(true)
    return (
      <div>
        <MessageGroup>
          <Message render={<article />} align="end" aria-busy={pending}>
            <MessageContent>
              <Bubble variant="secondary">
                <BubbleContent>ขอบคุณครับ</BubbleContent>
              </Bubble>
              <MessageFooter loading={pending} loadingLabel="กำลังส่ง">
                {pending ? null : "ส่งแล้ว"}
              </MessageFooter>
            </MessageContent>
          </Message>
        </MessageGroup>
        <button type="button" onClick={() => setPending(!pending)}>
          {pending ? "Complete send" : "Send again"}
        </button>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const message = canvas.getByRole("article")
    await expect(message).toHaveAttribute("aria-busy", "true")
    const status = within(message).getByRole("status")
    await expect(status.tagName).toBe("OUTPUT")
    await expect(status).toHaveAttribute("data-slot", "message-status")
    await expect(status).toHaveTextContent("กำลังส่ง")
    await userEvent.click(canvas.getByRole("button", { name: "Complete send" }))
    await expect(message).toHaveAttribute("aria-busy", "false")
    // The same element stays, so the change is announced.
    await expect(within(message).getByRole("status")).toBe(status)
    await expect(status).toBeEmptyDOMElement()
    await expect(within(message).getByText("ส่งแล้ว")).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "Send again" }))
    await expect(within(message).getByRole("status")).toBe(status)
    await expect(status).toHaveTextContent("กำลังส่ง")
  }),
}

/** The status element exists only when `loading` is passed. */
export const StatusOnlyWithLoading: Story = {
  render: () => (
    <MessageGroup>
      <MessageFooter data-testid="omitted" loadingLabel="กำลังส่ง">
        Read
      </MessageFooter>
      <MessageFooter data-testid="sent" loading={false}>
        Sent
      </MessageFooter>
      <MessageFooter data-testid="sending" loading />
    </MessageGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const status = (id: string) =>
      within(canvas.getByTestId(id)).queryByRole("status")
    await expect(status("sending")).toHaveTextContent("Sending message")
    await expect(status("sent")).toBeEmptyDOMElement()
    await expect(status("omitted")).toBeNull()
    await expect(canvas.getByTestId("omitted").innerHTML).toBe("Read")
    await expect(canvas.getByTestId("sending")).not.toHaveAttribute("loading")
  }),
}

/** Loading text keeps a space from the footer's own content. */
export const StatusSpacing: Story = {
  render: () => (
    <MessageGroup>
      <MessageFooter data-testid="text" loading>
        9:00 AM
      </MessageFooter>
      <MessageFooter data-testid="element" loading>
        <time dateTime="09:00">9:00 AM</time>
      </MessageFooter>
      <div dir="rtl">
        <MessageFooter data-testid="rtl" loading>
          9:00 AM
        </MessageFooter>
      </div>
      <MessageFooter data-testid="alone" loading>
        {false}
        {null}
      </MessageFooter>
      <MessageFooter data-testid="sent" loading={false}>
        9:00 AM
      </MessageFooter>
    </MessageGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const margin = (id: string) => {
      const style = getComputedStyle(
        within(canvas.getByTestId(id)).getByRole("status")
      )
      return [style.marginLeft, style.marginRight]
    }
    await expect(margin("text")).toEqual(["8px", "0px"])
    await expect(margin("element")).toEqual(["8px", "0px"])
    await expect(margin("rtl")).toEqual(["0px", "8px"])
    await expect(margin("alone")).toEqual(["0px", "0px"])
    await expect(margin("sent")).toEqual(["0px", "0px"])
  }),
}

/** Upstream's `dangerouslySetInnerHTML` still works without a status. */
export const RawHtmlFooter: Story = {
  render: () => (
    <MessageFooter
      data-testid="raw"
      dangerouslySetInnerHTML={{ __html: "<b>Read</b>" }}
    />
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.getByTestId("raw").innerHTML).toBe("<b>Read</b>")
  }),
}

export const CustomElement: Story = {
  render: () => (
    <MessageGroup className="w-56">
      <Message render={<section />} aria-label="First" className="italic">
        <MessageContent>
          <MessageHeader>Sam</MessageHeader>
          <Bubble variant="secondary">
            <BubbleContent>Delivered yesterday.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message
        render={<section aria-label="Second" data-align="center" />}
        align="end"
      >
        <MessageContent>
          <Bubble variant="muted">
            <BubbleContent>Thanks!</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </MessageGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const first = canvas.getByRole("region", { name: "First" })
    const second = canvas.getByRole("region", { name: "Second" })
    await expect(first.tagName).toBe("SECTION")
    await expect(first).toHaveAttribute("data-slot", "message")
    await expect(first).toHaveAttribute("data-align", "start")
    await expect(first).not.toHaveAttribute("data-size")
    await expect(first).toHaveClass("italic", "group/message")
    await expect(getComputedStyle(first).flexDirection).toBe("row")
    // The render element's own props win over the part's.
    await expect(second).toHaveAttribute("data-align", "center")
  }),
}

type Parts = {
  MessageGroup: typeof MessageGroup
  Message: typeof Message
  MessageAvatar: typeof MessageAvatar
  MessageContent: typeof MessageContent
  MessageHeader: typeof MessageHeader
  MessageFooter: React.ComponentType<React.ComponentProps<"div">>
}

// Every part and both `align` values, with the placements upstream's rules
// depend on: a footer and none (the avatar moves up), a ghost bubble (no
// header and footer padding) and a caller's classes.
function AllParts(parts: Parts) {
  return (
    <parts.MessageGroup className="w-72">
      {(["start", "end"] as const).flatMap((align) =>
        (["default", "ghost"] as const).map((variant) => (
          <parts.Message key={align + variant} align={align}>
            <parts.MessageAvatar aria-hidden="true">A</parts.MessageAvatar>
            <parts.MessageContent>
              <parts.MessageHeader>Header</parts.MessageHeader>
              <Bubble variant={variant === "ghost" ? "ghost" : "secondary"}>
                <BubbleContent>Bubble</BubbleContent>
              </Bubble>
              <parts.MessageFooter>Footer</parts.MessageFooter>
            </parts.MessageContent>
          </parts.Message>
        ))
      )}
      <parts.Message className="gap-4">
        <parts.MessageAvatar className="min-w-10">B</parts.MessageAvatar>
        <parts.MessageContent className="gap-1">
          <parts.MessageHeader className="px-0">No footer</parts.MessageHeader>
          <Bubble variant="muted">
            <BubbleContent>Bubble</BubbleContent>
          </Bubble>
        </parts.MessageContent>
      </parts.Message>
    </parts.MessageGroup>
  )
}

export const MessageMatchesUpstream: Story = {
  render: () => (
    <div className="flex items-start gap-4">
      <div data-testid="ours">
        <AllParts
          MessageGroup={MessageGroup}
          Message={Message}
          MessageAvatar={MessageAvatar}
          MessageContent={MessageContent}
          MessageHeader={MessageHeader}
          MessageFooter={MessageFooter}
        />
      </div>
      <div data-testid="replica">
        <AllParts
          MessageGroup={UpstreamMessageGroup}
          Message={UpstreamMessage}
          MessageAvatar={UpstreamMessageAvatar}
          MessageContent={UpstreamMessageContent}
          MessageHeader={UpstreamMessageHeader}
          MessageFooter={UpstreamMessageFooter}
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
