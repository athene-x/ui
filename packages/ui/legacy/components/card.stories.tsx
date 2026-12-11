import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconDots } from "@tabler/icons-react"
import { expect, fn, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardLink,
  CardTitle,
} from "@athene-x/ui/components/card"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"

const meta = {
  title: "Components/Card",
  component: Card,
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

function slot(root: HTMLElement, name: string) {
  const found = root.querySelector<HTMLElement>(`[data-slot="${name}"]`)
  if (!found) throw new Error(`No [data-slot="${name}"]`)
  return found
}

export const Default: Story = {
  render: (args) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle>Workspace</CardTitle>
        <CardDescription>Shown to your team and customers.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <Label htmlFor="workspace-name">Name</Label>
        <Input id="workspace-name" defaultValue="Athene" />
      </CardContent>
      <CardFooter className="justify-end">
        <Button variant="outline">Cancel</Button>
        <Button>Save</Button>
      </CardFooter>
    </Card>
  ),
  play: async ({ canvasElement }) => {
    const card = slot(canvasElement, "card")
    const style = getComputedStyle(card)
    await expect(style.paddingTop).toBe("24px")
    await expect(style.borderTopWidth).toBe("1px")
    await expect(style.fontSize).toBe("14px")
    await expect(getComputedStyle(slot(card, "card-title")).fontSize).toBe(
      "16px"
    )
    await expect(getComputedStyle(slot(card, "card-content")).paddingLeft).toBe(
      "24px"
    )
  },
}

export const Small: Story = {
  args: { size: "sm" },
  render: Default.render,
  play: async ({ canvasElement }) => {
    const card = slot(canvasElement, "card")
    await expect(card).toHaveAttribute("data-size", "sm")
    await expect(getComputedStyle(card).paddingTop).toBe("16px")
    await expect(getComputedStyle(slot(card, "card-content")).paddingLeft).toBe(
      "16px"
    )
  },
}

export const WithAction: Story = {
  render: (args) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle>Monthly report</CardTitle>
        <CardDescription>Generated on 1 November 2026.</CardDescription>
        <CardAction>
          <Button variant="ghost" size="icon-sm" aria-label="More actions">
            <IconDots />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>Revenue grew 12% over October.</CardContent>
    </Card>
  ),
  play: async ({ canvas, canvasElement }) => {
    const title = slot(canvasElement, "card-title").getBoundingClientRect()
    const action = canvas
      .getByRole("button", { name: "More actions" })
      .getBoundingClientRect()
    await expect(action.left).toBeGreaterThanOrEqual(title.right)
    await expect(action.top).toBeLessThanOrEqual(title.top)
  },
}

export const WithBorders: Story = {
  render: (args) => (
    <Card {...args}>
      <CardHeader className="border-b">
        <CardTitle>Invoices</CardTitle>
        <CardDescription>Three unpaid.</CardDescription>
      </CardHeader>
      <CardContent>INV-0042, INV-0043, INV-0044</CardContent>
      <CardFooter className="justify-end border-t">
        <Button variant="outline">View all</Button>
      </CardFooter>
    </Card>
  ),
  play: async ({ canvasElement }) => {
    await expect(
      getComputedStyle(slot(canvasElement, "card-header")).paddingBottom
    ).toBe("24px")
    await expect(
      getComputedStyle(slot(canvasElement, "card-footer")).paddingTop
    ).toBe("24px")
  },
}

export const WithImage: Story = {
  render: (args) => (
    <Card {...args}>
      <img
        alt=""
        className="aspect-video w-full object-cover"
        src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3Crect width='16' height='9' fill='%2394a3b8'/%3E%3C/svg%3E"
      />
      <CardHeader>
        <CardTitle>Cover image</CardTitle>
        <CardDescription>The image runs to the card edge.</CardDescription>
      </CardHeader>
    </Card>
  ),
  play: async ({ canvasElement }) => {
    const card = slot(canvasElement, "card")
    const image = card.querySelector("img")!
    await expect(getComputedStyle(card).paddingTop).toBe("0px")
    await expect(
      image.getBoundingClientRect().top - card.getBoundingClientRect().top
    ).toBe(1)
  },
}

export const Semantic: Story = {
  render: (args) => (
    <Card {...args} render={<section aria-labelledby="billing-title" />}>
      <CardHeader>
        {/* oxlint-disable-next-line jsx-a11y/heading-has-content */}
        <CardTitle render={<h2 id="billing-title" className="text-lg" />}>
          Billing
        </CardTitle>
        <CardDescription render={<p />}>
          Your plan renews on 1 December.
        </CardDescription>
      </CardHeader>
    </Card>
  ),
  play: async ({ canvas }) => {
    const region = canvas.getByRole("region", { name: "Billing" })
    await expect(region.tagName).toBe("SECTION")
    await expect(region).toHaveAttribute("data-slot", "card")

    const heading = canvas.getByRole("heading", { level: 2, name: "Billing" })
    await expect(heading).toHaveAttribute("data-slot", "card-title")
    await expect(getComputedStyle(heading).fontSize).toBe("18px")
    await expect(getComputedStyle(heading).fontWeight).toBe("600")

    await expect(
      canvas.getByText("Your plan renews on 1 December.").tagName
    ).toBe("P")
  },
}

// Tailwind stacks shadow layers; a card without a shadow has only
// transparent ones.
function hasVisibleShadow(shadow: string) {
  return shadow
    .split(/,(?![^(]*\))/)
    .some((layer) => !layer.includes("rgba(0, 0, 0, 0)"))
}

export const Themed: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(["default", "bold", "soft"] as const).map((theme) => (
        <div
          key={theme}
          data-testid={theme}
          data-theme={theme === "default" ? undefined : theme}
          className="bg-background p-4 text-foreground"
        >
          <Card>
            <CardHeader>
              <CardTitle>{theme}</CardTitle>
              <CardDescription>Surface tokens from the theme.</CardDescription>
            </CardHeader>
          </Card>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const cardStyle = (theme: string) =>
      getComputedStyle(slot(within(canvasElement).getByTestId(theme), "card"))

    await expect(hasVisibleShadow(cardStyle("default").boxShadow)).toBe(false)
    await expect(cardStyle("bold").borderTopWidth).toBe("2px")
    await expect(cardStyle("bold").boxShadow).toContain("5px 5px 0px 0px")
    await expect(hasVisibleShadow(cardStyle("soft").boxShadow)).toBe(true)
  },
}

const onMore = fn()

export const Clickable: Story = {
  render: (args) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle>
          <CardLink href="#customer-42">Jane Cooper</CardLink>
        </CardTitle>
        <CardDescription>jane@company.com · Company Ltd.</CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="More actions"
            onClick={onMore}
          >
            <IconDots />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>Customer since March 2024. 12 open invoices.</CardContent>
    </Card>
  ),
  play: async ({ canvas, canvasElement }) => {
    const card = slot(canvasElement, "card")
    const link = canvas.getByRole("link", { name: "Jane Cooper" })

    const box = card.getBoundingClientRect()
    await expect(
      document.elementFromPoint(box.left + 10, box.bottom - 10)
    ).toBe(link)
    const more = canvas.getByRole("button", { name: "More actions" })
    const moreBox = more.getBoundingClientRect()
    await expect(
      document
        .elementFromPoint(
          moreBox.left + moreBox.width / 2,
          moreBox.top + moreBox.height / 2
        )
        ?.closest("button")
    ).toBe(more)
    await userEvent.click(more)
    await expect(onMore).toHaveBeenCalledOnce()

    link.focus()
    await expect(link).toHaveFocus()
    // Waits out the box-shadow transition.
    await waitFor(() =>
      expect(getComputedStyle(card).boxShadow).toContain("0px 0px 0px 2px")
    )
  },
}

export const ClickableGrid: Story = {
  decorators: [
    (Story) => (
      <div className="max-w-2xl">
        <Story />
      </div>
    ),
  ],
  render: (args) => (
    <div className="grid grid-cols-2 gap-4">
      {["Athene", "Minato", "Health Check-Up", "Whimclean"].map((name) => (
        <Card key={name} {...args} size="sm">
          <CardHeader>
            <CardTitle>
              <CardLink href={`#${name}`}>{name}</CardLink>
            </CardTitle>
            <CardDescription>Updated 2 days ago</CardDescription>
          </CardHeader>
        </Card>
      ))}
    </div>
  ),
}

export const LongContent: Story = {
  render: (args) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle>
          jane.cooper.accounts-payable@very-long-company-domain.co.th
        </CardTitle>
        <CardDescription>
          INV-2026-11-000000000000000000042-REVISED-FINAL
        </CardDescription>
        <CardAction>
          <Button variant="outline" size="sm">
            Edit
          </Button>
        </CardAction>
      </CardHeader>
      <CardFooter>
        <Button variant="outline">Download PDF</Button>
        <Button variant="outline">Send reminder</Button>
        <Button>Mark as paid</Button>
      </CardFooter>
    </Card>
  ),
  play: async ({ canvasElement }) => {
    const card = slot(canvasElement, "card")
    const right = card.getBoundingClientRect().right
    for (const part of ["card-title", "card-description", "card-footer"]) {
      for (const child of [slot(card, part), ...slot(card, part).children]) {
        await expect(child.getBoundingClientRect().right).toBeLessThanOrEqual(
          right
        )
      }
    }
  },
}

export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div className="w-64">
        <Story />
      </div>
    ),
  ],
  render: WithAction.render,
  play: async ({ canvas, canvasElement }) => {
    const description = slot(canvasElement, "card-description")
    const action = canvas.getByRole("button", { name: "More actions" })
    await expect(action.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      description.getBoundingClientRect().bottom
    )
  },
}

export const Variants: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      <Card {...args} variant="destructive">
        <CardHeader>
          <CardTitle>Danger zone</CardTitle>
          <CardDescription>
            Deleting the workspace removes all of its data.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button variant="destructive">Delete workspace</Button>
        </CardFooter>
      </Card>
      <Card {...args}>
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
        </CardHeader>
        <CardContent>
          <Card variant="muted" size="sm">
            <CardHeader>
              <CardTitle>Email</CardTitle>
              <CardDescription>A muted card nested in a card.</CardDescription>
            </CardHeader>
          </Card>
        </CardContent>
      </Card>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [destructive, , muted] = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-slot=card]"),
    ]
    const destructiveColor = getComputedStyle(destructive!).borderTopColor
    await expect(
      getComputedStyle(slot(destructive!, "card-title")).color
    ).not.toBe(getComputedStyle(document.body).color)
    await expect(destructiveColor).not.toBe(
      getComputedStyle(muted!.parentElement!).borderTopColor
    )
    await expect(getComputedStyle(muted!).borderTopColor).toBe(
      "rgba(0, 0, 0, 0)"
    )
  },
}
