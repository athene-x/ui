import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconMail } from "@tabler/icons-react"
import { useState } from "react"
import { expect, fn, screen, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Kbd } from "@athene-x/ui/components/kbd"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@athene-x/ui/components/tooltip"

const meta = {
  title: "Components/Tooltip",
  component: Tooltip,
} satisfies Meta<typeof Tooltip>

export default meta
type Story = StoryObj<typeof meta>

export const Keyboard: Story = {
  render: () => (
    <div className="flex gap-3">
      <Tooltip>
        <TooltipTrigger
          render={<Button variant="ghost" size="icon" aria-label="Email" />}
        >
          <IconMail aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={8}>
          Email
        </TooltipContent>
      </Tooltip>
      <Button variant="outline">Next action</Button>
    </div>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Email" })
    await expect(screen.queryByText("Email")).toBeNull()
    await userEvent.tab()
    await expect(trigger).toHaveFocus()
    const hint = await screen.findByText("Email")
    await expect(hint).toHaveAttribute("aria-hidden", "true")
    await expect(getComputedStyle(hint).fontSize).toBe("14px")
    await expect(getComputedStyle(hint).paddingLeft).toBe("12px")
    await expect(
      hint.parentElement!.getBoundingClientRect().top -
        trigger.getBoundingClientRect().bottom
    ).toBeCloseTo(8, 0)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(hint).not.toBeInTheDocument())
    await expect(trigger).toHaveFocus()
    await userEvent.tab()
    await expect(
      canvas.getByRole("button", { name: "Next action" })
    ).toHaveFocus()
  },
}

export const HoverGroup: Story = {
  render: () => (
    <TooltipProvider delay={350}>
      <div className="flex gap-2">
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" />}>
            Archive
          </TooltipTrigger>
          <TooltipContent side="bottom" size="sm">
            Archive conversation
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" />}>
            Search
          </TooltipTrigger>
          <TooltipContent side="bottom" size="sm">
            Find a conversation <Kbd size="sm">/</Kbd>
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  ),
  play: async ({ canvas }) => {
    const archive = canvas.getByRole("button", { name: "Archive" })
    const search = canvas.getByRole("button", { name: "Search" })
    await userEvent.hover(archive)
    await expect(screen.queryByText("Archive conversation")).toBeNull()
    const firstHint = await screen.findByText("Archive conversation")
    await expect(getComputedStyle(firstHint).paddingLeft).toBe("8px")
    await userEvent.unhover(archive)
    await userEvent.hover(search)
    const secondHint = await screen.findByText("Find a conversation")
    await waitFor(() => expect(firstHint).not.toBeInTheDocument())
    await expect(secondHint).toHaveAttribute("data-instant", "delay")
    await expect(secondHint.querySelector("kbd")).toHaveTextContent("/")
    await userEvent.unhover(search)
    await waitFor(() => expect(secondHint).not.toBeInTheDocument())
  },
}

export const NarrowTranslated: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" size="icon" aria-label="ส่งอีเมล" />}
      >
        <IconMail aria-hidden="true" />
      </TooltipTrigger>
      <TooltipContent side="bottom" align="start" className="max-w-32">
        ส่งอีเมลไปยัง CustomerNotificationPreferencesWithoutSpaces
      </TooltipContent>
    </Tooltip>
  ),
  play: async ({ canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole("button", { name: "ส่งอีเมล" })).toHaveFocus()
    const hint = await screen.findByText(
      "ส่งอีเมลไปยัง CustomerNotificationPreferencesWithoutSpaces"
    )
    await waitFor(() => expect(hint.getBoundingClientRect().width).toBe(128))
    await expect(hint.scrollWidth).toBe(hint.clientWidth)
    await expect(hint).toHaveAttribute("data-align", "start")
  },
}

export const DisabledAndMissing: Story = {
  render: () => (
    <div className="flex gap-3">
      <Tooltip disabled>
        <TooltipTrigger
          render={<Button variant="outline" disabled focusableWhenDisabled />}
        >
          Send report
        </TooltipTrigger>
        <TooltipContent>Send the report</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline" />} delay={0}>
          Export
        </TooltipTrigger>
        <TooltipContent> </TooltipContent>
      </Tooltip>
    </div>
  ),
  play: async ({ canvas }) => {
    const disabled = canvas.getByRole("button", { name: "Send report" })
    await userEvent.tab()
    await expect(disabled).toHaveFocus()
    await expect(disabled).toHaveAttribute("aria-disabled", "true")
    await expect(disabled).toHaveAttribute("data-disabled")
    await userEvent.tab()
    const exportButton = canvas.getByRole("button", { name: "Export" })
    await expect(exportButton).toHaveFocus()
    await expect(getComputedStyle(exportButton).height).toBe("36px")
    await expect(
      document.body.querySelector('[data-slot="tooltip-content"]')
    ).toBeNull()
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
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" />}>
        Reply
      </TooltipTrigger>
      <TooltipContent side="bottom">Reply to message</TooltipContent>
    </Tooltip>
  ),
  play: async ({ canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole("button", { name: "Reply" })).toHaveFocus()
    const hint = await screen.findByText("Reply to message")
    await Promise.allSettled(
      hint.getAnimations().map((animation) => animation.finished)
    )
    const html = document.documentElement
    const theme = getComputedStyle(html)
    const style = getComputedStyle(hint)
    await expect(html).toHaveClass("dark")
    await expect(style.backgroundColor).toBe(
      theme.getPropertyValue("--popover").trim()
    )
    await expect(style.borderTopWidth).toBe(
      theme.getPropertyValue("--surface-border-width").trim()
    )
    await expect(style.boxShadow).not.toBe("none")
  },
}

export const SoftTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("soft"),
}

export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}

const openChange = fn()

export const Controlled: Story = {
  beforeEach: () => openChange.mockClear(),
  render: function ControlledExample() {
    const [open, setOpen] = useState(false)
    return (
      <div className="flex gap-3">
        <Tooltip
          open={open}
          onOpenChange={(next, details) => {
            openChange(next, details)
            setOpen(next)
          }}
        >
          <TooltipTrigger render={<Button variant="outline" />}>
            Sync
          </TooltipTrigger>
          <TooltipContent side="bottom">
            Last synced a minute ago
          </TooltipContent>
        </Tooltip>
        <Button onClick={() => setOpen(true)}>Show hint</Button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show hint" }))
    const hint = await screen.findByText("Last synced a minute ago")
    await expect(hint).toHaveAttribute("data-slot", "tooltip-content")
    await expect(hint).toHaveAttribute("data-size", "default")
    await expect(hint.parentElement).toHaveAttribute(
      "data-slot",
      "tooltip-positioner"
    )
    await expect(openChange).not.toHaveBeenCalled()
    await userEvent.keyboard("{Escape}")
    await expect(openChange).toHaveBeenLastCalledWith(false, expect.anything())
    await waitFor(() => expect(hint).not.toBeInTheDocument())
    await userEvent.hover(canvas.getByRole("button", { name: "Sync" }))
    await waitFor(() =>
      expect(openChange).toHaveBeenLastCalledWith(true, expect.anything())
    )
    const reopened = await screen.findByText("Last synced a minute ago")
    await waitFor(() => expect(reopened).toBeVisible())
  },
}

const submit = fn()

export const InForm: Story = {
  beforeEach: () => submit.mockClear(),
  render: () => (
    <form
      className="flex gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <Tooltip>
        <TooltipTrigger className="rounded-md px-2 underline">
          What is a workspace?
        </TooltipTrigger>
        <TooltipContent keepMounted>A shared place for a team</TooltipContent>
      </Tooltip>
      <Button type="submit">Create</Button>
    </form>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "What is a workspace?" })
    // The default trigger must not submit the form around it.
    await expect(trigger).toHaveAttribute("type", "button")
    await expect(trigger).toHaveAttribute("data-slot", "tooltip-trigger")
    await expect(trigger).toHaveClass("underline")
    // Kept in the page while closed.
    const hint = screen.getByText("A shared place for a team")
    await expect(hint).not.toBeVisible()
    await userEvent.click(trigger)
    await expect(submit).not.toHaveBeenCalled()
    await userEvent.click(canvas.getByRole("button", { name: "Create" }))
    await expect(submit).toHaveBeenCalledTimes(1)
  },
}
