import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import type * as React from "react"
import { expect, userEvent } from "storybook/test"

import {
  Marker,
  MarkerContent,
  MarkerIcon,
} from "@athene-x/ui/components/marker"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Marker",
  component: Marker,
} satisfies Meta<typeof Marker>

export default meta
type Story = StoryObj<typeof meta>

const Glyph = () => (
  <IconPlaceholder
    lucide="SearchIcon"
    tabler="IconSearch"
    hugeicons="SearchIcon"
    phosphor="MagnifyingGlassIcon"
    remixicon="RiSearchLine"
  />
)

export const Timeline: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      <Marker>
        <MarkerIcon>
          <Glyph />
        </MarkerIcon>
        <MarkerContent render={<time dateTime="2026-11-30" />}>
          November 30, 2026
        </MarkerContent>
      </Marker>
      <Marker>
        <MarkerContent>
          CustomerNotificationPreferencesWithoutSpaces
        </MarkerContent>
      </Marker>
      <Marker variant="separator">
        <MarkerContent>Yesterday</MarkerContent>
      </Marker>
      <Marker variant="border">
        <MarkerContent>
          <a href="#older">View older messages</a>
        </MarkerContent>
      </Marker>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const day = canvas.getByText("November 30, 2026")
    await expect(day.tagName).toBe("TIME")
    await expect(day).toHaveAttribute("datetime", "2026-11-30")
    await expect(day).toHaveAttribute("data-slot", "marker-content")
    const marker = day.closest('[data-slot="marker"]')!
    await expect(
      marker.querySelector('[data-slot="marker-icon"]')
    ).toHaveAttribute("aria-hidden", "true")
    await expect(marker).not.toHaveAttribute("data-size")
    const long = canvas.getByText(/WithoutSpaces/)
    await expect(long.scrollWidth).toBeLessThanOrEqual(long.clientWidth)
    const separator = canvas
      .getByText("Yesterday")
      .closest('[data-slot="marker"]')!
    await expect(getComputedStyle(separator, "::before").height).toBe("1px")
    await userEvent.tab()
    await expect(
      canvas.getByRole("link", { name: "View older messages" })
    ).toHaveFocus()
  }),
}

export const AsLink: Story = {
  render: () => (
    <div className="grid w-64 gap-2">
      <Marker
        variant="separator"
        render={
          // oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/control-has-associated-label
          <a href="#older" className="text-foreground" />
        }
      >
        <MarkerContent>Load older messages</MarkerContent>
      </Marker>
      <Marker>
        <MarkerContent className="font-medium">Today</MarkerContent>
      </Marker>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Load older messages" })
    await expect(link).toHaveAttribute("data-slot", "marker")
    await expect(link).toHaveAttribute("data-variant", "separator")
    await expect(link).toHaveClass("text-foreground", "min-h-4")
    await userEvent.tab()
    await expect(link).toHaveFocus()

    const today = canvas.getByText("Today")
    const marker = today.closest('[data-slot="marker"]')!
    await expect(today).toHaveAttribute("data-slot", "marker-content")
    await expect(today).toHaveClass("font-medium")
    await expect(marker.tagName).toBe("DIV")
    await expect(marker).toHaveAttribute("data-variant", "default")
    await expect(getComputedStyle(marker, "::before").content).toBe("none")
  }),
}

// The render element's own props win over the part's, and classes merge.
export const ContentRender: Story = {
  render: () => (
    <Marker>
      <MarkerContent
        title="from the part"
        className="font-medium"
        render={
          <time dateTime="2026-12-13" title="from render" className="italic" />
        }
      >
        Today
      </MarkerContent>
    </Marker>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const today = canvas.getByText("Today")
    await expect(today.tagName).toBe("TIME")
    await expect(today).toHaveAttribute("title", "from render")
    await expect(today).toHaveAttribute("datetime", "2026-12-13")
    await expect(today).toHaveClass("font-medium", "italic", "min-w-0")
    await expect(today).not.toHaveAttribute("render")
  }),
}

export const Matrix: Story = {
  render: () => (
    <div className="grid w-64 gap-3">
      {(["default", "separator", "border"] as const).map((variant) => (
        <Marker key={variant} variant={variant}>
          <MarkerIcon>
            <Glyph />
          </MarkerIcon>
          <MarkerContent render={<time dateTime="2026-12-13" />}>
            {variant}
          </MarkerContent>
        </Marker>
      ))}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// upstream-replica: marker markerVariants Marker MarkerIcon MarkerContent
const upstreamMarkerVariants = cva(
  "cn-marker group/marker relative flex w-full items-center",
  {
    variants: {
      variant: {
        default: "cn-marker-variant-default",
        separator: "cn-marker-variant-separator",
        border: "cn-marker-variant-border",
      },
    },
  }
)

function UpstreamMarker({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"div"> &
  VariantProps<typeof upstreamMarkerVariants>) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(upstreamMarkerVariants({ variant, className })),
      },
      props
    ),
    render,
    state: {
      slot: "marker",
      variant,
    },
  })
}

function UpstreamMarkerIcon({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="marker-icon"
      aria-hidden="true"
      className={cn("cn-marker-icon shrink-0", className)}
      {...props}
    />
  )
}

function UpstreamMarkerContent({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="marker-content"
      className={cn("cn-marker-content min-w-0 wrap-break-word", className)}
      {...props}
    />
  )
}
// end upstream-replica

/** With upstream's props only, the DOM and look are upstream's. */
export const MarkerMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(
        [
          ["ours", Marker, MarkerIcon, MarkerContent],
          ["theirs", UpstreamMarker, UpstreamMarkerIcon, UpstreamMarkerContent],
        ] as const
      ).map(([id, Root, Icon, Content]) => (
        <div key={id} data-testid={id} className="grid w-64 gap-2">
          {(["default", "separator", "border"] as const).map((variant) => (
            <Root key={variant} variant={variant}>
              <Icon>
                <Glyph />
              </Icon>
              <Content>
                {variant} <a href="#more">more</a>
              </Content>
            </Root>
          ))}
          <Root
            render={
              // oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/control-has-associated-label
              <a href="#older" />
            }
          >
            <Content>Older</Content>
          </Root>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    const attributes = (root: HTMLElement) =>
      [...root.querySelectorAll("[data-slot]")].map((part) =>
        [...part.attributes].map(({ name, value }) => `${name}=${value}`)
      )
    await expect(attributes(ours)).toEqual(attributes(theirs))
  },
}
