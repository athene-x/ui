import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { expect, fn, waitFor } from "storybook/test"

import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@athene-x/ui/components/avatar"
import { Button } from "@athene-x/ui/components/button"
import { Card, CardFooter } from "@athene-x/ui/components/card"
import { Empty, EmptyHeader, EmptyMedia } from "@athene-x/ui/components/empty"
import {
  Item,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@athene-x/ui/components/item"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

import { expectSameSnapshot, referencePlay, snapshot } from "../internal/story"

// Every story here is dark: upstream's fallback and group count fail
// color-contrast in the light theme (AvatarLight's axe exception in
// src/examples) and pass in the dark one. So there is no light Matrix.
const meta = {
  title: "Components/Avatar",
  component: Avatar,
  globals: { theme: "dark" },
} satisfies Meta<typeof Avatar>

export default meta
type Story = StoryObj<typeof meta>

const picture =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20'%3E%3Crect width='20' height='20' fill='teal'/%3E%3C/svg%3E"

export const Image: Story = {
  render: () => (
    <Avatar label="Jane Cooper">
      <AvatarImage src={picture} alt="" keepMounted />
      <AvatarFallback>JC</AvatarFallback>
    </Avatar>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const avatar = canvas.getByRole("img", { name: "Jane Cooper" })
    const image = avatar.querySelector("img")!
    await waitFor(() => expect(image.naturalWidth).toBe(20))
    await waitFor(() => expect(canvas.queryByText("JC")).toBeNull())
    await expect(getComputedStyle(image).objectFit).toBe("cover")
  }),
}

const onStatus = fn()

export const BrokenImage: Story = {
  beforeEach: () => onStatus.mockClear(),
  render: () => (
    <Avatar label="Jane Cooper, pending">
      <AvatarImage
        src="data:image/png,invalid"
        alt=""
        onLoadingStatusChange={onStatus}
      />
      <AvatarFallback>JC</AvatarFallback>
      <AvatarBadge variant="warning" />
      <AvatarBadge data-testid="hidden" aria-hidden="true" />
    </Avatar>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const avatar = canvas.getByRole("img", { name: "Jane Cooper, pending" })
    await waitFor(() => expect(onStatus).toHaveBeenCalledWith("error"))
    await expect(canvas.getByText("JC")).toBeVisible()
    // The badge is left to the caller: we add no aria-hidden.
    await expect(
      avatar.querySelector("[data-slot=avatar-badge]")
    ).not.toHaveAttribute("aria-hidden")
    await expect(canvas.getByTestId("hidden")).toHaveAttribute(
      "aria-hidden",
      "true"
    )
  }),
}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Avatar key={size} size={size} label={size}>
          <AvatarFallback>PC</AvatarFallback>
        </Avatar>
      ))}
      <Avatar label="hidden" decorative>
        <AvatarFallback>PC</AvatarFallback>
      </Avatar>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    // The three labelled avatars are images; the decorative one is not.
    await expect(canvas.getAllByRole("img")).toHaveLength(3)
    await expect(canvas.queryByRole("img", { name: "hidden" })).toBeNull()
    const avatars = [...canvasElement.querySelectorAll("[data-slot=avatar]")]
    await expect(avatars[3]).toHaveAttribute("aria-hidden", "true")
    await expect(avatars[0]).not.toHaveAttribute("aria-hidden")
  }),
}

export const Group: Story = {
  render: () => (
    <AvatarGroup label="ทีมบริการลูกค้า">
      <Avatar label="ปิยะ">
        <AvatarFallback>ป</AvatarFallback>
      </Avatar>
      <Avatar label="ดาว">
        <AvatarFallback>ด</AvatarFallback>
      </Avatar>
      <AvatarGroupCount>
        <span aria-hidden="true">+2</span>
        <span className="sr-only">สมาชิกอีก 2 คน</span>
      </AvatarGroupCount>
    </AvatarGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "ทีมบริการลูกค้า" })
    await expect(group).toHaveAttribute("data-slot", "avatar-group")
    canvas.getByRole("img", { name: "ปิยะ" })
    canvas.getByRole("img", { name: "ดาว" })
    await expect(group).toHaveTextContent("สมาชิกอีก 2 คน")
  }),
}

export const DecorativeBesideName: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <span className="inline-flex items-center gap-2">
        <Avatar label="Jane Cooper" decorative>
          <AvatarFallback>JC</AvatarFallback>
        </Avatar>
        Jane Cooper
      </span>
      <AvatarGroup>
        <Avatar label="Wade Warren">
          <AvatarFallback>WW</AvatarFallback>
        </Avatar>
        <AvatarGroupCount>
          <span aria-hidden="true">+3</span>
          <span className="sr-only">3 more members</span>
        </AvatarGroupCount>
      </AvatarGroup>
      <AvatarGroup label="Team">
        <Avatar label="Jenny Wilson" decorative>
          <AvatarFallback>JW</AvatarFallback>
        </Avatar>
      </AvatarGroup>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    // `decorative` wins over `label`, so the name isn't announced twice.
    const decorative = canvasElement.querySelector("[data-slot=avatar]")!
    await expect(decorative).toHaveAttribute("aria-hidden", "true")
    await expect(decorative).not.toHaveAttribute("role")
    await expect(decorative).not.toHaveAttribute("aria-label")
    await expect(canvas.getAllByRole("img")).toHaveLength(1)

    // Only the labelled group is exposed as a group.
    await expect(canvas.getAllByRole("group")).toEqual([
      canvas.getByRole("group", { name: "Team" }),
    ])
    const count = canvasElement.querySelector("[data-slot=avatar-group-count]")!
    await expect(count).toHaveTextContent("3 more members")
  }),
}

// Without the props nothing is added; a caller's own attributes win over
// `label`, and `decorative` wins over theirs.
export const Labels: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Avatar data-testid="plain">
        <AvatarFallback>AB</AvatarFallback>
      </Avatar>
      <Avatar data-testid="labelled" label="Labelled">
        <AvatarFallback>IJ</AvatarFallback>
      </Avatar>
      <Avatar label="From label" aria-label="From caller">
        <AvatarFallback>CD</AvatarFallback>
      </Avatar>
      <Avatar data-testid="hidden" decorative aria-hidden={false}>
        <AvatarFallback>EF</AvatarFallback>
      </Avatar>
      <AvatarGroup label="From label" aria-label="Group from caller">
        <Avatar>
          <AvatarFallback>GH</AvatarFallback>
        </Avatar>
      </AvatarGroup>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const plain = canvas.getByTestId("plain")
    const labelled = canvas.getByTestId("labelled")
    for (const name of ["role", "aria-label"]) {
      await expect(plain).not.toHaveAttribute(name)
      await expect(labelled).toHaveAttribute(name)
    }
    await expect(plain).not.toHaveAttribute("aria-hidden")
    canvas.getByRole("img", { name: "From caller" })
    canvas.getByRole("group", { name: "Group from caller" })
    await expect(canvas.getByTestId("hidden")).toHaveAttribute(
      "aria-hidden",
      "true"
    )
  }),
}

const Check = () => (
  <IconPlaceholder
    lucide="CheckIcon"
    tabler="IconCheck"
    hugeicons="Tick02Icon"
    phosphor="CheckIcon"
    remixicon="RiCheckLine"
  />
)

const matrix: Story = {
  render: () => (
    <div className="grid justify-items-start gap-3">
      {([undefined, "brand", "success", "warning"] as const).map((variant) => (
        <div key={variant ?? "default"} className="flex items-center gap-2">
          {(["sm", "default", "lg"] as const).map((size) => (
            <Avatar
              key={size}
              size={size}
              label={`${variant ?? "default"} ${size}`}
            >
              <AvatarFallback>CN</AvatarFallback>
              <AvatarBadge variant={variant}>
                <Check />
              </AvatarBadge>
            </Avatar>
          ))}
        </div>
      ))}
      <AvatarGroup label="Team">
        <Avatar decorative>
          <AvatarFallback>CN</AvatarFallback>
        </Avatar>
        <AvatarGroupCount>+3</AvatarGroupCount>
      </AvatarGroup>
    </div>
  ),
}

export const MatrixDark = matrix

// upstream-replica: avatar Avatar AvatarImage AvatarFallback AvatarBadge AvatarGroup AvatarGroupCount
function UpstreamAvatar({
  className,
  size = "default",
  ...props
}: AvatarPrimitive.Root.Props & {
  size?: "default" | "sm" | "lg"
}) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-size={size}
      className={cn(
        "cn-avatar group/avatar relative flex shrink-0 select-none after:absolute after:inset-0 after:border after:border-border after:mix-blend-darken dark:after:mix-blend-lighten",
        className
      )}
      {...props}
    />
  )
}

function UpstreamAvatarImage({
  className,
  ...props
}: AvatarPrimitive.Image.Props) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn(
        "cn-avatar-image aspect-square size-full object-cover",
        className
      )}
      {...props}
    />
  )
}

function UpstreamAvatarFallback({
  className,
  ...props
}: AvatarPrimitive.Fallback.Props) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        "cn-avatar-fallback flex size-full items-center justify-center text-sm group-data-[size=sm]/avatar:text-xs",
        className
      )}
      {...props}
    />
  )
}

function UpstreamAvatarBadge({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="avatar-badge"
      className={cn(
        "cn-avatar-badge absolute right-0 bottom-0 z-10 inline-flex items-center justify-center rounded-full bg-blend-color ring-2 select-none",
        "group-data-[size=sm]/avatar:size-2 group-data-[size=sm]/avatar:[&>svg]:hidden",
        "group-data-[size=default]/avatar:size-2.5 group-data-[size=default]/avatar:[&>svg]:size-2",
        "group-data-[size=lg]/avatar:size-3 group-data-[size=lg]/avatar:[&>svg]:size-2",
        className
      )}
      {...props}
    />
  )
}

function UpstreamAvatarGroup({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group"
      className={cn(
        "cn-avatar-group group/avatar-group flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background",
        className
      )}
      {...props}
    />
  )
}

function UpstreamAvatarGroupCount({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group-count"
      className={cn(
        "cn-avatar-group-count relative flex shrink-0 items-center justify-center ring-2 ring-background",
        "",
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

const OURS = {
  Root: Avatar,
  Image: AvatarImage,
  Fallback: AvatarFallback,
  Badge: AvatarBadge,
  Group: AvatarGroup,
  Count: AvatarGroupCount,
}

const THEIRS: typeof OURS = {
  Root: UpstreamAvatar,
  Image: UpstreamAvatarImage,
  Fallback: UpstreamAvatarFallback,
  Badge: UpstreamAvatarBadge,
  Group: UpstreamAvatarGroup,
  Count: UpstreamAvatarGroupCount,
}

function Placements({ parts: P }: { parts: typeof OURS }) {
  const sizes = ["sm", "default", "lg"] as const
  return (
    <>
      {sizes.map((size) => (
        <div key={size} className="flex items-center gap-2">
          <P.Root size={size}>
            <P.Image src={picture} alt="" />
            <P.Fallback>CN</P.Fallback>
          </P.Root>
          <P.Root size={size}>
            <P.Fallback>CN</P.Fallback>
            <P.Badge />
          </P.Root>
          <P.Root size={size}>
            <P.Fallback>PP</P.Fallback>
            <P.Badge>
              <Check />
            </P.Badge>
          </P.Root>
          <P.Group>
            <P.Root size={size}>
              <P.Fallback>CN</P.Fallback>
            </P.Root>
            <P.Root size={size}>
              <P.Fallback>LR</P.Fallback>
            </P.Root>
            <P.Count>+3</P.Count>
          </P.Group>
          <P.Group>
            <P.Root size={size}>
              <P.Fallback>CN</P.Fallback>
            </P.Root>
            <P.Count>
              <Check />
            </P.Count>
          </P.Group>
        </div>
      ))}
      {/* The empty, card, dropdown menu and sidebar examples. */}
      <Empty className="w-full flex-none border">
        <EmptyHeader>
          <EmptyMedia>
            <P.Group>
              {["CN", "LR", "ER"].map((initials) => (
                <P.Root key={initials} size="lg">
                  <P.Image src={picture} alt="" className="grayscale" />
                  <P.Fallback>{initials}</P.Fallback>
                </P.Root>
              ))}
              <P.Count>
                <Check />
              </P.Count>
            </P.Group>
          </EmptyMedia>
        </EmptyHeader>
      </Empty>
      <Card>
        <CardFooter>
          <P.Group>
            <P.Root>
              <P.Image src={picture} alt="" />
              <P.Fallback>CN</P.Fallback>
            </P.Root>
            <P.Count>+8</P.Count>
          </P.Group>
        </CardFooter>
      </Card>
      <Button
        variant="outline"
        className="h-12 justify-start px-2 md:max-w-[200px]"
      >
        <P.Root>
          <P.Image src={picture} alt="" />
          <P.Fallback className="rounded-lg">CN</P.Fallback>
        </P.Root>
        <span className="truncate">shadcn</span>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="rounded-full"
        aria-label="CN account"
      >
        <P.Root>
          <P.Fallback>CN</P.Fallback>
        </P.Root>
      </Button>
      <Item size="xs">
        <ItemMedia>
          <P.Root>
            <P.Image src={picture} alt="" />
            <P.Fallback>CN</P.Fallback>
          </P.Root>
        </ItemMedia>
        <ItemContent>
          <ItemTitle>shadcn</ItemTitle>
        </ItemContent>
      </Item>
    </>
  )
}

/** With upstream's props only, the DOM and look are upstream's. */
export const AvatarMatchesUpstream: Story = {
  render: () => (
    // Both copies share one cell: the `sm` badge hides its svg, and a hidden
    // element's box is measured from the root, so the roots must coincide.
    <div className="grid *:col-start-1 *:row-start-1">
      <div
        data-testid="theirs"
        className="relative grid w-96 justify-items-start gap-3"
      >
        <Placements parts={THEIRS} />
      </div>
      <div
        data-testid="ours"
        className="relative grid w-96 justify-items-start gap-3"
      >
        <Placements parts={OURS} />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const ours = canvas.getByTestId("ours")
    const theirs = canvas.getByTestId("theirs")
    for (const root of [ours, theirs]) {
      await waitFor(() =>
        expect(
          root.querySelectorAll("img[data-slot=avatar-image]")
        ).toHaveLength(9)
      )
    }
    await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    const names = (root: HTMLElement) =>
      [...root.querySelectorAll("[data-slot^=avatar]")].map(
        (part) => new Set(part.getAttributeNames())
      )
    await expect(names(ours)).toEqual(names(theirs))
  },
}

const fills = {
  brand: ["bg-brand", "text-brand-foreground"],
  success: ["bg-success", "text-success-foreground"],
  warning: ["bg-warning", "text-warning-foreground"],
} as const

/**
 * In every style a `variant` paints the badge in that colour, no prop is
 * upstream's, and the caller's classes win.
 */
export const AvatarBadgeColoursInEveryStyle: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      {(["brand", "success", "warning"] as const).map((variant) => (
        <React.Fragment key={variant}>
          <span
            data-testid={`${variant}-swatch`}
            className={cn(fills[variant])}
          >
            x
          </span>
          <Avatar label={variant}>
            <AvatarFallback>CN</AvatarFallback>
            <AvatarBadge data-testid={variant} variant={variant} />
          </Avatar>
          <Avatar label={`${variant} caller`}>
            <AvatarFallback>CN</AvatarFallback>
            <AvatarBadge
              data-testid={`${variant}-caller`}
              variant={variant}
              className="bg-destructive text-foreground"
            />
          </Avatar>
        </React.Fragment>
      ))}
      <span
        data-testid="caller-swatch"
        className="bg-destructive text-foreground"
      >
        x
      </span>
      <Avatar label="plain">
        <AvatarFallback>CN</AvatarFallback>
        <AvatarBadge data-testid="plain" />
      </Avatar>
      <UpstreamAvatar>
        <UpstreamAvatarFallback>CN</UpstreamAvatarFallback>
        <UpstreamAvatarBadge data-testid="replica" />
      </UpstreamAvatar>
    </div>
  ),
  play: async ({ canvas }) => {
    const colours = (id: string) => {
      const style = getComputedStyle(canvas.getByTestId(id))
      return [style.backgroundColor, style.color]
    }
    await expect(colours("plain")).toEqual(colours("replica"))
    for (const variant of ["brand", "success", "warning"] as const) {
      await expect(colours(variant)).toEqual(colours(`${variant}-swatch`))
      await expect(colours(variant)).not.toEqual(colours("replica"))
      await expect(colours(`${variant}-caller`)).toEqual(
        colours("caller-swatch")
      )
    }
  },
}
