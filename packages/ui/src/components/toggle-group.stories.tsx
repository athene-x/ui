import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  IconAlignCenter,
  IconAlignLeft,
  IconAlignRight,
} from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"
import { expect, fn, userEvent } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { DirectionProvider } from "@athene-x/ui/components/direction"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@athene-x/ui/components/toggle-group"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Toggle Group",
  component: ToggleGroup,
} satisfies Meta<typeof ToggleGroup>

export default meta
type Story = StoryObj<typeof meta>

// `size="icon"` comes from Toggle's toggleVariants: a square.
export const SingleSelection: Story = {
  render: () => (
    <div className="flex gap-4">
      <ToggleGroup
        aria-label="Alignment"
        defaultValue={["left"]}
        variant="outline"
        size="icon"
        spacing={0}
      >
        <ToggleGroupItem value="left" aria-label="Align left">
          <IconAlignLeft aria-hidden="true" />
        </ToggleGroupItem>
        <ToggleGroupItem value="center" aria-label="Center align">
          <IconAlignCenter aria-hidden="true" />
        </ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Align right">
          <IconAlignRight aria-hidden="true" />
        </ToggleGroupItem>
      </ToggleGroup>
      <Button variant="outline">Apply</Button>
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const left = canvas.getByRole("button", { name: "Align left" })
    const center = canvas.getByRole("button", { name: "Center align" })
    await userEvent.tab()
    await expect(left).toHaveFocus()
    await expect(left).toHaveAttribute("aria-pressed", "true")
    const box = left.getBoundingClientRect()
    await expect(box.width).toBe(box.height)
    await userEvent.keyboard("{ArrowRight}")
    await expect(center).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(center).toHaveAttribute("aria-pressed", "true")
    await expect(left).toHaveAttribute("aria-pressed", "false")
    await userEvent.tab()
    await expect(canvas.getByRole("button", { name: "Apply" })).toHaveFocus()
  }),
}

export const MultipleVertical: Story = {
  render: () => (
    <ToggleGroup
      aria-label="Text styles"
      orientation="vertical"
      multiple
      defaultValue={["bold"]}
      size="sm"
    >
      <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
      <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
      <ToggleGroupItem value="underline" disabled>
        Underline
      </ToggleGroupItem>
    </ToggleGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Text styles" })
    const bold = canvas.getByRole("button", { name: "Bold" })
    const italic = canvas.getByRole("button", { name: "Italic" })
    await expect(getComputedStyle(group).flexDirection).toBe("column")
    // Upstream's default spacing is 2, a gap of 8px.
    await expect(getComputedStyle(group).rowGap).toBe("8px")
    await userEvent.tab()
    await expect(bold).toHaveFocus()
    // Upstream's ToggleGroup does not pass `orientation` on to Base UI, so
    // the arrow keys stay the horizontal ones.
    await userEvent.keyboard("{ArrowRight}{Enter}")
    await expect(italic).toHaveAttribute("aria-pressed", "true")
    await expect(bold).toHaveAttribute("aria-pressed", "true")
    const unavailable = canvas.getByRole("button", { name: "Underline" })
    await expect(unavailable).toHaveAttribute("aria-disabled", "true")
    // Upstream's disabled item has pointer-events-none; click it anyway.
    await userEvent.setup({ pointerEventsCheck: 0 }).click(unavailable)
    await expect(unavailable).toHaveAttribute("aria-pressed", "false")
  }),
}

// Upstream's items do not wrap or shrink (whitespace-nowrap, shrink-0), so
// the long option overflows the narrow group; what is kept is the padding, the
// gap (spacing 1 is 4px) and that the option still works. The padding is a
// class: upstream puts its `--gap` in `style`, which a `style` prop replaces.
export const NarrowTranslated: Story = {
  render: () => (
    <ToggleGroup aria-label="มุมมอง" className="w-36 p-1" spacing={1}>
      <ToggleGroupItem value="cards" size="lg" variant="outline">
        การ์ด
      </ToggleGroupItem>
      <ToggleGroupItem value="table" size="lg" variant="outline">
        รายละเอียดในรูปแบบตาราง
      </ToggleGroupItem>
    </ToggleGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "มุมมอง" })
    await expect(getComputedStyle(group).paddingLeft).toBe("4px")
    await expect(getComputedStyle(group).columnGap).toBe("4px")
    const option = canvas.getByRole("button", {
      name: "รายละเอียดในรูปแบบตาราง",
    })
    await userEvent.click(option)
    await expect(option).toHaveAttribute("aria-pressed", "true")
  }),
}

const change = fn()

export const Controlled: Story = {
  beforeEach: () => change.mockClear(),
  render: function ControlledExample() {
    const [value, setValue] = React.useState(["week"])
    return (
      <div className="grid gap-2">
        <ToggleGroup
          aria-label="Range"
          value={value}
          onValueChange={(next, details) => {
            change(next, details)
            setValue(next)
          }}
        >
          <ToggleGroupItem value="day">Day</ToggleGroupItem>
          <ToggleGroupItem value="week">Week</ToggleGroupItem>
        </ToggleGroup>
        <p>Selected: {value.join(", ") || "none"}</p>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const day = canvas.getByRole("button", { name: "Day" })
    const week = canvas.getByRole("button", { name: "Week" })
    await expect(week).toHaveAttribute("aria-pressed", "true")
    await userEvent.click(day)
    await expect(change).toHaveBeenLastCalledWith(["day"], expect.anything())
    await expect(canvas.getByText("Selected: day")).toBeVisible()
    await expect(week).toHaveAttribute("aria-pressed", "false")
    // Without `multiple`, pressing the selected option again clears it.
    await userEvent.click(day)
    await expect(change).toHaveBeenLastCalledWith([], expect.anything())
    await expect(canvas.getByText("Selected: none")).toBeVisible()
  }),
}

export const RightToLeft: Story = {
  render: () => (
    <DirectionProvider direction="rtl">
      <div dir="rtl">
        <ToggleGroup aria-label="محاذاة" defaultValue={["start"]}>
          <ToggleGroupItem value="start">بداية</ToggleGroupItem>
          <ToggleGroupItem value="end">نهاية</ToggleGroupItem>
        </ToggleGroup>
      </div>
    </DirectionProvider>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const start = canvas.getByRole("button", { name: "بداية" })
    const end = canvas.getByRole("button", { name: "نهاية" })
    await expect(start.getBoundingClientRect().left).toBeGreaterThan(
      end.getBoundingClientRect().left
    )
    await userEvent.tab()
    await expect(start).toHaveFocus()
    await userEvent.keyboard("{ArrowLeft}")
    await expect(end).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(start).toHaveFocus()
  }),
}

// Upstream's toggle-group and the toggleVariants it uses, copied from their
// files (scripts/replicas.test.ts keeps the copies equal), to compare with.
// upstream-replica: toggle toggleVariants
const upstreamToggleVariants = cva(
  "cn-toggle group/toggle inline-flex items-center justify-center whitespace-nowrap outline-none hover:bg-muted focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "cn-toggle-variant-default",
        outline: "cn-toggle-variant-outline",
      },
      size: {
        default: "cn-toggle-size-default",
        sm: "cn-toggle-size-sm",
        lg: "cn-toggle-size-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)
// end upstream-replica

// upstream-replica: toggle-group ToggleGroupContext ToggleGroup ToggleGroupItem
const UpstreamToggleGroupContext = React.createContext<
  VariantProps<typeof upstreamToggleVariants> & {
    spacing?: number
    orientation?: "horizontal" | "vertical"
  }
>({
  size: "default",
  variant: "default",
  spacing: 2,
  orientation: "horizontal",
})

function UpstreamToggleGroup({
  className,
  variant,
  size,
  spacing = 2,
  orientation = "horizontal",
  children,
  ...props
}: ToggleGroupPrimitive.Props &
  VariantProps<typeof upstreamToggleVariants> & {
    spacing?: number
    orientation?: "horizontal" | "vertical"
  }) {
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      data-variant={variant}
      data-size={size}
      data-spacing={spacing}
      data-orientation={orientation}
      style={{ "--gap": spacing } as React.CSSProperties}
      className={cn(
        "cn-toggle-group group/toggle-group flex w-fit flex-row items-center gap-[--spacing(var(--gap))] data-vertical:flex-col data-vertical:items-stretch",
        className
      )}
      {...props}
    >
      <UpstreamToggleGroupContext.Provider
        value={{ variant, size, spacing, orientation }}
      >
        {children}
      </UpstreamToggleGroupContext.Provider>
    </ToggleGroupPrimitive>
  )
}

function UpstreamToggleGroupItem({
  className,
  children,
  variant = "default",
  size = "default",
  ...props
}: TogglePrimitive.Props & VariantProps<typeof upstreamToggleVariants>) {
  const context = React.useContext(UpstreamToggleGroupContext)

  return (
    <TogglePrimitive
      data-slot="toggle-group-item"
      data-variant={context.variant || variant}
      data-size={context.size || size}
      data-spacing={context.spacing}
      className={cn(
        "cn-toggle-group-item shrink-0 focus:z-10 focus-visible:z-10 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:border-l-0 group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-l group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t",
        upstreamToggleVariants({
          variant: context.variant || variant,
          size: context.size || size,
        }),
        className
      )}
      {...props}
    >
      {children}
    </TogglePrimitive>
  )
}
// end upstream-replica

type GroupProps = React.ComponentProps<typeof UpstreamToggleGroup>

const upstreamCases = [
  { name: "default", props: {} },
  { name: "outline spacing 0", props: { variant: "outline", spacing: 0 } },
  { name: "sm spacing 1", props: { size: "sm", spacing: 1 } },
  { name: "lg outline", props: { size: "lg", variant: "outline" } },
  { name: "vertical", props: { orientation: "vertical", multiple: true } },
  {
    name: "vertical outline spacing 0",
    props: { orientation: "vertical", variant: "outline", spacing: 0 },
  },
  { name: "disabled", props: { disabled: true, defaultValue: ["a"] } },
] satisfies { name: string; props: GroupProps }[]

/**
 * Runs in every style. With upstream's props only, ToggleGroup and its items
 * render as upstream's: the same elements with the same class and attributes,
 * and the same computed style and boxes.
 */
export const ToggleGroupMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamCases.map(({ name, props }, index) => (
        <div
          key={name}
          className="grid grid-cols-[14rem_14rem] items-start gap-2"
        >
          <div data-testid={`ours-${index}`} className="flex">
            <ToggleGroup aria-label={`${name} ours`} {...props}>
              <ToggleGroupItem value="a">A</ToggleGroupItem>
              <ToggleGroupItem value="b">B</ToggleGroupItem>
            </ToggleGroup>
          </div>
          <div data-testid={`upstream-${index}`} className="flex">
            <UpstreamToggleGroup aria-label={`${name} upstream`} {...props}>
              <UpstreamToggleGroupItem value="a">A</UpstreamToggleGroupItem>
              <UpstreamToggleGroupItem value="b">B</UpstreamToggleGroupItem>
            </UpstreamToggleGroup>
          </div>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, { name }] of upstreamCases.entries()) {
      const ours = canvas.getByTestId(`ours-${index}`)
      const theirs = canvas.getByTestId(`upstream-${index}`)
      await expect(ours.childNodes, name).toHaveLength(1)
      const mine = [ours.firstElementChild!, ...ours.querySelectorAll("*")]
      const upstream = [
        theirs.firstElementChild!,
        ...theirs.querySelectorAll("*"),
      ]
      await expect(mine.length, name).toBe(upstream.length)
      for (const [part, element] of mine.entries()) {
        // The aria-label is the one thing that names which copy it is.
        const attributes = (node: Element) =>
          new Set(node.getAttributeNames().filter((n) => n !== "aria-label"))
        await expect(element.className, name).toBe(upstream[part]!.className)
        await expect(attributes(element), name).toEqual(
          attributes(upstream[part]!)
        )
      }
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

/**
 * Runs in every style. Upstream's joined group (`spacing={0}`) gives each
 * item horizontal padding in every style (sera's is px-6), so the icon sizes
 * must drop it to stay square. The caller's className wins when it has the
 * same variant (a plain `px-5` loses to upstream's own, as it does there).
 */
export const ToggleGroupIconSizesInEveryStyle: Story = {
  render: () => (
    <div className="grid gap-2">
      {(["icon-sm", "icon", "icon-lg"] as const).map((size) => (
        <ToggleGroup
          key={size}
          aria-label={size}
          spacing={0}
          variant="outline"
          size={size}
        >
          <ToggleGroupItem value="a" aria-label={`${size} a`}>
            <IconAlignLeft aria-hidden="true" />
          </ToggleGroupItem>
          <ToggleGroupItem value="b" aria-label={`${size} b`}>
            <IconAlignCenter aria-hidden="true" />
          </ToggleGroupItem>
        </ToggleGroup>
      ))}
      <ToggleGroup
        aria-label="caller"
        spacing={0}
        variant="outline"
        size="icon"
      >
        <ToggleGroupItem
          value="a"
          aria-label="caller a"
          className="group-data-[spacing=0]/toggle-group:px-5"
        >
          <IconAlignLeft aria-hidden="true" />
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  ),
  play: async ({ canvas }) => {
    const box = (name: string) =>
      canvas.getByRole("button", { name }).getBoundingClientRect()
    for (const size of ["icon-sm", "icon", "icon-lg"]) {
      for (const item of ["a", "b"]) {
        await expect(box(`${size} ${item}`).width, size).toBe(
          box(`${size} ${item}`).height
        )
      }
    }
    await expect(box("icon-sm a").height).toBeLessThan(box("icon a").height)
    await expect(box("icon a").height).toBeLessThan(box("icon-lg a").height)
    await expect(
      getComputedStyle(canvas.getByRole("button", { name: "caller a" }))
        .paddingLeft
    ).toBe("20px")
  },
}

export const Matrix: Story = {
  render: () => (
    <div className="grid gap-2">
      {(["default", "outline"] as const).flatMap((variant) =>
        (["sm", "default", "lg", "icon-sm", "icon", "icon-lg"] as const).map(
          (size) => (
            <ToggleGroup
              key={`${variant}-${size}`}
              aria-label={`${variant} ${size}`}
              variant={variant}
              size={size}
              spacing={variant === "outline" ? 0 : 1}
              defaultValue={["a"]}
            >
              {["a", "b", "c"].map((value) => (
                <ToggleGroupItem
                  key={value}
                  value={value}
                  aria-label={`${variant} ${size} ${value}`}
                >
                  {size.startsWith("icon") ? (
                    <IconAlignLeft aria-hidden="true" />
                  ) : (
                    value
                  )}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )
        )
      )}
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
