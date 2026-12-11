import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconArrowRight, IconDeviceFloppy } from "@tabler/icons-react"
import { useState } from "react"
import type * as React from "react"
import { expect, fn, spyOn, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"

const meta = {
  title: "Components/Button",
  component: Button,
  args: { children: "Save changes", onClick: fn() },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

// Base UI reports misuse (e.g. a wrong `nativeButton`) through the console.
function spyOnConsole() {
  const error = spyOn(console, "error")
  const warn = spyOn(console, "warn")
  return () => {
    error.mockRestore()
    warn.mockRestore()
  }
}

async function expectNoConsoleOutput() {
  await expect(console.error).not.toHaveBeenCalled()
  await expect(console.warn).not.toHaveBeenCalled()
}

export const Default: Story = {
  play: async ({ args, canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }))
    await expect(args.onClick).toHaveBeenCalledOnce()
    // No `loading` prop, so no live region is rendered.
    await expect(canvasElement.querySelector("[aria-live]")).toBeNull()
  },
}

const variants = [
  "default",
  "brand",
  "outline",
  "secondary",
  "ghost",
  "destructive",
  "success",
  "warning",
  "link",
] as const

export const Variants: Story = {
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      {variants.map((variant) => (
        <Button key={variant} {...args} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const variant of ["brand", "destructive", "success", "warning"]) {
      const style = getComputedStyle(
        canvas.getByRole("button", { name: variant })
      )
      // An unregistered color token leaves the class ungenerated.
      await expect(style.backgroundColor).not.toBe("rgba(0, 0, 0, 0)")
      await expect(style.color).not.toBe(getComputedStyle(document.body).color)
    }
  },
}

export const DarkVariants: Story = {
  ...Variants,
  globals: { theme: "dark" },
}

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
  play: async ({ canvas }) => {
    const height = (name: string) =>
      canvas.getByRole("button", { name }).getBoundingClientRect().height

    await expect(height("xs")).toBe(24)
    await expect(height("sm")).toBe(32)
    await expect(height("default")).toBe(36)
    await expect(height("lg")).toBe(40)
    await expect(height("Save")).toBe(36)
    // Input lines up with the default button.
    await expect(
      canvas.getByRole("textbox").getBoundingClientRect().height
    ).toBe(36)
  },
}

export const WithIcons: Story = {
  args: {
    startIcon: <IconDeviceFloppy />,
    endIcon: <IconArrowRight />,
  },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Save changes" })
    const start = button.querySelector('[data-icon="inline-start"]')!
    const label = button.querySelector('[data-slot="button-label"]')!
    const end = button.querySelector('[data-icon="inline-end"]')!
    await expect(start.getBoundingClientRect().right).toBeLessThanOrEqual(
      label.getBoundingClientRect().left
    )
    await expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(
      end.getBoundingClientRect().left
    )
    // The side with an icon gets less padding than the side with text.
    await expect(getComputedStyle(button).paddingInlineStart).toBe("12px")
    await expect(getComputedStyle(button).paddingInlineEnd).toBe("12px")
    await expect(
      start.querySelector("svg")!.getBoundingClientRect().width
    ).toBe(16)
  },
}

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Save changes" })
    await expect(button).toBeDisabled()
    await userEvent.click(button, { pointerEventsCheck: 0 })
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

export const Loading: Story = {
  args: { loading: true },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Save changes" })
    await expect(button).toHaveAttribute("aria-busy", "true")
    await expect(button).toHaveAttribute("aria-disabled", "true")

    // No hover or press feedback while loading.
    await expect(getComputedStyle(button).pointerEvents).toBe("none")
    await userEvent.click(button, { pointerEventsCheck: 0 })
    await expect(args.onClick).not.toHaveBeenCalled()

    button.focus()
    await expect(button).toHaveFocus()
  },
}

export const LoadingWithIcon: Story = {
  args: {
    loading: true,
    startIcon: <IconDeviceFloppy />,
  },
  play: async ({ canvas }) => {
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
  },
}

export const LoadingIconOnly: Story = {
  args: {
    loading: true,
    size: "icon",
    "aria-label": "Save",
    children: <IconDeviceFloppy />,
  },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Save" })
    const label = button.querySelector<HTMLElement>(
      '[data-slot="button-label"]'
    )!
    const spinner = button.querySelector(".animate-spin")!
    await expect(button.getBoundingClientRect().width).toBe(36)
    await expect(button.getBoundingClientRect().height).toBe(36)
    // The icon fades out under a spinner centered on the button.
    await Promise.all(label.getAnimations().map((fade) => fade.finished))
    await expect(getComputedStyle(label).opacity).toBe("0")
    const box = button.getBoundingClientRect()
    const mark = spinner.getBoundingClientRect()
    await expect(mark.left + mark.width / 2).toBeCloseTo(
      box.left + box.width / 2,
      0
    )
  },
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
  play: async ({ canvas }) => {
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
  },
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
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Go to dashboard" })
    await expect(link.tagName).toBe("A")
    await expect(link).toHaveAttribute("href", "#dashboard")
    await expect(link).not.toHaveAttribute("type")
    await expect(link).not.toHaveAttribute("role")
    await expectNoConsoleOutput()
  },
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
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Open settings" })
    await expect(link).toHaveAttribute("data-router-link")
    await expect(link).toHaveAttribute("href", "#settings")
    await expectNoConsoleOutput()
  },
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
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Open reports" })
    await expect(link).toHaveAttribute("href", "#reports")
    await expect(link).not.toHaveAttribute("role")
    await expect(link).not.toHaveAttribute("tabindex")
    await expect(canvas.queryByRole("button")).toBeNull()
  },
}

export const LinkIgnoresLoading: Story = {
  args: {
    children: "Go to dashboard",
    loading: true,
    // oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/control-has-associated-label
    render: <a href="#dashboard" />,
  },
  beforeEach: spyOnConsole,
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Go to dashboard" })
    ).toBeVisible()
    const link = canvas.getByRole("link", { name: "Go to dashboard" })
    await expect(link.querySelector(".animate-spin")).toBeNull()
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("no effect when rendering a link")
    )
  },
}

export const AsDiv: Story = {
  args: { render: <div /> },
  beforeEach: spyOnConsole,
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Save changes" })
    await expect(button.tagName).toBe("DIV")
    await expect(button).toHaveAttribute("tabindex", "0")
    await userEvent.click(button)
    await expect(args.onClick).toHaveBeenCalledOnce()
    await expectNoConsoleOutput()
  },
}

export const IconWithoutName: Story = {
  args: { size: "icon", children: <IconDeviceFloppy /> },
  parameters: {
    a11y: { config: { rules: [{ id: "button-name", enabled: false }] } },
  },
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  play: async () => {
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("needs an aria-label"),
      expect.anything()
    )
  },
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
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Save" })).toBeVisible()
    await expectNoConsoleOutput()
  },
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
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Clicked 0" })
    await userEvent.click(button)
    await expect(button).toHaveAccessibleName("Clicked 1")
    // A re-render must not detach and re-attach the caller's ref.
    await expect(onRef.mock.calls).toEqual([[button]])
  },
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
  play: async ({ args, canvas }) => {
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
  },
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
  play: async ({ canvas, canvasElement }) => {
    const button = canvas.getByRole("button", { name: "Save changes" })
    const announcement = canvasElement.querySelector("[aria-live]")!
    // The live region is there before loading, so the change is announced.
    await expect(announcement).toBeEmptyDOMElement()
    await expect(button).not.toHaveAttribute("aria-busy")

    await userEvent.click(button)
    await expect(button).toHaveAttribute("aria-busy", "true")
    await expect(button).toHaveAttribute("data-loading")
    await expect(announcement).toHaveTextContent("Saving")
    await expect(button).toHaveFocus()
    await expect(button.querySelector(".animate-spin")).not.toBeNull()
  },
}
