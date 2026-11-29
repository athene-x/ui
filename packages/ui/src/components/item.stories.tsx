import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconBell } from "@tabler/icons-react"
import { useState } from "react"
import { expect, userEvent, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemHeader,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@athene-x/ui/components/item"

const meta = {
  title: "Components/Item",
  component: Item,
} satisfies Meta<typeof Item>

export default meta
type Story = StoryObj<typeof meta>

export const ListWithActions: Story = {
  render: function Example() {
    const [subscribed, setSubscribed] = useState(false)
    return (
      <ItemGroup aria-label="Notifications" className="max-w-lg">
        <Item render={<li />} variant="outline">
          <ItemMedia variant="icon" aria-hidden="true">
            <IconBell />
          </ItemMedia>
          <ItemContent>
            <ItemTitle render={<h2>Workspace updates</h2>} />
            <ItemDescription>Changes to members and settings.</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Button
              variant="outline"
              aria-pressed={subscribed}
              onClick={() => setSubscribed((value) => !value)}
            >
              Subscribe
            </Button>
          </ItemActions>
        </Item>
        <ItemSeparator render={<li />} />
        <Item render={<li />} size="sm">
          <ItemContent>
            <ItemTitle>Security alerts</ItemTitle>
          </ItemContent>
        </Item>
      </ItemGroup>
    )
  },
  play: async ({ canvas }) => {
    const list = canvas.getByRole("list", { name: "Notifications" })
    const rows = within(list).getAllByRole("listitem")
    await expect(rows).toHaveLength(2)
    await expect(getComputedStyle(rows[0]!).paddingTop).toBe("24px")
    await expect(getComputedStyle(rows[1]!).paddingTop).toBe("16px")
    await expect(
      getComputedStyle(within(list).getByRole("heading")).fontSize
    ).toBe("16px")
    const action = within(list).getByRole("button", { name: "Subscribe" })
    await userEvent.tab()
    await expect(action).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(action).toHaveAttribute("aria-pressed", "true")
  },
}

export const CompactLink: Story = {
  render: () => (
    <div className="w-40">
      <Item
        size="xs"
        variant="muted"
        render={
          // The composed title and description supply the link's accessible text.
          // oxlint-disable-next-line jsx-a11y/control-has-associated-label
          <a href="#รายละเอียด">
            <ItemMedia variant="image">
              <img
                src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="
                alt=""
              />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>รายละเอียด</ItemTitle>
              <ItemDescription>
                CustomerNotificationPreferencesWithoutSpaces
              </ItemDescription>
            </ItemContent>
          </a>
        }
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: /รายละเอียด/ })
    await userEvent.tab()
    await expect(link).toHaveFocus()
    await expect(link).toHaveAttribute("href", "#รายละเอียด")
    await expect(getComputedStyle(link).paddingTop).toBe("12px")
    const media = link.querySelector('[data-slot="item-media"]')!
    await expect(getComputedStyle(media).width).toBe("32px")
    await expect(getComputedStyle(media.querySelector("img")!).objectFit).toBe(
      "cover"
    )
    await expect(link.scrollWidth).toBe(link.clientWidth)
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
    <Item
      variant="outline"
      size="sm"
      render={<section />}
      aria-labelledby="report-title"
      className="w-56"
    >
      <ItemHeader>
        <ItemTitle render={<h2>Report settings</h2>} id="report-title" />
      </ItemHeader>
      <ItemContent>
        <ItemDescription>Weekly report delivery.</ItemDescription>
      </ItemContent>
      <ItemFooter>
        <Button variant="outline" disabled>
          Send now
        </Button>
        <Button>Save</Button>
      </ItemFooter>
    </Item>
  ),
  play: async ({ canvas }) => {
    const section = canvas.getByRole("region", { name: "Report settings" })
    const html = document.documentElement
    const theme = getComputedStyle(html)
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(section).borderTopWidth).toBe(
      theme.getPropertyValue("--surface-border-width").trim()
    )
    await expect(getComputedStyle(section).boxShadow).not.toBe("none")
    await expect(
      within(section).getByRole("button", { name: "Send now" })
    ).toBeDisabled()
    await userEvent.tab()
    await expect(
      within(section).getByRole("button", { name: "Save" })
    ).toHaveFocus()
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}
