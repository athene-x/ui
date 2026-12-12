import { Button as ButtonPrimitive } from "@base-ui/react/button"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconArrowRight, IconDeviceFloppy } from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { useState } from "react"
import type * as React from "react"
import { expect, fn, userEvent, waitFor } from "storybook/test"

import { Button, buttonVariants } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"

import {
  expectSameSnapshot,
  inDark,
  parkPointer,
  referencePlay,
  releasePointer,
  silenceWarnings,
  snapshot,
  spyOnConsole,
} from "../internal/story"

const meta = {
  title: "Components/Button",
  component: Button,
  args: { children: "Save changes", onClick: fn() },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

async function expectNoConsoleOutput() {
  await expect(console.error).not.toHaveBeenCalled()
  await expect(console.warn).not.toHaveBeenCalled()
}

export const Default: Story = {
  play: referencePlay<Story["play"]>(
    async ({ args, canvas, canvasElement }) => {
      await userEvent.click(
        canvas.getByRole("button", { name: "Save changes" })
      )
      await expect(args.onClick).toHaveBeenCalledOnce()
      // No `loading` prop, so no live region is rendered.
      await expect(canvasElement.querySelector("[aria-live]")).toBeNull()
    }
  ),
}

// Variants and Matrix leave out upstream's `destructive`: its rule fails
// color-contrast, recorded as ButtonLight's axe exception in src/examples.
const variants = [
  "default",
  "brand",
  "outline",
  "secondary",
  "ghost",
  "success",
  "warning",
  "link",
] as const

const sizes = [
  "xs",
  "sm",
  "default",
  "lg",
  "icon-xs",
  "icon-sm",
  "icon",
  "icon-lg",
] as const

export const Variants: Story = {
  // No `destructive` (upstream's rule fails color-contrast, see `variants`).
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      {variants.map((variant) => (
        <Button key={variant} {...args} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    for (const variant of ["brand", "success", "warning"]) {
      const style = getComputedStyle(
        canvas.getByRole("button", { name: variant })
      )
      // An unregistered color token leaves the class ungenerated.
      await expect(style.backgroundColor).not.toBe("rgba(0, 0, 0, 0)")
      await expect(style.color).not.toBe(getComputedStyle(document.body).color)
    }
  }),
}

export const DarkVariants = inDark(Variants)

export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-2">
      <Input placeholder="Input" className="w-40" />
      {(["xs", "sm", "default", "lg"] as const).map((size) => (
        <Button key={size} {...args} size={size}>
          {size}
        </Button>
      ))}
      <Button {...args} size="icon" aria-label="Save">
        <IconDeviceFloppy />
      </Button>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const height = (name: string) =>
      canvas.getByRole("button", { name }).getBoundingClientRect().height

    await expect(height("xs")).toBe(24)
    await expect(height("sm")).toBe(28)
    await expect(height("default")).toBe(32)
    await expect(height("lg")).toBe(36)
    await expect(height("Save")).toBe(32)
    // Input lines up with the default button.
    await expect(
      canvas.getByRole("textbox").getBoundingClientRect().height
    ).toBe(32)
  }),
}

export const WithIcons: Story = {
  args: {
    startIcon: <IconDeviceFloppy />,
    endIcon: <IconArrowRight />,
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Save changes" })
    const start = button.querySelector('[data-icon="inline-start"]')!
    const end = button.querySelector('[data-icon="inline-end"]')!
    // Without `loading`, the children are not wrapped: the text sits
    // between the two icons.
    await expect(button.querySelector('[data-slot="button-label"]')).toBeNull()
    const text = [...button.childNodes].find(
      (node) => node.nodeType === Node.TEXT_NODE
    )!
    const range = document.createRange()
    range.selectNodeContents(text)
    const label = range.getBoundingClientRect()
    await expect(start.getBoundingClientRect().right).toBeLessThanOrEqual(
      label.left
    )
    await expect(label.right).toBeLessThanOrEqual(
      end.getBoundingClientRect().left
    )
    // The side with an icon gets less padding than a side with text.
    await expect(getComputedStyle(button).paddingInlineStart).toBe("8px")
    await expect(getComputedStyle(button).paddingInlineEnd).toBe("8px")
    await expect(
      start.querySelector("svg")!.getBoundingClientRect().width
    ).toBe(16)
  }),
}

export const Disabled: Story = {
  args: { disabled: true },
  play: referencePlay<Story["play"]>(async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Save changes" })
    await expect(button).toBeDisabled()
    await userEvent.click(button, { pointerEventsCheck: 0 })
    await expect(args.onClick).not.toHaveBeenCalled()
  }),
}

export const Loading: Story = {
  args: { loading: true },
  play: referencePlay<Story["play"]>(async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Save changes" })
    await expect(button).toHaveAttribute("aria-busy", "true")
    await expect(button).toHaveAttribute("aria-disabled", "true")

    // No hover or press feedback while loading.
    await expect(getComputedStyle(button).pointerEvents).toBe("none")
    await userEvent.click(button, { pointerEventsCheck: 0 })
    await expect(args.onClick).not.toHaveBeenCalled()

    button.focus()
    await expect(button).toHaveFocus()
  }),
}

export const LoadingWithIcon: Story = {
  args: {
    loading: true,
    startIcon: <IconDeviceFloppy />,
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Save changes" })
    const start = button.querySelector('[data-icon="inline-start"]')!
    const label = button.querySelector<HTMLElement>(
      '[data-slot="button-label"]'
    )!
    // The spinner takes the icon's place, and the label stays readable.
    await expect(start.querySelector(".animate-spin")).not.toBeNull()
    await expect(button.querySelectorAll(".animate-spin")).toHaveLength(1)
    await expect(label.getAnimations()).toHaveLength(0)
    await expect(canvas.getByText("Loading")).toHaveAttribute(
      "aria-live",
      "polite"
    )
  }),
}

export const LoadingIconOnly: Story = {
  args: {
    loading: true,
    size: "icon",
    "aria-label": "Save",
    children: <IconDeviceFloppy />,
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Save" })
    const label = button.querySelector<HTMLElement>(
      '[data-slot="button-label"]'
    )!
    const spinner = button.querySelector(".animate-spin")!
    await expect(button.getBoundingClientRect().width).toBe(32)
    await expect(button.getBoundingClientRect().height).toBe(32)
    // The icon fades out under a spinner centered on the button. Waits for
    // the end state rather than the animation: in tests Storybook may pin
    // animations at their end, and a pinned one never finishes.
    await waitFor(() => expect(getComputedStyle(label).opacity).toBe("0"))
    const box = button.getBoundingClientRect()
    const mark = spinner.getBoundingClientRect()
    await expect(mark.left + mark.width / 2).toBeCloseTo(
      box.left + box.width / 2,
      0
    )
  }),
}

export const LoadingKeepsSize: Story = {
  render: (args) => (
    <div className="flex gap-2">
      <Button {...args}>Save changes</Button>
      <Button {...args} loading loadingLabel="Saving">
        Save changes
      </Button>
      <Button {...args} startIcon={<IconDeviceFloppy />}>
        Save changes
      </Button>
      <Button {...args} loading startIcon={<IconDeviceFloppy />}>
        Save changes
      </Button>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const [idle, loading, idleIcon, loadingIcon] = canvas
      .getAllByRole("button")
      .map((button) => button.getBoundingClientRect())

    await expect(loading!.width).toBe(idle!.width)
    await expect(loading!.height).toBe(idle!.height)
    await expect(loadingIcon!.width).toBe(idleIcon!.width)

    await expect(await canvas.findByText("Saving")).toHaveAttribute(
      "aria-live",
      "polite"
    )
  }),
}

export const AsLink: Story = {
  args: {
    children: "Go to dashboard",
    variant: "outline",
    // Button supplies the link text as children, so the empty <a> is fine.
    // oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/control-has-associated-label
    render: <a href="#dashboard" />,
  },
  beforeEach: spyOnConsole,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Go to dashboard" })
    await expect(link.tagName).toBe("A")
    await expect(link).toHaveAttribute("href", "#dashboard")
    await expect(link).not.toHaveAttribute("type")
    await expect(link).not.toHaveAttribute("role")
    await expectNoConsoleOutput()
  }),
}

// Stands in for a router link such as Next's <Link>: a component with `href`.
function RouterLink(props: React.ComponentProps<"a">) {
  // oxlint-disable-next-line jsx-a11y/anchor-has-content
  return <a data-router-link {...props} />
}

export const AsRouterLink: Story = {
  args: {
    children: "Open settings",
    render: <RouterLink href="#settings" />,
    startIcon: <IconDeviceFloppy />,
  },
  beforeEach: spyOnConsole,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Open settings" })
    await expect(link).toHaveAttribute("data-router-link")
    await expect(link).toHaveAttribute("href", "#settings")
    await expectNoConsoleOutput()
  }),
}

// Stands in for an element made in a server component: React hands it to a
// client component as a lazy reference whose payload is already resolved.
function fromServerComponent(element: React.ReactElement) {
  const payload = Object.assign(Promise.resolve(element), {
    status: "fulfilled",
    value: element,
  })
  return {
    $$typeof: Symbol.for("react.lazy"),
    _payload: payload,
    _init: (resolved: typeof payload) => resolved.value,
  } as unknown as React.ReactElement
}

export const AsLinkFromServerComponent: Story = {
  args: {
    children: "Open reports",
    render: fromServerComponent(<RouterLink href="#reports" />),
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Open reports" })
    await expect(link).toHaveAttribute("href", "#reports")
    await expect(link).not.toHaveAttribute("role")
    await expect(link).not.toHaveAttribute("tabindex")
    await expect(canvas.queryByRole("button")).toBeNull()
  }),
}

export const LinkIgnoresLoading: Story = {
  args: {
    children: "Go to dashboard",
    loading: true,
    // oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/control-has-associated-label
    render: <a href="#dashboard" />,
  },
  beforeEach: silenceWarnings,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Go to dashboard" })
    ).toBeVisible()
    const link = canvas.getByRole("link", { name: "Go to dashboard" })
    await expect(link.querySelector(".animate-spin")).toBeNull()
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("no effect when rendering a link")
    )
  }),
}

export const AsDiv: Story = {
  args: { render: <div /> },
  beforeEach: spyOnConsole,
  play: referencePlay<Story["play"]>(async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Save changes" })
    await expect(button.tagName).toBe("DIV")
    await expect(button).toHaveAttribute("tabindex", "0")
    await userEvent.click(button)
    await expect(args.onClick).toHaveBeenCalledOnce()
    await expectNoConsoleOutput()
  }),
}

const upstreamClick = fn()
const oursClick = fn()
const inferredClick = fn()
const lazyClick = fn()

/**
 * An `<a>` without `href` is not a link: like upstream's, it goes through the
 * button primitive (role, tabindex, keys). The reference is rendered the way
 * upstream's button.tsx renders it. Without `nativeButton`, ours infers
 * `false` for the `<a>`, also when it comes from a server component. Runs in
 * every style, since the DOM must not depend on the style.
 */
export const AnchorWithoutHrefMatchesUpstream: Story = {
  beforeEach: () => {
    for (const click of [upstreamClick, oursClick, inferredClick, lazyClick]) {
      click.mockClear()
    }
    return spyOnConsole()
  },
  render: () => (
    <div className="flex gap-2">
      <ButtonPrimitive
        data-slot="button"
        className={buttonVariants()}
        nativeButton={false}
        // oxlint-disable-next-line jsx-a11y/anchor-has-content
        render={<a />}
        onClick={upstreamClick}
      >
        Upstream
      </ButtonPrimitive>
      <Button
        nativeButton={false}
        // oxlint-disable-next-line jsx-a11y/anchor-has-content
        render={<a />}
        onClick={oursClick}
      >
        Ours
      </Button>
      {/* oxlint-disable-next-line jsx-a11y/anchor-has-content */}
      <Button render={<a />} onClick={inferredClick}>
        Inferred
      </Button>
      {/* oxlint-disable-next-line jsx-a11y/anchor-has-content */}
      <Button render={fromServerComponent(<a />)} onClick={lazyClick}>
        From server
      </Button>
    </div>
  ),
  play: async ({ canvas }) => {
    const upstream = canvas.getByText("Upstream")
    const semantics = (element: HTMLElement) => ({
      tag: element.tagName,
      role: element.getAttribute("role"),
      tabindex: element.getAttribute("tabindex"),
      href: element.getAttribute("href"),
    })
    await expect(semantics(upstream)).toEqual({
      tag: "A",
      role: "button",
      tabindex: "0",
      href: null,
    })
    for (const [name, click] of [
      ["Upstream", upstreamClick],
      ["Ours", oursClick],
      ["Inferred", inferredClick],
      ["From server", lazyClick],
    ] as const) {
      const element = canvas.getByText(name)
      await expect(semantics(element)).toEqual(semantics(upstream))
      await userEvent.tab()
      await expect(element).toHaveFocus()
      await userEvent.keyboard("{Enter}")
      await expect(click).toHaveBeenCalledOnce()
    }
    await expectNoConsoleOutput()
  },
}

export const IconWithoutName: Story = {
  args: { size: "icon", children: <IconDeviceFloppy /> },
  // The unnamed button is deliberately invalid input for the dev warning
  // under test, so it renders in a hidden container: axe skips it there, and
  // no axe rule is turned off. The warning does not depend on visibility.
  render: (args) => (
    <div hidden>
      <Button {...args} />
    </div>
  ),
  beforeEach: silenceWarnings,
  play: referencePlay<Story["play"]>(async () => {
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("needs an aria-label"),
      expect.anything()
    )
  }),
}

export const IconWithHiddenText: Story = {
  args: {
    size: "icon",
    children: (
      <>
        <IconDeviceFloppy />
        <span className="sr-only">Save</span>
      </>
    ),
  },
  beforeEach: spyOnConsole,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Save" })).toBeVisible()
    await expectNoConsoleOutput()
  }),
}

const onRef = fn()

export const RefStaysAttached: Story = {
  beforeEach: () => onRef.mockClear(),
  render: function Example(args) {
    const [count, setCount] = useState(0)
    return (
      <Button {...args} ref={onRef} onClick={() => setCount(count + 1)}>
        Clicked {count}
      </Button>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Clicked 0" })
    await userEvent.click(button)
    await expect(button).toHaveAccessibleName("Clicked 1")
    // A re-render must not detach and re-attach the caller's ref.
    await expect(onRef.mock.calls).toEqual([[button]])
  }),
}

export const Keyboard: Story = {
  render: (args) => (
    <div className="flex gap-2">
      <Button {...args}>Save changes</Button>
      <Button {...args} disabled>
        Publish
      </Button>
      <Button {...args} disabled focusableWhenDisabled>
        Archive
      </Button>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ args, canvas }) => {
    const save = canvas.getByRole("button", { name: "Save changes" })
    const archive = canvas.getByRole("button", { name: "Archive" })
    await userEvent.tab()
    await expect(save).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await userEvent.keyboard(" ")
    await expect(args.onClick).toHaveBeenCalledTimes(2)

    // A disabled button is skipped unless it stays focusable.
    await userEvent.tab()
    await expect(archive).toHaveFocus()
    await expect(archive).toHaveAttribute("aria-disabled", "true")
    await userEvent.keyboard("{Enter}")
    await expect(args.onClick).toHaveBeenCalledTimes(2)
  }),
}

export const LoadingStarts: Story = {
  render: function Example(args) {
    const [loading, setLoading] = useState(false)
    return (
      <Button
        {...args}
        loading={loading}
        loadingLabel="Saving"
        onClick={() => setLoading(true)}
      />
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const button = canvas.getByRole("button", { name: "Save changes" })
    const announcement = canvasElement.querySelector("[aria-live]")!
    // The live region is there before loading, so the change is announced.
    await expect(announcement).toBeEmptyDOMElement()
    await expect(button).not.toHaveAttribute("aria-busy")
    // `loading={false}` already wraps the children, so starting to load
    // does not remount them.
    await expect(
      button.querySelector('[data-slot="button-label"]')
    ).not.toBeNull()

    await userEvent.click(button)
    await expect(button).toHaveAttribute("aria-busy", "true")
    await expect(button).toHaveAttribute("data-loading")
    await expect(announcement).toHaveTextContent("Saving")
    await expect(button).toHaveFocus()
    await expect(button.querySelector(".animate-spin")).not.toBeNull()
  }),
}

// Drives a Button's `loading` from play, through hidden buttons nobody sees
// or presses. A DOM click on them does not move focus.
function LoadingDriver({ steps }: { steps: readonly (boolean | undefined)[] }) {
  const [loading, setLoading] = useState<boolean | undefined>(undefined)
  return (
    <div data-testid="host">
      <Button data-testid="target" loading={loading} loadingLabel="Saving">
        Save changes
      </Button>
      <div hidden>
        {steps.map((step, index) => (
          <button
            key={index}
            type="button"
            data-testid={`step-${index}`}
            onClick={() => setLoading(step)}
          >
            {index}
          </button>
        ))}
      </div>
    </div>
  )
}

// The element is the same one when `loading` appears and goes away, so focus,
// a caller's ref and hover or press state are not lost.
export const LoadingKeepsTheSameElement: Story = {
  render: () => <LoadingDriver steps={[true, undefined]} />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const button = canvas.getByTestId("target")
    button.focus()
    await expect(button).toHaveFocus()

    canvas.getByTestId("step-0").click()
    await waitFor(() => expect(button).toHaveAttribute("aria-busy", "true"))
    await expect(canvas.getByTestId("target")).toBe(button)
    await expect(button).toHaveFocus()

    canvas.getByTestId("step-1").click()
    await waitFor(() => expect(button).not.toHaveAttribute("aria-busy"))
    await expect(canvas.getByTestId("target")).toBe(button)
    await expect(button).toHaveFocus()
  }),
}

// A live region only announces what changes after it is in the page. When
// `loading` starts late the region is added empty and gets its text in a
// later change; without `loading` there is no region.
export const LoadingIsAnnouncedFromACleanStart: Story = {
  render: () => <LoadingDriver steps={[true]} />,
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const host = canvas.getByTestId("host")
    await expect(host.querySelector("[aria-live]")).toBeNull()

    const records: MutationRecord[] = []
    const observer = new MutationObserver((batch) => records.push(...batch))
    observer.observe(host, {
      childList: true,
      subtree: true,
      characterData: true,
    })
    canvas.getByTestId("step-0").click()
    await waitFor(() =>
      expect(host.querySelector("[aria-live]")).toHaveTextContent("Saving")
    )
    observer.disconnect()

    const region = host.querySelector("[aria-live]")!
    const added = records.findIndex((record) =>
      [...record.addedNodes].includes(region)
    )
    await expect(added).toBeGreaterThanOrEqual(0)
    // Nothing was in it when it was added: its text arrives in a later
    // record, as a node added to the region. Had the region been added with
    // its text, the text would be part of the added subtree and no later
    // record would add it.
    const filled = records.findIndex(
      (record, index) =>
        index > added &&
        (record.target === region || region.contains(record.target)) &&
        [...record.addedNodes].some((node) => node.textContent === "Saving")
    )
    await expect(filled).toBeGreaterThan(added)
  }),
}

// Upstream's button, copied from its button.tsx (scripts/replicas.test.ts
// keeps the copy equal), to compare with.
// upstream-replica: button buttonVariants Button
const upstreamButtonVariants = cva(
  "cn-button group/button inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-all outline-none select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "cn-button-variant-default",
        outline: "cn-button-variant-outline",
        secondary: "cn-button-variant-secondary",
        ghost: "cn-button-variant-ghost",
        destructive: "cn-button-variant-destructive",
        link: "cn-button-variant-link",
      },
      size: {
        default: "cn-button-size-default",
        xs: "cn-button-size-xs",
        sm: "cn-button-size-sm",
        lg: "cn-button-size-lg",
        icon: "cn-button-size-icon",
        "icon-xs": "cn-button-size-icon-xs",
        "icon-sm": "cn-button-size-icon-sm",
        "icon-lg": "cn-button-size-icon-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function UpstreamButton({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof upstreamButtonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(upstreamButtonVariants({ variant, size, className }))}
      {...props}
    />
  )
}
// end upstream-replica

// Each upstream variant at the default size, and each size of the default
// variant. Upstream's `destructive` is left out: its rule fails
// color-contrast (see `variants`), and a hidden copy would have no boxes to
// compare.
const upstreamCases = [
  ...(["default", "outline", "secondary", "ghost", "link"] as const).map(
    (variant) => ({ variant, size: "default" as const })
  ),
  ...sizes.map((size) => ({ variant: "default" as const, size })),
]

function ComparedCase({
  index,
  ...props
}: React.ComponentProps<typeof UpstreamButton> & { index: number }) {
  const icon = props.size?.startsWith("icon")
  const content = icon ? <IconDeviceFloppy /> : "Save"
  const label = icon ? `Save ${index}` : undefined
  // Both copies start on a whole pixel, so the sub-pixel position of what
  // they render, and so its rounded box, is the same.
  return (
    <div className="grid grid-cols-[12rem_12rem] items-start gap-2">
      <div data-testid={`ours-${index}`} className="flex">
        <Button {...props} aria-label={label}>
          {content}
        </Button>
      </div>
      <div data-testid={`upstream-${index}`} className="flex">
        <UpstreamButton {...props} aria-label={label}>
          {content}
        </UpstreamButton>
      </div>
    </div>
  )
}

/**
 * Runs in every style. With upstream's props only, Button renders as
 * upstream's: the same element with the same class and attributes, no
 * sibling (no live region), and the same computed style and box for it and
 * everything inside it.
 */
export const PlainButtonMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamCases.map((props, index) => (
        <ComparedCase key={index} index={index} {...props} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, { variant, size }] of upstreamCases.entries()) {
      const ours = canvas.getByTestId(`ours-${index}`)
      const theirs = canvas.getByTestId(`upstream-${index}`)
      const name = `${variant} ${size}`
      await expect(ours.childNodes, name).toHaveLength(1)
      await expect(theirs.childNodes, name).toHaveLength(1)
      const button = ours.firstElementChild!
      const upstream = theirs.firstElementChild!
      await expect(button.className, name).toBe(upstream.className)
      await expect(new Set(button.getAttributeNames()), name).toEqual(
        new Set(upstream.getAttributeNames())
      )
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

// Runs in every style, light and dark. The real pointer stays on the button,
// so axe checks the hovered colours. Before the M2a fix wave, light-mode
// hover failed for brand (4.00:1), success (3.93:1) and warning (4.13:1);
// after it, it measures brand 4.98, success 5.03 and warning 5.26:1 in every
// style, so `success` (the lowest before) and `brand` (the lowest now) each
// have a story. Testing-library's hover does not set :hover, so the story
// checks that the background really changed. Under Vitest `parkPointer`
// throws when there is no real pointer; in Storybook's UI it returns false
// and the story ends there.
function hovered(variant: "success" | "brand"): Story {
  return {
    beforeEach: () => releasePointer,
    render: () => <Button variant={variant}>Save changes</Button>,
    play: async ({ canvas }) => {
      const button = canvas.getByRole("button", { name: "Save changes" })
      const resting = getComputedStyle(button).backgroundColor
      if (!(await parkPointer(button))) return
      await waitFor(() =>
        expect(getComputedStyle(button).backgroundColor).not.toBe(resting)
      )
      await Promise.all(button.getAnimations().map((motion) => motion.finished))
    },
  }
}

export const HoveredSuccess: Story = hovered("success")

export const HoveredSuccessDark = inDark(HoveredSuccess)

export const HoveredBrand: Story = hovered("brand")

export const HoveredBrandDark = inDark(HoveredBrand)

/**
 * Every variant but upstream's `destructive` (its rule fails color-contrast,
 * see `variants`) in each state, every size, and every part we add.
 */
export const Matrix: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {variants.map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-2">
          <Button variant={variant}>{variant}</Button>
          <Button variant={variant} disabled>
            {variant} disabled
          </Button>
          <Button variant={variant} loading>
            {variant} loading
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        {sizes.map((size) =>
          size.startsWith("icon") ? (
            <Button
              key={size}
              variant="brand"
              size={size}
              aria-label={`brand ${size}`}
            >
              <IconDeviceFloppy />
            </Button>
          ) : (
            <Button key={size} variant="brand" size={size}>
              brand {size}
            </Button>
          )
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="brand"
          startIcon={<IconDeviceFloppy />}
          endIcon={<IconArrowRight />}
        >
          With icons
        </Button>
        <Button variant="brand" loading startIcon={<IconDeviceFloppy />}>
          Loading with icon
        </Button>
        <Button variant="brand" size="icon" loading aria-label="Loading icon">
          <IconDeviceFloppy />
        </Button>
      </div>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
