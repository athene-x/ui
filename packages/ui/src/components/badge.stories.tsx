import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconCircleCheck } from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { expect, userEvent, waitFor } from "storybook/test"

import { Badge, badgeVariants } from "@athene-x/ui/components/badge"

import {
  expectSameSnapshot,
  inDark,
  parkPointer,
  referencePlay,
  releasePointer,
  silenceWarnings,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Badge",
  component: Badge,
  args: { children: "Active" },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

const appearances = ["soft", "solid", "outline"] as const
const colours = ["brand", "success", "warning", "destructive"] as const

// Variants and the stories below leave out upstream's `destructive` variant
// (without `appearance`) from what is visible: its rule fails color-contrast
// in light mode, recorded as BadgeLight's axe exception in src/examples. Our
// `destructive` with an `appearance` uses our rule and is rendered.
export const Variants: Story = {
  render: () => (
    <div className="grid gap-2">
      {appearances.map((appearance) => (
        <div key={appearance} className="flex flex-wrap gap-2">
          {/* The upstream variant that matches each appearance. */}
          <Badge
            variant={
              appearance === "soft"
                ? "secondary"
                : appearance === "solid"
                  ? "default"
                  : "outline"
            }
          >
            {appearance} upstream
          </Badge>
          {colours.map((variant) => (
            <Badge key={variant} appearance={appearance} variant={variant}>
              {appearance} {variant}
            </Badge>
          ))}
        </div>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const soft = canvas.getByText("soft success")
    const solid = canvas.getByText("solid success")
    const outline = canvas.getByText("outline success")
    await expect(getComputedStyle(soft).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    )
    await expect(getComputedStyle(soft).backgroundColor).not.toBe(
      getComputedStyle(solid).backgroundColor
    )
    await expect(getComputedStyle(outline).backgroundColor).toBe(
      "rgba(0, 0, 0, 0)"
    )
    await expect(getComputedStyle(outline).borderTopColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    )
    // The upstream variants keep their own look next to ours.
    await expect(
      getComputedStyle(canvas.getByText("solid upstream")).backgroundColor
    ).not.toBe("rgba(0, 0, 0, 0)")
  }),
}

export const DarkVariants = inDark(Variants)

export const Link: Story = {
  render: () => (
    <Badge
      size="sm"
      variant="success"
      render={
        <a href="#active">
          <IconCircleCheck aria-hidden="true" />
          Active members
        </a>
      }
    />
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Active members" })
    await userEvent.tab()
    await expect(link).toHaveFocus()
    await expect(getComputedStyle(link).boxShadow).not.toBe("none")
    // `sm` is one step below upstream's 20px badge.
    await expect(link.getBoundingClientRect().height).toBe(16)
  }),
}

// Upstream's badge keeps its text on one line and clips what does not fit.
// Our colour must not change that: it lays out like upstream's variant.
export const Narrow: Story = {
  args: { children: "PendingCustomerVerification" },
  render: (args) => (
    <div className="w-24">
      <Badge {...args} variant="warning" />
      <Badge {...args} variant="secondary" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ args, canvas }) => {
    const [ours, upstream] = canvas
      .getAllByText(String(args.children))
      .map((badge) => badge.getBoundingClientRect())
    await expect(ours!.width).toBe(upstream!.width)
    await expect(ours!.height).toBe(upstream!.height)
    await expect(ours!.height).toBe(20)
  }),
}

// Upstream's badge, copied from its badge.tsx (scripts/replicas.test.ts keeps
// the copy equal), to compare with.
// upstream-replica: badge badgeVariants Badge
const upstreamBadgeVariants = cva(
  "cn-badge group/badge inline-flex w-fit shrink-0 items-center justify-center overflow-hidden whitespace-nowrap focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "cn-badge-variant-default",
        secondary: "cn-badge-variant-secondary",
        destructive: "cn-badge-variant-destructive",
        outline: "cn-badge-variant-outline",
        ghost: "cn-badge-variant-ghost",
        link: "cn-badge-variant-link",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function UpstreamBadge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> &
  VariantProps<typeof upstreamBadgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(upstreamBadgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}
// end upstream-replica

export const Attributes: Story = {
  render: () => (
    <div className="flex gap-2">
      <Badge>Draft</Badge>
      <Badge
        appearance="outline"
        variant="brand"
        size="sm"
        className="uppercase"
        render={
          <a href="#beta" className="tracking-wide" data-appearance="custom">
            Beta
          </a>
        }
      />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const badge = canvas.getByText("Draft")
    await expect(badge.tagName).toBe("SPAN")
    await expect(badge).toHaveAttribute("data-slot", "badge")
    await expect(badge).toHaveAttribute("data-variant", "default")
    // No colour, so no appearance.
    await expect(badge).not.toHaveAttribute("data-appearance")
    await expect(badge.getBoundingClientRect().height).toBe(20)

    // Class names merge; the rendered element's own props win.
    const link = canvas.getByRole("link", { name: "Beta" })
    await expect(link).toHaveClass("uppercase", "tracking-wide")
    await expect(link).toHaveAttribute("data-slot", "badge")
    await expect(link).toHaveAttribute("data-variant", "brand")
    await expect(link).toHaveAttribute("data-appearance", "custom")
  }),
}

export const AppearanceNeedsAColour: Story = {
  beforeEach: silenceWarnings,
  render: () => (
    <Badge variant="secondary" appearance="solid">
      Draft
    </Badge>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("appearance")
    )
    await expect(canvas.getByText("Draft")).not.toHaveAttribute(
      "data-appearance"
    )
  }),
}

// The six variants upstream has, without a prop of ours. Upstream's
// `destructive` fails color-contrast in light mode (BadgeLight's axe exception
// in src/examples), and this story only reads attributes and custom
// properties, so the badges sit in a hidden container.
export const UpstreamVariantsAreUntouched: Story = {
  render: () => (
    <div hidden>
      {(
        [
          "default",
          "secondary",
          "destructive",
          "outline",
          "ghost",
          "link",
        ] as const
      ).map((variant) => (
        <Badge key={variant} variant={variant}>
          {variant}
        </Badge>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const badges = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-slot="badge"]'),
    ]
    await expect(badges).toHaveLength(6)
    for (const badge of badges) {
      await expect(badge).not.toHaveAttribute("data-appearance")
      await expect(
        getComputedStyle(badge).getPropertyValue("--badge-color")
      ).toBe("")
    }
  },
}

// Each upstream variant but `destructive` (its rule fails color-contrast in
// light mode, as above; a hidden copy would have no boxes to compare), as a
// span and as a link.
const upstreamCases = (
  ["default", "secondary", "outline", "ghost", "link"] as const
).flatMap((variant) => [
  { variant, render: undefined },
  // Badge supplies the link text as children, so the empty <a> is fine.
  // oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/control-has-associated-label
  { variant, render: <a href={`#badge-${variant}`} /> },
])

/**
 * Runs in every style. With upstream's props only, Badge renders as
 * upstream's: the same element with the same class and attributes, and the
 * same computed style and box for it and everything inside it.
 */
export const BadgeMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamCases.map(({ variant, render }, index) => {
        // Both copies start on a whole pixel, so the sub-pixel position of
        // what they render, and so its rounded box, is the same.
        return (
          <div
            key={index}
            className="grid grid-cols-[10rem_10rem] items-start gap-2"
          >
            <div data-testid={`ours-${index}`} className="flex">
              <Badge variant={variant} render={render}>
                <IconCircleCheck data-icon="inline-start" aria-hidden="true" />
                {variant}
              </Badge>
            </div>
            <div data-testid={`upstream-${index}`} className="flex">
              <UpstreamBadge variant={variant} render={render}>
                <IconCircleCheck data-icon="inline-start" aria-hidden="true" />
                {variant}
              </UpstreamBadge>
            </div>
          </div>
        )
      })}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, { variant, render }] of upstreamCases.entries()) {
      const link = render !== undefined
      const ours = canvas.getByTestId(`ours-${index}`)
      const theirs = canvas.getByTestId(`upstream-${index}`)
      const name = `${variant}${link ? " link" : ""}`
      await expect(ours.childNodes, name).toHaveLength(1)
      const badge = ours.firstElementChild!
      const upstream = theirs.firstElementChild!
      await expect(badge.tagName, name).toBe(link ? "A" : "SPAN")
      await expect(badge.className, name).toBe(upstream.className)
      await expect(new Set(badge.getAttributeNames()), name).toEqual(
        new Set(upstream.getAttributeNames())
      )
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

export const AttributesAreNamedApart: Story = {
  render: () => (
    <div className="flex gap-2">
      <Badge variant="brand" size="sm">
        Ours
      </Badge>
      <UpstreamBadge>Upstream</UpstreamBadge>
    </div>
  ),
  play: async ({ canvas }) => {
    const names = (element: HTMLElement) =>
      new Set(
        element.getAttributeNames().filter((name) => name.startsWith("data-"))
      )
    const ours = canvas.getByText("Ours")
    // Whatever upstream's badge renders, plus `data-appearance` and nothing
    // else (in particular no `data-size`).
    await expect(names(ours)).toEqual(
      new Set([...names(canvas.getByText("Upstream")), "data-appearance"])
    )
    await expect(names(ours)).toEqual(
      new Set(["data-appearance", "data-slot", "data-variant"])
    )
    await expect(ours).toHaveAttribute("data-appearance", "soft")
  },
}

export const SmallIsSmaller: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Badge variant="brand">Active members</Badge>
      <Badge variant="brand" size="sm">
        Active members
      </Badge>
    </div>
  ),
  play: async ({ canvas }) => {
    const [normal, small] = canvas
      .getAllByText("Active members")
      .map((badge) => badge.getBoundingClientRect())
    await expect(small!.width).toBeLessThanOrEqual(normal!.width)
    await expect(small!.height).toBeLessThanOrEqual(normal!.height)
    await expect(
      small!.width < normal!.width || small!.height < normal!.height
    ).toBe(true)
  },
}

export const VariantsFunctionCarriesTheDefaults: Story = {
  render: () => <Badge variant="brand">Active</Badge>,
  play: async () => {
    const brand = badgeVariants({ variant: "brand" })
    await expect(brand).toBe(
      badgeVariants({ variant: "brand", appearance: "soft" })
    )
    await expect(brand).not.toBe(
      badgeVariants({ variant: "brand", appearance: "solid" })
    )
    await expect(badgeVariants({ variant: "secondary" })).toBe(
      badgeVariants({ variant: "secondary", appearance: "solid" })
    )
    // cva's `class` key, as upstream's function takes it, is kept.
    const upstreamStyle: { class: string } = { class: "uppercase" }
    await expect(badgeVariants({ ...upstreamStyle }).split(" ")).toContain(
      "uppercase"
    )
    await expect(badgeVariants({ class: "uppercase" })).toBe(
      badgeVariants({ className: "uppercase" })
    )
  },
}

// Runs in every style. A coloured badge with an icon keeps padding on the
// icon's side, a little less than on the text's side, as upstream's own
// badge does where it has padding (sera's has none, so ours sets it).
export const ColourWithIconIsPadded: Story = {
  render: () => (
    <div className="flex gap-2">
      {appearances.map((appearance) => (
        <Badge key={appearance} variant="success" appearance={appearance}>
          <IconCircleCheck data-icon="inline-start" aria-hidden="true" />
          {appearance} active
        </Badge>
      ))}
      <Badge variant="brand">
        New
        <IconCircleCheck data-icon="inline-end" aria-hidden="true" />
      </Badge>
    </div>
  ),
  play: async ({ canvas }) => {
    for (const appearance of appearances) {
      const style = getComputedStyle(canvas.getByText(`${appearance} active`))
      const icon = Number.parseFloat(style.paddingLeft)
      const text = Number.parseFloat(style.paddingRight)
      await expect(icon, `${appearance}: icon side`).toBeGreaterThan(0)
      await expect(icon, `${appearance}: icon side`).toBeLessThan(text)
    }
    const end = getComputedStyle(canvas.getByText("New"))
    await expect(Number.parseFloat(end.paddingRight)).toBeGreaterThan(0)
    await expect(Number.parseFloat(end.paddingRight)).toBeLessThan(
      Number.parseFloat(end.paddingLeft)
    )
  },
}

// Runs in every style, light and dark. The real pointer stays on the link,
// so axe checks the hovered colours. Solid `destructive` is the link that
// failed when hovered before the M2a fix wave (4.1:1 in light mode); after
// it, every hovered link measures at least 5.7:1 (soft destructive) in every
// style. Testing-library's hover does not set :hover, so the story checks
// that the background really changed.
export const HoveredSolidLink: Story = {
  beforeEach: () => releasePointer,
  render: () => (
    <Badge
      variant="destructive"
      appearance="solid"
      render={<a href="#billing">Payment overdue</a>}
    />
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Payment overdue" })
    const resting = getComputedStyle(link).backgroundColor
    if (!(await parkPointer(link))) return
    await waitFor(() =>
      expect(getComputedStyle(link).backgroundColor).not.toBe(resting)
    )
    await Promise.all(link.getAnimations().map((motion) => motion.finished))
  },
}

export const HoveredSolidLinkDark = inDark(HoveredSolidLink)

export const Matrix: Story = {
  render: () => (
    <div className="grid gap-2">
      <div className="flex items-center gap-2">
        {appearances.map((appearance) => (
          <Badge key={appearance} variant="brand" appearance={appearance}>
            <IconCircleCheck data-icon="inline-start" aria-hidden="true" />
            {appearance} with icon
          </Badge>
        ))}
      </div>
      {colours.flatMap((variant) =>
        appearances.map((appearance) => (
          <div
            key={`${variant}-${appearance}`}
            className="flex items-center gap-2"
          >
            {(["default", "sm"] as const).map((size) => (
              <Badge
                key={size}
                variant={variant}
                appearance={appearance}
                size={size}
              >
                {appearance} {variant} {size}
              </Badge>
            ))}
          </div>
        ))
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
