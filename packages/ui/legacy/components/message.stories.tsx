import type { Meta, StoryObj } from "@storybook/react-vite"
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

const meta = { title: "Components/Message", component: Message } satisfies Meta<
  typeof Message
>
export default meta
type Story = StoryObj<typeof meta>

function Thread() {
  return (
    <MessageGroup className="w-56 max-w-full">
      <Message aria-label="Incoming message">
        <MessageAvatar aria-hidden="true">A</MessageAvatar>
        <MessageContent>
          <MessageHeader>AcmeSupportFromCustomerServices</MessageHeader>
          <Bubble size="sm" variant="muted">
            <BubbleContent>How can we help?</BubbleContent>
          </Bubble>
          <MessageFooter>
            <time dateTime="09:00">9:00 AM</time>
          </MessageFooter>
        </MessageContent>
      </Message>
      <Message aria-label="Outgoing message" align="end" size="sm">
        <MessageAvatar aria-hidden="true">S</MessageAvatar>
        <MessageContent>
          <MessageHeader>Sam</MessageHeader>
          <Bubble size="sm">
            <BubbleContent>I need help with my order.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </MessageGroup>
  )
}

export const Narrow: Story = {
  render: () => <Thread />,
  play: async ({ canvas }) => {
    const incoming = canvas.getByRole("article", { name: "Incoming message" })
    const outgoing = canvas.getByRole("article", { name: "Outgoing message" })
    const avatar = within(outgoing).getByText("S")
    const header = within(incoming).getByText("AcmeSupportFromCustomerServices")
    const bubble = within(outgoing).getByText("I need help with my order.")
    await expect(getComputedStyle(header).fontSize).toBe("16px")
    await expect(header.scrollWidth).toBeLessThanOrEqual(header.clientWidth)
    await expect(getComputedStyle(avatar).width).toBe("32px")
    await expect(getComputedStyle(outgoing).flexDirection).toBe("row-reverse")
    await expect(bubble.getBoundingClientRect().right).toBeLessThanOrEqual(
      avatar.getBoundingClientRect().left
    )
    await expect(within(outgoing).queryByText(/AM/)).toBeNull()
  },
}

export const Sending: Story = {
  render: function Example() {
    const [pending, setPending] = useState(true)
    return (
      <div>
        <MessageGroup>
          <Message align="end" aria-busy={pending}>
            <MessageContent>
              <Bubble size="sm">
                <BubbleContent>ขอบคุณครับ</BubbleContent>
              </Bubble>
              <MessageFooter loading={pending} loadingLabel="กำลังส่ง">
                {pending ? null : "ส่งแล้ว"}
              </MessageFooter>
            </MessageContent>
          </Message>
        </MessageGroup>
        <button type="button" onClick={() => setPending(false)}>
          Complete send
        </button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const message = canvas.getByRole("article")
    await expect(message).toHaveAttribute("aria-busy", "true")
    const status = within(message).getByRole("status")
    await expect(status).toHaveTextContent("กำลังส่ง")
    await expect(getComputedStyle(status).fontSize).toBe("12px")
    await userEvent.click(canvas.getByRole("button", { name: "Complete send" }))
    await expect(message).toHaveAttribute("aria-busy", "false")
    await expect(status).toBeEmptyDOMElement()
    await expect(within(message).getByText("ส่งแล้ว")).toBeVisible()
  },
}

export const CustomElement: Story = {
  render: () => (
    <MessageGroup className="w-56">
      <Message render={<section />} aria-label="First" className="italic">
        <MessageContent>
          <MessageHeader>Sam</MessageHeader>
          <Bubble size="sm">
            <BubbleContent>Delivered yesterday.</BubbleContent>
          </Bubble>
          <MessageFooter>Read</MessageFooter>
        </MessageContent>
      </Message>
      <Message
        render={<section aria-label="Second" data-align="center" />}
        align="end"
      >
        <MessageContent>
          <Bubble size="sm" variant="muted">
            <BubbleContent>Thanks!</BubbleContent>
          </Bubble>
          <MessageFooter loading={false}>Sent</MessageFooter>
        </MessageContent>
      </Message>
    </MessageGroup>
  ),
  play: async ({ canvas }) => {
    const first = canvas.getByRole("region", { name: "First" })
    const second = canvas.getByRole("region", { name: "Second" })
    await expect(canvas.queryByRole("article")).toBeNull()
    await expect(first).toHaveAttribute("data-slot", "message")
    await expect(first).toHaveAttribute("data-align", "start")
    await expect(first).toHaveAttribute("data-size", "default")
    await expect(first).toHaveClass("italic")
    await expect(getComputedStyle(first).flexDirection).toBe("row")
    // Without the loading prop the footer has no live region.
    await expect(within(first).queryByRole("status")).toBeNull()
    await expect(within(first).getByText("Read")).toHaveAttribute(
      "data-slot",
      "message-footer"
    )

    // The render element's own props win over the part's.
    await expect(second).toHaveAttribute("data-align", "center")
    await expect(within(second).getByRole("status")).toBeEmptyDOMElement()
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
  render: () => <Thread />,
  play: async ({ canvas }) => {
    const incoming = canvas.getByRole("article", { name: "Incoming message" })
    const avatar = within(incoming).getByText("A")
    await expect(document.documentElement).toHaveClass("dark")
    await expect(getComputedStyle(avatar).width).toBe("36px")
    await expect(getComputedStyle(avatar).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    )
    await expect(within(incoming).getByText("9:00 AM")).toHaveAttribute(
      "datetime",
      "09:00"
    )
  },
}
export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
