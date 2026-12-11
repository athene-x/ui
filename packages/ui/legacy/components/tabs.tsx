import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@athene-x/ui/lib/utils"

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: Omit<TabsPrimitive.Root.Props, "className"> & { className?: string }) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      {...props}
      className={cn(
        "group/tabs flex min-w-0 items-start gap-4 data-[orientation=horizontal]:flex-col data-[orientation=horizontal]:items-stretch",
        className
      )}
    />
  )
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex w-fit max-w-full min-w-0 flex-wrap items-stretch gap-1 group-data-[orientation=vertical]/tabs:max-w-[45%] group-data-[orientation=vertical]/tabs:flex-col",
  {
    variants: {
      variant: {
        default: "rounded-lg bg-muted p-1",
        line: "group-data-[orientation=horizontal]/tabs:w-full group-data-[orientation=horizontal]/tabs:[scrollbar-width:none] group-data-[orientation=horizontal]/tabs:flex-nowrap group-data-[orientation=horizontal]/tabs:overflow-x-auto group-data-[orientation=horizontal]/tabs:shadow-[inset_0_-1px_0_var(--border)] group-data-[orientation=vertical]/tabs:shadow-[inset_-1px_0_0_var(--border)] group-data-[orientation=vertical]/tabs:rtl:shadow-[inset_1px_0_0_var(--border)]",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

function TabsList({
  className,
  variant = "default",
  ...props
}: Omit<TabsPrimitive.List.Props, "className"> & {
  className?: string
} & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      {...props}
      className={cn(tabsListVariants({ variant }), className)}
    />
  )
}

type TabsTriggerProps = Omit<TabsPrimitive.Tab.Props, "className"> & {
  className?: string
  /** Height and padding of the tab. */
  size?: "sm" | "default"
}

function TabsTrigger({
  className,
  size = "default",
  ...props
}: TabsTriggerProps) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      data-size={size}
      {...props}
      className={cn(
        "relative flex min-w-0 items-center justify-center gap-2 rounded-md border-(length:--control-border-width) border-transparent py-1 text-sm/snug font-(weight:--control-font-weight) wrap-anywhere text-[color:color-mix(in_oklab,var(--muted-foreground)_80%,var(--foreground))] outline-none group-data-[orientation=vertical]/tabs:justify-start group-data-[orientation=vertical]/tabs:text-start",
        "hover:text-foreground focus-visible:z-1 focus-visible:ring-2 focus-visible:ring-ring/50 aria-selected:text-foreground data-disabled:cursor-not-allowed data-disabled:opacity-50",
        "group-data-[orientation=horizontal]/tabs:group-data-[variant=line]/tabs-list:shrink-0 group-data-[orientation=horizontal]/tabs:group-data-[variant=line]/tabs-list:whitespace-nowrap group-data-[variant=line]/tabs-list:focus-visible:ring-inset",
        "group-data-[variant=default]/tabs-list:aria-selected:border-border group-data-[variant=default]/tabs-list:aria-selected:bg-background group-data-[variant=default]/tabs-list:aria-selected:shadow-(--control-shadow)",
        "after:pointer-events-none after:absolute group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:-bottom-(--control-border-width) group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-end-(--control-border-width) group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:aria-selected:after:bg-primary",
        "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
        size === "sm" ? "min-h-8 px-2.5" : "min-h-9 px-3",
        className
      )}
    />
  )
}

function TabsContent({
  className,
  ...props
}: Omit<TabsPrimitive.Panel.Props, "className"> & { className?: string }) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      {...props}
      className={cn(
        "min-w-0 flex-1 rounded-lg text-sm/relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        className
      )}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
