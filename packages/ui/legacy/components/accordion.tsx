import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion"
import { IconChevronDown } from "@tabler/icons-react"

import { cn } from "@athene-x/ui/lib/utils"

type AccordionProps<Value> = Omit<
  AccordionPrimitive.Root.Props<Value>,
  "className" | "orientation" | "loopFocus"
> & {
  className?: string
  /** Presentation as a standalone surface or inside another container. */
  variant?: "outline" | "plain"
}

function Accordion<Value = string>({
  className,
  variant = "outline",
  ...props
}: AccordionProps<Value>) {
  return (
    <AccordionPrimitive.Root<Value>
      data-slot="accordion"
      data-variant={variant}
      {...props}
      className={cn(
        "w-full min-w-0 text-sm",
        variant === "outline" &&
          "rounded-lg border-(length:--surface-border-width) border-border",
        className
      )}
    />
  )
}

function AccordionItem({
  className,
  ...props
}: Omit<AccordionPrimitive.Item.Props, "className"> & { className?: string }) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      {...props}
      className={cn("min-w-0 [&+&]:border-t [&+&]:border-border", className)}
    />
  )
}

type AccordionTriggerProps = Omit<
  AccordionPrimitive.Trigger.Props,
  "className"
> & {
  className?: string
  /** Heading level appropriate for the page's structure. */
  headingLevel?: 2 | 3 | 4 | 5 | 6
}

function AccordionTrigger({
  className,
  headingLevel = 3,
  children,
  ...props
}: AccordionTriggerProps) {
  const Heading = `h${headingLevel}` as const
  return (
    <AccordionPrimitive.Header render={<Heading />}>
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        {...props}
        className={cn(
          "group/accordion-trigger flex min-h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md px-3 py-1.5 text-start text-sm/relaxed font-(weight:--control-font-weight) wrap-anywhere transition-colors outline-none motion-reduce:transition-none",
          "hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 data-disabled:cursor-not-allowed data-disabled:text-muted-foreground",
          className
        )}
      >
        {children}
        <IconChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform group-aria-expanded/accordion-trigger:rotate-180 motion-reduce:transition-none"
        />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  )
}

function AccordionContent({
  className,
  children,
  ...props
}: Omit<AccordionPrimitive.Panel.Props, "className"> & { className?: string }) {
  return (
    <AccordionPrimitive.Panel
      data-slot="accordion-content"
      {...props}
      className={cn(
        "h-(--accordion-panel-height) min-w-0 overflow-hidden transition-[height] duration-200 data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none",
        className
      )}
    >
      <div className="min-w-0 px-3 pt-1 pb-3 text-sm/relaxed wrap-anywhere [&_a]:underline [&_a]:underline-offset-3">
        {children}
      </div>
    </AccordionPrimitive.Panel>
  )
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
