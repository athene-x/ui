import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent, waitFor, within } from "storybook/test"

import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@athene-x/ui/components/message-scroller"

const meta = {
  title: "Components/Message Scroller",
  component: MessageScroller,
} satisfies Meta<typeof MessageScroller>
export default meta
type Story = StoryObj<typeof meta>

function Conversation() {
  const [count, setCount] = useState(8)
  return (
    <div className="grid w-56 max-w-full gap-2">
      <MessageScrollerProvider defaultScrollPosition="end" autoScroll>
        <MessageScroller className="h-44">
          <MessageScrollerViewport>
            <MessageScrollerContent>
              {Array.from({ length: count }, (_, index) => (
                <MessageScrollerItem messageId={String(index + 1)} key={index}>
                  <p className="min-h-12 wrap-anywhere">Message {index + 1}</p>
                </MessageScrollerItem>
              ))}
            </MessageScrollerContent>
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

function distanceFromEnd(viewport: HTMLElement) {
  return viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight
}

export const FollowNewMessages: Story = {
  render: () => <Conversation />,
  play: async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "Messages" })
    await expect(getComputedStyle(viewport).overflowY).toBe("auto")
    await waitFor(() =>
      expect(distanceFromEnd(viewport)).toBeLessThanOrEqual(2)
    )
    const first = await canvas.findByRole("button", {
      name: "Jump to first message",
    })
    await expect(getComputedStyle(first).width).toBe("36px")
    first.focus()
    await userEvent.keyboard("{Enter}")
    await waitFor(() => expect(viewport.scrollTop).toBe(0))
    await expect(viewport).toHaveFocus()

    const add = canvas.getByRole("button", { name: "Add message" })
    await userEvent.click(add)
    await expect(within(viewport).getByText("Message 9")).toBeInTheDocument()
    await expect(viewport.scrollTop).toBe(0)

    const latest = await canvas.findByRole("button", {
      name: "Jump to latest message",
    })
    await userEvent.click(latest)
    await waitFor(() =>
      expect(distanceFromEnd(viewport)).toBeLessThanOrEqual(2)
    )
    await userEvent.click(add)
    await expect(within(viewport).getByText("Message 10")).toBeInTheDocument()
    await waitFor(() =>
      expect(distanceFromEnd(viewport)).toBeLessThanOrEqual(2)
    )
    await expect(
      canvas.queryByRole("button", { name: "Jump to latest message" })
    ).toBeNull()
  },
}

export const Empty: Story = {
  render: () => (
    <MessageScrollerProvider defaultScrollPosition="start">
      <MessageScroller variant="plain" className="h-40 w-56">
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
  play: async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "ข้อความ" })
    const log = within(viewport).getByRole("log", { name: "การสนทนา" })
    const empty = within(log).getByText("ยังไม่มีข้อความ")
    await expect(empty).toBeVisible()
    await expect(getComputedStyle(empty).fontSize).toBe("14px")
    await expect(
      canvas.queryByRole("button", { name: "ไปที่ข้อความล่าสุด" })
    ).toBeNull()
    await userEvent.tab()
    await expect(viewport).toHaveFocus()
    await expect(getComputedStyle(viewport).boxShadow).not.toBe("none")
  },
}

const jump = fn()

export const CustomJumpButton: Story = {
  beforeEach: () => jump.mockClear(),
  render: () => (
    <MessageScrollerProvider defaultScrollPosition="end">
      <MessageScroller className="h-44 w-56">
        <MessageScrollerViewport>
          <MessageScrollerContent>
            {Array.from({ length: 8 }, (_, index) => (
              <MessageScrollerItem messageId={String(index + 1)} key={index}>
                <p className="min-h-12">Message {index + 1}</p>
              </MessageScrollerItem>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton
          direction="start"
          jumpLabel="Load earlier messages"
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
  play: async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "Messages" })
    await waitFor(() =>
      expect(distanceFromEnd(viewport)).toBeLessThanOrEqual(2)
    )
    const button = await canvas.findByRole("button", {
      name: "Load earlier messages",
    })
    await expect(button).toHaveTextContent("Earlier")
    await expect(button.querySelector("svg")).toBeNull()
    await expect(button).toHaveAttribute("data-direction", "start")
    await expect(getComputedStyle(button).height).toBe("32px")
    // Preventing the click keeps the scroll position and the focus.
    const before = viewport.scrollTop
    await userEvent.click(button)
    await expect(jump).toHaveBeenCalledOnce()
    await expect(viewport.scrollTop).toBe(before)
    await expect(viewport).not.toHaveFocus()
  },
}

export const EmptyOverride: Story = {
  render: () => (
    <MessageScrollerProvider defaultScrollPosition="start">
      <div className="grid w-56 gap-2">
        <MessageScroller className="h-32">
          <MessageScrollerViewport viewportLabel="Loading thread">
            <MessageScrollerContent empty emptyLabel="Loading messages">
              <p>Cached message</p>
            </MessageScrollerContent>
          </MessageScrollerViewport>
        </MessageScroller>
      </div>
    </MessageScrollerProvider>
  ),
  play: async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "Loading thread" })
    const log = within(viewport).getByRole("log", {
      name: "Conversation updates",
    })
    await expect(within(log).getByText("Loading messages")).toBeVisible()
    await expect(canvas.queryByText("Cached message")).toBeNull()
    const root = viewport.closest('[data-slot="message-scroller"]')!
    await expect(root).toHaveAttribute("data-variant", "outline")
    await expect(log).toHaveAttribute("data-slot", "message-scroller-content")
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
  render: () => <Conversation />,
  play: async ({ canvas }) => {
    const viewport = canvas.getByRole("region", { name: "Messages" })
    const root = viewport.closest('[data-slot="message-scroller"]')!
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(root).borderTopWidth).toBe(
      getComputedStyle(html).getPropertyValue("--surface-border-width").trim()
    )
    await userEvent.click(
      await canvas.findByRole("button", { name: "Jump to first message" })
    )
    await waitFor(() => expect(viewport.scrollTop).toBe(0))
    await expect(
      await canvas.findByRole("button", { name: "Jump to latest message" })
    ).toBeVisible()
  },
}
export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
