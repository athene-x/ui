"use client"

import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

// Ours: `plain` is upstream's look and has no rule. The outline rule sets
// --outline-padding to the card's spacing in that style.
const collapsibleVariants = cva("", {
  variants: {
    appearance: {
      plain: "",
      outline: "cn-collapsible-appearance-outline p-(--outline-padding)",
    },
  },
})

/** Ours under the caller's `className`, which may be a function of state. */
function withClasses<State>(
  ours: string,
  theirs: string | ((state: State) => string | undefined) | undefined
) {
  return typeof theirs === "function"
    ? (state: State) => cn(ours, theirs(state))
    : cn(ours, theirs)
}

// Without our props each part gets exactly upstream's: no class of ours, not
// even an empty one.
function Collapsible({
  appearance,
  ...props
}: CollapsiblePrimitive.Root.Props & VariantProps<typeof collapsibleVariants>) {
  const outline = appearance === "outline"
  return (
    <CollapsiblePrimitive.Root
      data-slot="collapsible"
      data-appearance={outline ? appearance : undefined}
      {...props}
      {...(outline && {
        className: withClasses(
          collapsibleVariants({ appearance }),
          props.className
        ),
      })}
    />
  )
}

function CollapsibleTrigger({
  showIndicator = false,
  ...props
}: CollapsiblePrimitive.Trigger.Props & {
  /** Adds a chevron after the label, turned while open. */
  showIndicator?: boolean
}) {
  if (!showIndicator) {
    return (
      <CollapsiblePrimitive.Trigger
        data-slot="collapsible-trigger"
        {...props}
      />
    )
  }
  const { className, children, ...rest } = props
  return (
    <CollapsiblePrimitive.Trigger
      data-slot="collapsible-trigger"
      {...rest}
      className={withClasses(
        "flex w-full min-w-0 items-center justify-between gap-2 text-start wrap-anywhere",
        className
      )}
    >
      {children}
      <IconPlaceholder
        lucide="ChevronDownIcon"
        tabler="IconChevronDown"
        hugeicons="ArrowDown01Icon"
        phosphor="CaretDownIcon"
        remixicon="RiArrowDownSLine"
        data-slot="collapsible-trigger-indicator"
        aria-hidden="true"
        className="cn-collapsible-trigger-indicator pointer-events-none shrink-0 transition-transform [:where([aria-expanded=true]>&)]:rotate-180"
      />
    </CollapsiblePrimitive.Trigger>
  )
}

function CollapsibleContent({ ...props }: CollapsiblePrimitive.Panel.Props) {
  return (
    <CollapsiblePrimitive.Panel data-slot="collapsible-content" {...props} />
  )
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent }
