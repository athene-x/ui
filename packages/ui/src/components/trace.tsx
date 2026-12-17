import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@athene-x/ui/components/collapsible"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

// Ours: `plain` and `default` are upstream's look and have no rule. The outline
// rule sets --outline-padding to the card's spacing in that style, and the
// spacing rule sets the `sm` card's. The `sm` one wins because cva emits
// `spacing` after `appearance` and `cn` merges the two [--outline-padding:…].
const traceVariants = cva("", {
  variants: {
    appearance: {
      plain: "",
      outline: "cn-trace-appearance-outline p-(--outline-padding)",
    },
    spacing: {
      default: "",
      sm: "cn-trace-spacing-sm",
    },
  },
})

function Trace({
  className,
  appearance,
  spacing,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof traceVariants>) {
  return (
    <div
      data-slot="trace"
      data-appearance={appearance === "outline" ? appearance : undefined}
      data-spacing={spacing}
      className={cn(
        "cn-trace flex w-full min-w-0 flex-col *:has-[>[data-slot=trace-line]]:flex *:has-[>[data-slot=trace-line]]:w-fit *:has-[>[data-slot=trace-line]]:max-w-full *:has-[>[data-slot=trace-line]]:min-w-0 *:has-[>[data-slot=trace-line]]:text-left *:has-[>[data-slot=trace-line]]:outline-none",
        traceVariants({ appearance, spacing }),
        className
      )}
      {...props}
    />
  )
}

// Ours: `complete` and the status labels. The status text exists only when the
// label of the current `status` is passed.
function TraceLine({
  className,
  status,
  runningLabel,
  pendingLabel,
  completeLabel,
  errorLabel,
  children,
  ...props
}: React.ComponentProps<"span"> & {
  status?: "running" | "error" | "pending" | "complete"
  runningLabel?: string
  pendingLabel?: string
  completeLabel?: string
  errorLabel?: string
}) {
  const statusLabel =
    status &&
    {
      running: runningLabel,
      pending: pendingLabel,
      complete: completeLabel,
      error: errorLabel,
    }[status]

  return (
    <span
      data-slot="trace-line"
      data-status={status}
      className={cn(
        "cn-trace-line flex w-fit max-w-full min-w-0 items-center text-muted-foreground transition-colors in-[a,button]:cursor-pointer in-[a:hover,button:hover]:text-foreground data-[status=error]:text-destructive data-[status=error]:in-[a:hover,button:hover]:text-destructive data-[status=pending]:opacity-60 data-[status=running]:*:data-[slot=trace-title]:shimmer",
        className
      )}
      {...props}
    >
      {/* Upstream's `dangerouslySetInnerHTML` allows no children of ours. */}
      {props.dangerouslySetInnerHTML ? (
        children
      ) : (
        <>
          {children}
          {statusLabel !== undefined && (
            <span data-slot="trace-status" className="cn-trace-status shrink-0">
              {statusLabel}
            </span>
          )}
        </>
      )}
    </span>
  )
}

function TraceIcon({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="trace-icon"
      aria-hidden="true"
      className={cn(
        "cn-trace-icon flex shrink-0 items-center justify-center [&_svg]:pointer-events-none",
        className
      )}
      {...props}
    />
  )
}

function TraceTitle({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="trace-title"
      className={cn(
        "cn-trace-title min-w-0 truncate motion-reduce:shimmer-none",
        className
      )}
      {...props}
    />
  )
}

function TraceDescription({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="trace-description"
      className={cn(
        "cn-trace-description shrink-0 text-muted-foreground/70 tabular-nums",
        className
      )}
      {...props}
    />
  )
}

function TraceCollapsible({
  className,
  ...props
}: Omit<React.ComponentProps<typeof Collapsible>, "open"> &
  (
    | { open?: undefined }
    | {
        open: boolean
        onOpenChange: NonNullable<
          React.ComponentProps<typeof Collapsible>["onOpenChange"]
        >
      }
  )) {
  return (
    <Collapsible
      data-slot="trace-collapsible"
      className={cn(
        "cn-trace-collapsible flex w-full min-w-0 flex-col",
        className
      )}
      {...props}
    />
  )
}

function TraceCollapsibleTrigger({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof CollapsibleTrigger>, "showIndicator">) {
  // Ours: upstream's chevron is the indicator, so `showIndicator` is dropped
  // for a caller that passes it without the types.
  const { showIndicator: _, ...rest } = props as React.ComponentProps<
    typeof CollapsibleTrigger
  >
  return (
    <CollapsibleTrigger
      data-slot="trace-collapsible-trigger"
      className={cn(
        "cn-trace-collapsible-trigger group/trace-collapsible-trigger flex w-fit max-w-full min-w-0 cursor-pointer items-center text-left text-muted-foreground transition-colors outline-none hover:text-foreground has-[[data-status=error]]:text-destructive",
        className
      )}
      {...rest}
    >
      {children}
      <TraceIcon className="transition-transform group-aria-expanded/trace-collapsible-trigger:rotate-90">
        <IconPlaceholder
          lucide="ChevronRightIcon"
          tabler="IconChevronRight"
          hugeicons="ArrowRight01Icon"
          phosphor="CaretRightIcon"
          remixicon="RiArrowRightSLine"
        />
      </TraceIcon>
    </CollapsibleTrigger>
  )
}

function TraceCollapsibleContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CollapsibleContent>) {
  return (
    <CollapsibleContent
      data-slot="trace-collapsible-content"
      className="cn-trace-collapsible-content h-(--collapsible-panel-height) min-w-0 overflow-hidden transition-[height] data-ending-style:h-0 data-starting-style:h-0"
      {...props}
    >
      <div
        data-slot="trace-collapsible-content-inner"
        className={cn(
          "cn-trace-collapsible-content-inner min-w-0 wrap-break-word text-muted-foreground",
          className
        )}
      >
        {children}
      </div>
    </CollapsibleContent>
  )
}

export {
  Trace,
  TraceLine,
  TraceIcon,
  TraceTitle,
  TraceDescription,
  TraceCollapsible,
  TraceCollapsibleTrigger,
  TraceCollapsibleContent,
}
