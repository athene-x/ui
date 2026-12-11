import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible"
import { IconChevronDown } from "@tabler/icons-react"

import { cn } from "@athene-x/ui/lib/utils"

type CollapsibleProps = Omit<CollapsiblePrimitive.Root.Props, "className"> & {
  className?: string
  /** Use an outline when the disclosure stands on its own. */
  variant?: "plain" | "outline"
}

function Collapsible({
  className,
  variant = "plain",
  ...props
}: CollapsibleProps) {
  return (
    <CollapsiblePrimitive.Root
      data-slot="collapsible"
      data-variant={variant}
      {...props}
      className={cn(
        "min-w-0 text-sm",
        variant === "outline" &&
          "rounded-lg border-(length:--surface-border-width) border-border",
        className
      )}
    />
  )
}

type CollapsibleTriggerProps = Omit<
  CollapsiblePrimitive.Trigger.Props,
  "className"
> & {
  className?: string
  /** Add a decorative chevron after the trigger label. */
  showIndicator?: boolean
}

function CollapsibleTrigger({
  className,
  showIndicator = false,
  children,
  ...props
}: CollapsibleTriggerProps) {
  return (
    <CollapsiblePrimitive.Trigger
      data-slot="collapsible-trigger"
      {...props}
      className={cn(
        "group/collapsible-trigger flex min-h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md px-3 py-1.5 text-start text-sm/relaxed font-(weight:--control-font-weight) wrap-anywhere transition-colors outline-none motion-reduce:transition-none",
        "hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 data-disabled:cursor-not-allowed data-disabled:text-muted-foreground",
        className
      )}
    >
      {children}
      {showIndicator && (
        <IconChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform group-aria-expanded/collapsible-trigger:rotate-180 motion-reduce:transition-none"
        />
      )}
    </CollapsiblePrimitive.Trigger>
  )
}

function CollapsibleContent({
  className,
  children,
  ...props
}: Omit<CollapsiblePrimitive.Panel.Props, "className"> & {
  className?: string
}) {
  return (
    <CollapsiblePrimitive.Panel
      data-slot="collapsible-content"
      {...props}
      className={cn(
        "h-(--collapsible-panel-height) min-w-0 overflow-hidden transition-[height] duration-200 data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none",
        className
      )}
    >
      <div className="min-w-0 px-3 py-2 text-sm/relaxed wrap-anywhere">
        {children}
      </div>
    </CollapsiblePrimitive.Panel>
  )
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent }
