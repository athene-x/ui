import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import type * as React from "react"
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
import { Separator } from "@athene-x/ui/components/separator"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Item",
  component: Item,
} satisfies Meta<typeof Item>

export default meta
type Story = StoryObj<typeof meta>

const Info = () => (
  <IconPlaceholder
    lucide="InfoIcon"
    tabler="IconInfoCircle"
    hugeicons="InformationCircleIcon"
    phosphor="InfoIcon"
    remixicon="RiInformationLine"
  />
)

const image =
  "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="

// Upstream's ItemGroup is a `div role="list"` whose Items are no list items, so
// a group on screen is a `ul` of `li` here, with a decorative `li` between.
export const ListWithActions: Story = {
  render: function Example() {
    const [subscribed, setSubscribed] = useState(false)
    return (
      <ItemGroup
        aria-label="Notifications"
        className="max-w-lg"
        render={<ul />}
      >
        <Item render={<li />} variant="outline">
          <ItemMedia variant="icon" aria-hidden="true">
            <Info />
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
        <ItemSeparator decorative render={<li />} />
        <Item render={<li />} size="sm">
          <ItemContent>
            <ItemTitle>Security alerts</ItemTitle>
          </ItemContent>
        </Item>
      </ItemGroup>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const list = canvas.getByRole("list", { name: "Notifications" })
    await expect(list.tagName).toBe("UL")
    await expect(list).toHaveAttribute("data-slot", "item-group")
    await expect(within(list).getAllByRole("listitem")).toHaveLength(2)
    const line = list.querySelector("[data-slot=item-separator]")!
    await expect(line.tagName).toBe("LI")
    await expect(line).toHaveAttribute("aria-hidden", "true")
    await expect(line).not.toHaveAttribute("role")
    const action = within(list).getByRole("button", { name: "Subscribe" })
    await userEvent.tab()
    await expect(action).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(action).toHaveAttribute("aria-pressed", "true")
  }),
}

/** `decorative` hides the line; without it, it is upstream's separator. */
export const DecorativeSeparator: Story = {
  render: () => (
    // Upstream's group fails axe (`aria-required-children`) with or without a
    // separator, so the two are compared hidden.
    <div aria-hidden="true">
      <ItemGroup>
        <ItemSeparator data-testid="upstream" />
        <ItemSeparator data-testid="decorative" decorative />
      </ItemGroup>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const upstream = canvas.getByTestId("upstream")
    await expect(upstream).toHaveAttribute("role", "separator")
    await expect(upstream).toHaveAttribute("aria-orientation", "horizontal")
    await expect(upstream).not.toHaveAttribute("aria-hidden")
    const decorative = canvas.getByTestId("decorative")
    await expect(decorative).not.toHaveAttribute("role")
    await expect(decorative).not.toHaveAttribute("aria-orientation")
    await expect(decorative).toHaveAttribute("aria-hidden", "true")
    await expect(decorative).toHaveAttribute("data-slot", "item-separator")
  }),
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
              <img src={image} alt="" />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>รายละเอียด</ItemTitle>
              <ItemDescription className="wrap-anywhere">
                CustomerNotificationPreferencesWithoutSpaces
              </ItemDescription>
            </ItemContent>
          </a>
        }
      />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: /รายละเอียด/ })
    await userEvent.tab()
    await expect(link).toHaveFocus()
    await expect(link).toHaveAttribute("href", "#รายละเอียด")
    await expect(getComputedStyle(link).padding).toBe("8px 10px")
    const media = link.querySelector("[data-slot=item-media]")!
    await expect(getComputedStyle(media).width).toBe("24px")
    await expect(getComputedStyle(media.querySelector("img")!).objectFit).toBe(
      "cover"
    )
    await expect(link.scrollWidth).toBe(link.clientWidth)
  }),
}

export const ButtonItems: Story = {
  render: function Example() {
    const [picked, setPicked] = useState("")
    return (
      <div className="grid w-72 gap-2">
        <Item
          variant="outline"
          size="sm"
          render={
            // The composed parts supply the button's accessible text.
            // oxlint-disable-next-line jsx-a11y/control-has-associated-label
            <button type="button" onClick={() => setPicked("Team")} />
          }
        >
          <ItemHeader>Plan</ItemHeader>
          <ItemContent>
            <ItemTitle>Team</ItemTitle>
            <ItemDescription>Up to 10 members.</ItemDescription>
          </ItemContent>
          <ItemFooter>990 per month</ItemFooter>
        </Item>
        <Item
          variant="outline"
          size="sm"
          render={
            // oxlint-disable-next-line jsx-a11y/control-has-associated-label
            <button
              type="button"
              disabled
              onClick={() => setPicked("Enterprise")}
            />
          }
        >
          <ItemContent>
            <ItemTitle>Enterprise</ItemTitle>
          </ItemContent>
        </Item>
        <output>{picked}</output>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const team = canvas.getByRole("button", { name: /Team/ })
    await expect(team).toHaveAttribute("data-slot", "item")
    await expect(team).toHaveAttribute("data-variant", "outline")
    await expect(team).toHaveAttribute("data-size", "sm")
    const header = canvas.getByText("Plan")
    const footer = canvas.getByText("990 per month")
    await expect(header).toHaveAttribute("data-slot", "item-header")
    await expect(footer).toHaveAttribute("data-slot", "item-footer")
    // Header and footer each take a full row around the content.
    await expect(header.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      canvas.getByText("Team").getBoundingClientRect().top
    )
    await expect(footer.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      canvas.getByText("Up to 10 members.").getBoundingClientRect().bottom
    )
    const enterprise = canvas.getByRole("button", { name: "Enterprise" })
    await expect(enterprise).toBeDisabled()
    await userEvent.tab()
    await expect(team).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByRole("status")).toHaveTextContent("Team")
    await userEvent.tab()
    await expect(enterprise).not.toHaveFocus()
  }),
}

// The render element's own props win over the part's, and classes merge.
export const RenderEveryPart: Story = {
  render: () => (
    <ItemGroup
      aria-label="from the part"
      render={<ul aria-label="Files" className="mt-2" />}
    >
      <Item render={<li />}>
        <ItemHeader render={<header />}>Header</ItemHeader>
        <ItemMedia variant="icon" render={<figure />}>
          <Info />
        </ItemMedia>
        <ItemContent render={<section aria-label="Body" />}>
          <ItemTitle
            render={<h3 className="uppercase">Every part</h3>}
            title="from the part"
          />
          <ItemDescription render={<div />}>Description</ItemDescription>
        </ItemContent>
        <ItemActions render={<nav aria-label="Actions" />}>
          <a href="#open">Open</a>
        </ItemActions>
        <ItemFooter render={<footer />}>Footer</ItemFooter>
      </Item>
    </ItemGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const list = canvas.getByRole("list", { name: "Files" })
    await expect(list.tagName).toBe("UL")
    await expect(list).toHaveClass("mt-2", "flex")
    await expect(list).not.toHaveAttribute("render")
    for (const [name, tag] of [
      ["item-header", "HEADER"],
      ["item-media", "FIGURE"],
      ["item-content", "SECTION"],
      ["item-title", "H3"],
      ["item-description", "DIV"],
      ["item-actions", "NAV"],
      ["item-footer", "FOOTER"],
    ] as const) {
      const part = canvasElement.querySelector(`[data-slot=${name}]`)!
      await expect(part.tagName).toBe(tag)
      await expect(part).not.toHaveAttribute("render")
    }
    await expect(
      canvasElement.querySelector("[data-slot=item-media]")
    ).toHaveAttribute("data-variant", "icon")
    const title = canvas.getByRole("heading", { level: 3 })
    await expect(title).toHaveAttribute("title", "from the part")
    await expect(getComputedStyle(title).textTransform).toBe("uppercase")
  }),
}

export const Matrix: Story = {
  render: () => (
    <ItemGroup render={<ul />} className="w-80">
      {(["default", "outline", "muted"] as const).map((variant) =>
        (["default", "sm", "xs"] as const).map((size) => (
          <Item
            key={`${variant}-${size}`}
            variant={variant}
            size={size}
            render={<li />}
          >
            <ItemMedia variant="icon">
              <Info />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>
                {variant} {size}
              </ItemTitle>
            </ItemContent>
            <ItemActions>
              <Button size="xs" variant="outline">
                Open
              </Button>
            </ItemActions>
          </Item>
        ))
      )}
    </ItemGroup>
  ),
}

export const MatrixDark = inDark(Matrix)

// upstream-replica: item ItemGroup ItemSeparator itemVariants Item itemMediaVariants ItemMedia ItemContent ItemTitle ItemDescription ItemActions ItemHeader ItemFooter
function UpstreamItemGroup({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      role="list"
      data-slot="item-group"
      className={cn(
        "cn-item-group group/item-group flex w-full flex-col",
        className
      )}
      {...props}
    />
  )
}

function UpstreamItemSeparator({
  className,
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="item-separator"
      orientation="horizontal"
      className={cn("cn-item-separator", className)}
      {...props}
    />
  )
}

const upstreamItemVariants = cva(
  "cn-item group/item flex w-full flex-wrap items-center transition-colors duration-100 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [a]:transition-colors",
  {
    variants: {
      variant: {
        default: "cn-item-variant-default",
        outline: "cn-item-variant-outline",
        muted: "cn-item-variant-muted",
      },
      size: {
        default: "cn-item-size-default",
        sm: "cn-item-size-sm",
        xs: "cn-item-size-xs",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function UpstreamItem({
  className,
  variant = "default",
  size = "default",
  render,
  ...props
}: useRender.ComponentProps<"div"> &
  VariantProps<typeof upstreamItemVariants>) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(upstreamItemVariants({ variant, size, className })),
      },
      props
    ),
    render,
    state: {
      slot: "item",
      variant,
      size,
    },
  })
}

const upstreamItemMediaVariants = cva(
  "cn-item-media flex shrink-0 items-center justify-center [&_svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "cn-item-media-variant-default",
        icon: "cn-item-media-variant-icon",
        image: "cn-item-media-variant-image",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function UpstreamItemMedia({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof upstreamItemMediaVariants>) {
  return (
    <div
      data-slot="item-media"
      data-variant={variant}
      className={cn(upstreamItemMediaVariants({ variant, className }))}
      {...props}
    />
  )
}

function UpstreamItemContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-content"
      className={cn(
        "cn-item-content flex flex-1 flex-col [&+[data-slot=item-content]]:flex-none",
        className
      )}
      {...props}
    />
  )
}

function UpstreamItemTitle({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-title"
      className={cn(
        "cn-item-title line-clamp-1 flex w-fit items-center",
        className
      )}
      {...props}
    />
  )
}

function UpstreamItemDescription({
  className,
  ...props
}: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="item-description"
      className={cn(
        "cn-item-description line-clamp-2 font-normal [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className
      )}
      {...props}
    />
  )
}

function UpstreamItemActions({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-actions"
      className={cn("cn-item-actions flex items-center", className)}
      {...props}
    />
  )
}

function UpstreamItemHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-header"
      className={cn(
        "cn-item-header flex basis-full items-center justify-between",
        className
      )}
      {...props}
    />
  )
}

function UpstreamItemFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-footer"
      className={cn(
        "cn-item-footer flex basis-full items-center justify-between",
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

const THEIRS = {
  Group: UpstreamItemGroup,
  Separator: UpstreamItemSeparator,
  Root: UpstreamItem,
  Media: UpstreamItemMedia,
  Content: UpstreamItemContent,
  Title: UpstreamItemTitle,
  Description: UpstreamItemDescription,
  Actions: UpstreamItemActions,
  Header: UpstreamItemHeader,
  Footer: UpstreamItemFooter,
}
const OURS: typeof THEIRS = {
  Group: ItemGroup,
  Separator: ItemSeparator,
  Root: Item,
  Media: ItemMedia,
  Content: ItemContent,
  Title: ItemTitle,
  Description: ItemDescription,
  Actions: ItemActions,
  Header: ItemHeader,
  Footer: ItemFooter,
}

/**
 * With upstream's props only, the DOM and look are upstream's. Item has no
 * upstream example, so this covers every part, variant and size.
 */
export const ItemMatchesUpstream: Story = {
  render: () => (
    <div className="flex gap-4">
      {[OURS, THEIRS].map((parts, index) => (
        <div key={index} data-testid={index ? "theirs" : "ours"}>
          <div className="grid w-64 gap-2">
            {([undefined, "default", "outline", "muted"] as const).map(
              (variant) =>
                ([undefined, "default", "sm", "xs"] as const).map((size) => (
                  <parts.Root
                    key={`${variant}-${size}`}
                    variant={variant}
                    size={size}
                  >
                    <parts.Header>Header</parts.Header>
                    <parts.Media variant="icon">
                      <Info />
                    </parts.Media>
                    <parts.Content>
                      <parts.Title>Title</parts.Title>
                      <parts.Description>
                        With <a href="#link">a link</a>.
                      </parts.Description>
                    </parts.Content>
                    <parts.Content>Second</parts.Content>
                    <parts.Actions>
                      <Button size="xs" variant="outline">
                        Act
                      </Button>
                    </parts.Actions>
                    <parts.Footer>Footer</parts.Footer>
                  </parts.Root>
                ))
            )}
            {([undefined, "default", "image"] as const).map((variant) =>
              (["default", "sm", "xs"] as const).map((size) => (
                <parts.Root key={`${variant}-${size}`} size={size}>
                  <parts.Media variant={variant}>
                    <img src={image} alt="" />
                  </parts.Media>
                  <parts.Content>
                    <parts.Title>Media only</parts.Title>
                  </parts.Content>
                </parts.Root>
              ))
            )}
            <parts.Root render={<a href="#whole">A link item</a>} />
          </div>
          {/* Upstream's group fails axe's `aria-required-children`, so it is
              compared unseen by it (`hidden` would lose the boxes). */}
          <div aria-hidden="true" inert className="grid w-64 gap-2">
            {(["default", "sm", "xs"] as const).map((size) => (
              <parts.Group key={size}>
                <parts.Root size={size}>
                  <parts.Content>One</parts.Content>
                </parts.Root>
                <parts.Separator />
                <parts.Root size={size}>
                  <parts.Content>Two</parts.Content>
                </parts.Root>
              </parts.Group>
            ))}
          </div>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    const attributes = (root: HTMLElement) =>
      [...root.querySelectorAll("*")].map((part) =>
        [...part.attributes].map(({ name, value }) => `${name}=${value}`)
      )
    await expect(attributes(ours)).toEqual(attributes(theirs))
  },
}
