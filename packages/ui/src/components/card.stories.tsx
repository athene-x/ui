import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import type * as React from "react"
import { expect, fn, userEvent } from "storybook/test"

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
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  parkPointer,
  referencePlay,
  releasePointer,
  snapshot,
} from "../internal/story"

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

const More = () => (
  <IconPlaceholder
    lucide="MoreHorizontalIcon"
    tabler="IconDots"
    hugeicons="MoreHorizontalCircle01Icon"
    phosphor="DotsThreeIcon"
    remixicon="RiMoreLine"
  />
)

const image =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3Crect width='16' height='9' fill='%2394a3b8'/%3E%3C/svg%3E"

function slot(root: ParentNode, name: string) {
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
      <CardFooter className="justify-end gap-2">
        <Button variant="outline">Cancel</Button>
        <Button>Save</Button>
      </CardFooter>
    </Card>
  ),
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    const card = slot(canvasElement, "card")
    const style = getComputedStyle(card)
    await expect(card).toHaveAttribute("data-size", "default")
    await expect(card).not.toHaveAttribute("data-variant")
    await expect(style.paddingTop).toBe("16px")
    await expect(style.position).toBe("static")
    await expect(style.fontSize).toBe("14px")
    await expect(getComputedStyle(slot(card, "card-title")).fontSize).toBe(
      "16px"
    )
    await expect(getComputedStyle(slot(card, "card-content")).paddingLeft).toBe(
      "16px"
    )
  }),
}

export const Small: Story = {
  args: { size: "sm" },
  render: Default.render,
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    const card = slot(canvasElement, "card")
    await expect(card).toHaveAttribute("data-size", "sm")
    await expect(getComputedStyle(card).paddingTop).toBe("12px")
    await expect(getComputedStyle(slot(card, "card-content")).paddingLeft).toBe(
      "12px"
    )
  }),
}

export const WithAction: Story = {
  render: (args) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle>Monthly report</CardTitle>
        <CardDescription>Generated on 1 November 2026.</CardDescription>
        <CardAction>
          <Button variant="ghost" size="icon-sm" aria-label="More actions">
            <More />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>Revenue grew 12% over October.</CardContent>
    </Card>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const title = slot(canvasElement, "card-title").getBoundingClientRect()
    const action = canvas
      .getByRole("button", { name: "More actions" })
      .getBoundingClientRect()
    await expect(action.left).toBeGreaterThanOrEqual(title.right)
    await expect(action.top).toBeLessThanOrEqual(title.top)
  }),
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
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    await expect(
      getComputedStyle(slot(canvasElement, "card-header")).paddingBottom
    ).toBe("16px")
    await expect(
      getComputedStyle(slot(canvasElement, "card-footer")).paddingTop
    ).toBe("16px")
  }),
}

export const WithImage: Story = {
  render: (args) => (
    <Card {...args}>
      <img alt="" className="aspect-video w-full object-cover" src={image} />
      <CardHeader>
        <CardTitle>Cover image</CardTitle>
        <CardDescription>The image runs to the card edge.</CardDescription>
      </CardHeader>
    </Card>
  ),
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    const card = slot(canvasElement, "card")
    const picture = card.querySelector("img")!
    await expect(getComputedStyle(card).paddingTop).toBe("0px")
    await expect(
      picture.getBoundingClientRect().top - card.getBoundingClientRect().top
    ).toBe(0)
  }),
}

export const Semantic: Story = {
  render: (args) => (
    <Card {...args} render={<section aria-labelledby="billing-title" />}>
      <CardHeader>
        <CardTitle
          render={
            <h2 id="billing-title" className="text-lg">
              Billing
            </h2>
          }
        />
        <CardDescription render={<p />}>
          Your plan renews on 1 December.
        </CardDescription>
      </CardHeader>
    </Card>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const region = canvas.getByRole("region", { name: "Billing" })
    await expect(region.tagName).toBe("SECTION")
    await expect(region).toHaveAttribute("data-slot", "card")
    await expect(region).toHaveAttribute("data-size", "default")

    const heading = canvas.getByRole("heading", { level: 2, name: "Billing" })
    await expect(heading).toHaveAttribute("data-slot", "card-title")
    await expect(getComputedStyle(heading).fontSize).toBe("18px")

    await expect(
      canvas.getByText("Your plan renews on 1 December.").tagName
    ).toBe("P")
  }),
}

// The render element's own props win over the part's, and classes merge.
export const RenderEveryPart: Story = {
  render: () => (
    <Card
      title="from the part"
      render={<article title="from render" className="mt-2" />}
    >
      <CardHeader render={<header />}>
        <CardTitle render={<h3>Every part</h3>} />
        <CardDescription render={<p />}>Description</CardDescription>
        <CardAction render={<nav aria-label="Card actions" />}>
          <Button size="sm">Edit</Button>
        </CardAction>
      </CardHeader>
      <CardContent render={<section aria-label="Body" />}>
        <CardLink
          render={
            // The link's text comes from its children.
            // oxlint-disable-next-line jsx-a11y/anchor-has-content
            <a href="#details" className="font-medium" />
          }
        >
          Details
        </CardLink>
      </CardContent>
      <CardFooter render={<footer />}>Footer</CardFooter>
    </Card>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const card = canvas.getByRole("article")
    await expect(card).toHaveAttribute("data-slot", "card")
    await expect(card).toHaveAttribute("title", "from render")
    await expect(card).toHaveClass("mt-2", "flex")
    await expect(card).not.toHaveAttribute("render")
    for (const [name, tag] of [
      ["card-header", "HEADER"],
      ["card-title", "H3"],
      ["card-description", "P"],
      ["card-action", "NAV"],
      ["card-content", "SECTION"],
      ["card-link", "A"],
      ["card-footer", "FOOTER"],
    ] as const) {
      await expect(slot(canvasElement, name).tagName).toBe(tag)
    }
    const link = canvas.getByRole("link", { name: "Details" })
    await expect(link).toHaveAttribute("href", "#details")
    await expect(link).toHaveClass("font-medium")
  }),
}

const onMore = fn()

export const Clickable: Story = {
  beforeEach: () => {
    onMore.mockClear()
  },
  render: (args) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle>
          <CardLink href="#customer-42">Jane Cooper</CardLink>
        </CardTitle>
        <CardDescription>jane@example.com · Example Ltd.</CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="More actions"
            onClick={onMore}
          >
            <More />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>Customer since March 2024. 12 open invoices.</CardContent>
    </Card>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const card = slot(canvasElement, "card")
    const link = canvas.getByRole("link", { name: "Jane Cooper" })
    await expect(getComputedStyle(card).position).toBe("relative")

    const box = card.getBoundingClientRect()
    await expect(
      document.elementFromPoint(box.left + 20, box.bottom - 20)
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

    // No outline until the link has keyboard focus, then one on the card.
    more.blur()
    await expect(getComputedStyle(card).outlineStyle).toBe("none")
    await userEvent.tab()
    await expect(link).toHaveFocus()
    await expect(getComputedStyle(card).outlineStyle).toBe("solid")
    await expect(getComputedStyle(card).outlineWidth).toBe("2px")
    await expect(getComputedStyle(link).outlineStyle).toBe("none")
  }),
}

/** A label and a summary stay clickable above the card's link. */
export const ClickableControls: Story = {
  render: (args) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle>
          <CardLink href="#report">Report</CardLink>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid justify-items-start gap-2">
        <span className="flex gap-2">
          <input id="card-pin" type="checkbox" />
          <label htmlFor="card-pin">Pin to the top</label>
        </span>
        <details>
          <summary>More</summary>
          Updated 2 days ago
        </details>
      </CardContent>
    </Card>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const hit = (element: Element) => {
      const box = element.getBoundingClientRect()
      return document.elementFromPoint(
        box.left + box.width / 2,
        box.top + box.height / 2
      )
    }
    const label = canvas.getByText("Pin to the top")
    const summary = canvas.getByText("More")
    await expect(hit(label)).toBe(label)
    await expect(hit(summary)).toBe(summary)
    await userEvent.click(label)
    await expect(canvas.getByRole("checkbox")).toBeChecked()
  }),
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
      {["Alpha", "Bravo", "Charlie", "Delta"].map((name) => (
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    // Each link covers its own card and no other.
    for (const link of canvas.getAllByRole("link")) {
      const box = link.closest("[data-slot=card]")!.getBoundingClientRect()
      await expect(
        document.elementFromPoint(box.right - 20, box.bottom - 10)
      ).toBe(link)
    }
  }),
}

export const LongContent: Story = {
  render: (args) => (
    <Card {...args}>
      <CardHeader>
        <CardTitle className="wrap-anywhere">
          accounts.payable@a-very-long-example-domain.example.com
        </CardTitle>
        <CardDescription className="wrap-anywhere">
          INV-2026-11-000000000000000000042-REVISED-FINAL
        </CardDescription>
        <CardAction>
          <Button variant="outline" size="sm">
            Edit
          </Button>
        </CardAction>
      </CardHeader>
      <CardFooter className="flex-wrap gap-2">
        <Button variant="outline">Download PDF</Button>
        <Button variant="outline">Send reminder</Button>
        <Button>Mark as paid</Button>
      </CardFooter>
    </Card>
  ),
  play: referencePlay<Story["play"]>(async ({ canvasElement }) => {
    const card = slot(canvasElement, "card")
    const right = card.getBoundingClientRect().right
    for (const part of ["card-title", "card-description", "card-footer"]) {
      for (const child of [slot(card, part), ...slot(card, part).children]) {
        await expect(child.getBoundingClientRect().right).toBeLessThanOrEqual(
          right
        )
      }
    }
  }),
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
          {/* Upstream's destructive button is under 4.5:1. */}
          <Button variant="outline">Delete workspace</Button>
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
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const card = (title: string) =>
      canvas.getByText(title).closest<HTMLElement>("[data-slot=card]")!
    const color = (title: string) =>
      getComputedStyle(canvas.getByText(title)).color
    await expect(color("Danger zone")).not.toBe(color("Notifications"))
    await expect(color("Email")).toBe(color("Notifications"))
    await expect(getComputedStyle(card("Email")).backgroundColor).not.toBe(
      getComputedStyle(card("Notifications")).backgroundColor
    )
    for (const title of ["Danger zone", "Email"]) {
      await expect(card(title)).not.toHaveAttribute("data-variant")
    }
  }),
}

export const Matrix: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(["default", "destructive", "muted"] as const).map((variant) =>
        (["default", "sm"] as const).map((size) => (
          <Card key={`${variant}-${size}`} variant={variant} size={size}>
            <CardHeader>
              <CardTitle>
                <CardLink href={`#${variant}-${size}`}>
                  {variant} {size}
                </CardLink>
              </CardTitle>
              <CardDescription>Description</CardDescription>
              <CardAction>
                <Button size="xs" variant="outline">
                  Open
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>Content</CardContent>
            <CardFooter>Footer</CardFooter>
          </Card>
        ))
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// upstream-replica: card Card CardHeader CardTitle CardDescription CardAction CardContent CardFooter
function UpstreamCard({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"div"> & { size?: "default" | "sm" }) {
  return (
    <div
      data-slot="card"
      data-size={size}
      className={cn("cn-card group/card flex flex-col", className)}
      {...props}
    />
  )
}

function UpstreamCardHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "cn-card-header group/card-header @container/card-header grid auto-rows-min items-start has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto]",
        className
      )}
      {...props}
    />
  )
}

function UpstreamCardTitle({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("cn-card-title cn-font-heading", className)}
      {...props}
    />
  )
}

function UpstreamCardDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("cn-card-description", className)}
      {...props}
    />
  )
}

function UpstreamCardAction({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "cn-card-action col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className
      )}
      {...props}
    />
  )
}

function UpstreamCardContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("cn-card-content", className)}
      {...props}
    />
  )
}

function UpstreamCardFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("cn-card-footer flex items-center", className)}
      {...props}
    />
  )
}
// end upstream-replica

const THEIRS = {
  Root: UpstreamCard,
  Header: UpstreamCardHeader,
  Title: UpstreamCardTitle,
  Description: UpstreamCardDescription,
  Action: UpstreamCardAction,
  Content: UpstreamCardContent,
  Footer: UpstreamCardFooter,
}
const OURS: typeof THEIRS = {
  Root: Card,
  Header: CardHeader,
  Title: CardTitle,
  Description: CardDescription,
  Action: CardAction,
  Content: CardContent,
  Footer: CardFooter,
}

/** With upstream's props only, the DOM and look are upstream's. */
export const CardMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {[OURS, THEIRS].map((parts, index) => (
        <div
          key={index}
          data-testid={index ? "theirs" : "ours"}
          className="grid w-80 gap-2"
        >
          {([undefined, "default", "sm"] as const).map((size) => (
            <parts.Root key={String(size)} size={size}>
              <parts.Header className="border-b">
                <parts.Title>Title</parts.Title>
                <parts.Description>Description</parts.Description>
                <parts.Action>
                  <Button size="sm">Act</Button>
                </parts.Action>
              </parts.Header>
              <parts.Content>
                Content with <a href="#link">a link</a>.
              </parts.Content>
              <parts.Footer className="border-t">
                <Button size="sm">Save</Button>
              </parts.Footer>
            </parts.Root>
          ))}
          {/* Upstream's example also has these: no borders, a footer that
              stacks, content to the edges and an image under `pt-0`. */}
          <parts.Root>
            <parts.Header>
              <parts.Title>Plain</parts.Title>
              <parts.Description>No border</parts.Description>
            </parts.Header>
            <parts.Content className="-mb-(--card-spacing) px-0">
              To the edges
            </parts.Content>
            <parts.Footer className="flex-col gap-2">
              <Button size="sm">One</Button>
              <Button size="sm">Two</Button>
            </parts.Footer>
          </parts.Root>
          <parts.Root className="relative pt-0">
            <img alt="" src={image} className="w-full" />
            <parts.Header>
              <parts.Title>Under an image</parts.Title>
            </parts.Header>
            <parts.Footer>
              <Button size="sm">Open</Button>
            </parts.Footer>
          </parts.Root>
          <parts.Root>
            <img alt="" src={image} className="w-full" />
            <parts.Content>Image first</parts.Content>
            <img alt="" src={image} className="w-full" />
          </parts.Root>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    // The root's classes for a CardLink are the one thing added, and they act
    // only when there is one (the snapshot above).
    const attributes = (root: HTMLElement) =>
      [...root.querySelectorAll("[data-slot]")].map((part) =>
        [...part.attributes].map(
          ({ name, value }) =>
            `${name}=${value
              .split(" ")
              .filter((word) => !word.includes("card-link"))
              .join(" ")}`
        )
      )
    await expect(attributes(ours)).toEqual(attributes(theirs))
  },
}

const reference = {
  "ring-40": "ring-1 ring-destructive/40",
  "ring-50": "ring-1 ring-destructive/50",
  "muted-reference": "bg-muted/50",
  "ring-brand": "ring-1 ring-brand",
}

/**
 * In every style, `destructive` recolours the ring and the title and `muted`
 * the background, `default` is upstream's, and the caller's classes win.
 */
export const CardVariantsInEveryStyle: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      {Object.entries(reference).map(([id, className]) => (
        <div key={id} data-testid={id} className={className} />
      ))}
      <UpstreamCard data-testid="replica">
        <UpstreamCardHeader>
          <UpstreamCardTitle data-testid="replica-title">
            replica
          </UpstreamCardTitle>
        </UpstreamCardHeader>
      </UpstreamCard>
      {(["default", "destructive", "muted"] as const).map((variant) => (
        <Card key={variant} variant={variant} data-testid={variant}>
          <CardHeader>
            <CardTitle data-testid={`${variant}-title`}>{variant}</CardTitle>
          </CardHeader>
        </Card>
      ))}
      <Card variant="destructive" data-testid="caller" className="ring-brand">
        <CardHeader>
          <CardTitle data-testid="caller-title" className="text-foreground">
            caller
          </CardTitle>
        </CardHeader>
      </Card>
      <Card
        variant="destructive"
        data-testid="caller-dark"
        className="dark:ring-brand"
      >
        caller
      </Card>
      <Card variant="muted" data-testid="caller-muted" className="bg-card">
        caller
      </Card>
    </div>
  ),
  play: async ({ canvas }) => {
    const style = (id: string) => getComputedStyle(canvas.getByTestId(id))
    const ring = (id: string) => style(id).getPropertyValue("--tw-ring-color")
    const look = (id: string) => ({
      ring: ring(id),
      shadow: style(id).boxShadow,
      background: style(id).backgroundColor,
      padding: style(id).padding,
      position: style(id).position,
    })
    const title = (id: string) => style(`${id}-title`).color
    // Luma and rhea have a dark ring of their own, and so have we there.
    const dark = document.documentElement.classList.contains("dark")
    const own = dark && ["luma", "rhea"].includes(__ATHENE_STYLE__)

    await expect(look("default")).toEqual(look("replica"))
    await expect(title("default")).toBe(title("replica"))
    await expect(ring("destructive")).toBe(ring(own ? "ring-50" : "ring-40"))
    await expect(ring("destructive")).not.toBe(ring("replica"))
    await expect(title("destructive")).not.toBe(title("replica"))
    await expect(look("muted")).toEqual({
      ...look("replica"),
      background: look("muted-reference").background,
    })
    await expect(title("muted")).toBe(title("replica"))
    await expect(style("muted").backgroundColor).not.toBe(
      style("replica").backgroundColor
    )
    await expect(title("caller")).toBe(title("replica"))
    // A dark ring of ours takes a `dark:` class to override, as upstream's does.
    await expect(ring("ring-brand")).not.toBe(ring("destructive"))
    await expect(ring("caller")).toBe(ring(own ? "destructive" : "ring-brand"))
    await expect(ring("caller-dark")).toBe(
      ring(dark ? "ring-brand" : "destructive")
    )
    await expect(style("caller-muted").backgroundColor).toBe(
      style("replica").backgroundColor
    )
  },
}

export const CardVariantsInEveryStyleDark = inDark(CardVariantsInEveryStyle)

/**
 * In every style, the classes a `CardLink` brings lose to the caller's, on the
 * card, on the controls in it and on the link.
 */
export const CardLinkInEveryStyle: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      <Card data-testid="plain">
        <CardContent>
          <Button size="sm">plain</Button>
        </CardContent>
      </Card>
      <Card data-testid="linked">
        <CardContent>
          <CardLink href="#linked">linked</CardLink>
          <Button size="sm">raised</Button>
          <Button size="sm" className="static z-5">
            mine
          </Button>
        </CardContent>
      </Card>
      <Card data-testid="caller" className="static">
        <CardContent>
          <CardLink href="#caller" className="no-underline after:hidden">
            caller
          </CardLink>
        </CardContent>
      </Card>
    </div>
  ),
  beforeEach: () => releasePointer,
  play: async ({ canvas }) => {
    const button = (name: string) => {
      const { position, zIndex } = getComputedStyle(
        canvas.getByRole("button", { name })
      )
      return [position, zIndex]
    }
    await expect(getComputedStyle(canvas.getByTestId("plain")).position).toBe(
      "static"
    )
    await expect(getComputedStyle(canvas.getByTestId("linked")).position).toBe(
      "relative"
    )
    await expect(getComputedStyle(canvas.getByTestId("caller")).position).toBe(
      "static"
    )
    await expect(button("plain")[1]).toBe("auto")
    await expect(button("raised")).toEqual(["relative", "1"])
    await expect(button("mine")).toEqual(["static", "5"])
    for (const [name, decoration] of [
      ["linked", "underline"],
      ["caller", "none"],
    ] as const) {
      const link = canvas.getByRole("link", { name })
      if (await parkPointer(link)) {
        await expect(link.matches(":hover")).toBe(true)
        await expect(getComputedStyle(link).textDecorationLine).toBe(decoration)
      }
    }
  },
}
