import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, screen, userEvent, waitFor } from "storybook/test"

import { Avatar, AvatarFallback } from "@athene-x/ui/components/avatar"
import { Button } from "@athene-x/ui/components/button"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@athene-x/ui/components/hover-card"

const meta = {
  title: "Components/Hover Card",
  component: HoverCard,
} satisfies Meta<typeof HoverCard>

export default meta
type Story = StoryObj<typeof meta>

export const Keyboard: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <HoverCard>
        <HoverCardTrigger href="#profile">Mia Rodriguez</HoverCardTrigger>
        <HoverCardContent align="start">
          <div className="flex items-center gap-3">
            <Avatar decorative>
              <AvatarFallback>MR</AvatarFallback>
            </Avatar>
            <p className="font-heading text-base/snug font-semibold">
              Customer profile
            </p>
          </div>
          <p>Contact at Lumenworks</p>
        </HoverCardContent>
      </HoverCard>
      <a id="profile" href="#company">
        Company details
      </a>
    </div>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Mia Rodriguez" })
    await expect(screen.queryByText("Contact at Lumenworks")).toBeNull()
    await userEvent.tab()
    await expect(link).toHaveFocus()
    await expect(getComputedStyle(link).outlineWidth).toBe("2px")
    await screen.findByText("Contact at Lumenworks")
    const panel = screen.getByText("Contact at Lumenworks").parentElement!
    await expect(panel).toHaveAttribute("aria-hidden", "true")
    await expect(panel).toHaveAttribute("data-side", "bottom")
    await expect(link).toHaveAttribute("href", "#profile")
    await expect(getComputedStyle(panel).paddingLeft).toBe("24px")
    await expect(getComputedStyle(panel).fontSize).toBe("14px")
    await expect(
      panel.parentElement!.getBoundingClientRect().top -
        link.getBoundingClientRect().bottom
    ).toBeCloseTo(8, 0)
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(panel).not.toBeInTheDocument())
    await expect(link).toHaveFocus()
    await userEvent.tab()
    await expect(
      canvas.getByRole("link", { name: "Company details" })
    ).toHaveFocus()
  },
}

export const Pointer: Story = {
  render: () => (
    <HoverCard>
      <HoverCardTrigger href="#project" delay={250} closeDelay={0}>
        Atlas
      </HoverCardTrigger>
      <HoverCardContent size="sm">Quarterly reporting project</HoverCardContent>
    </HoverCard>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Atlas" })
    await userEvent.hover(link)
    await expect(screen.queryByText("Quarterly reporting project")).toBeNull()
    const panel = await screen.findByText("Quarterly reporting project")
    await expect(getComputedStyle(panel).paddingLeft).toBe("16px")
    await expect(link).not.toHaveFocus()
    await userEvent.unhover(link)
    await waitFor(() => expect(panel).not.toBeInTheDocument())
  },
}

export const NarrowTranslated: Story = {
  render: () => (
    <HoverCard>
      <HoverCardTrigger
        render={<a href="#workspace">ดูพื้นที่ทำงาน</a>}
        className="underline"
      />
      <HoverCardContent
        size="sm"
        align="start"
        className="w-36"
        render={<section />}
      >
        รายละเอียด CustomerNotificationPreferencesWithoutSpaces
      </HoverCardContent>
    </HoverCard>
  ),
  play: async ({ canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole("link", { name: "ดูพื้นที่ทำงาน" })).toHaveFocus()
    const panel = await screen.findByText(
      "รายละเอียด CustomerNotificationPreferencesWithoutSpaces"
    )
    await expect(panel.tagName).toBe("SECTION")
    await waitFor(() => expect(panel.getBoundingClientRect().width).toBe(144))
    await expect(panel.scrollWidth).toBe(panel.clientWidth)
    await expect(panel).toHaveAttribute("data-align", "start")
  },
}

export const MissingPreview: Story = {
  render: () => (
    <HoverCard>
      <HoverCardTrigger href="#profile">Open profile</HoverCardTrigger>
      <HoverCardContent> </HoverCardContent>
    </HoverCard>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Open profile" })
    await userEvent.tab()
    await expect(link).toHaveFocus()
    await expect(link).toHaveAttribute("href", "#profile")
    await expect(getComputedStyle(link).textDecorationLine).toBe("underline")
    await expect(
      document.body.querySelector('[data-slot="hover-card-content"]')
    ).toBeNull()
  },
}

const openChange = fn()

export const Controlled: Story = {
  beforeEach: () => {
    openChange.mockClear()
  },
  render: function Example() {
    const [open, setOpen] = useState(true)
    return (
      <div className="flex items-center gap-4">
        <HoverCard
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            openChange(next)
          }}
        >
          <HoverCardTrigger href="#plan" delay={0} closeDelay={0}>
            Team plan
          </HoverCardTrigger>
          <HoverCardContent>Up to 10 members</HoverCardContent>
        </HoverCard>
        <Button variant="outline" onClick={() => setOpen(false)}>
          Hide preview
        </Button>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Team plan" })
    const panel = await screen.findByText("Up to 10 members")
    await expect(panel).toHaveAttribute("data-slot", "hover-card-content")
    await expect(panel).toHaveAttribute("data-size", "default")
    await expect(openChange).not.toHaveBeenCalled()
    await userEvent.click(canvas.getByRole("button", { name: "Hide preview" }))
    await waitFor(() => expect(panel).not.toBeInTheDocument())
    await userEvent.hover(link)
    await screen.findByText("Up to 10 members")
    await expect(openChange).toHaveBeenLastCalledWith(true)
    await userEvent.unhover(link)
    await waitFor(() =>
      expect(screen.queryByText("Up to 10 members")).toBeNull()
    )
    await expect(openChange).toHaveBeenLastCalledWith(false)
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
    <HoverCard>
      <HoverCardTrigger href="#workspace">Workspace</HoverCardTrigger>
      <HoverCardContent>Manage members and invitations.</HoverCardContent>
    </HoverCard>
  ),
  play: async ({ canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole("link", { name: "Workspace" })).toHaveFocus()
    const panel = await screen.findByText("Manage members and invitations.")
    await Promise.allSettled(
      panel.getAnimations().map((animation) => animation.finished)
    )
    const html = document.documentElement
    const theme = getComputedStyle(html)
    const style = getComputedStyle(panel)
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
