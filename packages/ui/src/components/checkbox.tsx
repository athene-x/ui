"use client"

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { cva } from "class-variance-authority"
import { cn } from "cn"

import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

// Ours: the size goes through cva because the style transform only resolves
// a cn-* name that is a plain string, not one behind a condition. It comes
// after upstream's classes and before the caller's className, and sets no
// data-size (upstream's checkbox has none, and upstream's selectors read a
// child's data-size).
const checkboxVariants = cva("", {
  variants: {
    size: {
      default: "",
      lg: "cn-checkbox-size-lg",
    },
  },
})

function Checkbox({
  className,
  size = "default",
  ...props
}: CheckboxPrimitive.Root.Props & {
  /** Box size. `lg` is one step larger than the default, icon included. */
  size?: "default" | "lg"
}) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "cn-checkbox peer relative shrink-0 outline-none after:absolute after:-inset-x-3 after:-inset-y-2 disabled:cursor-not-allowed disabled:opacity-50",
        checkboxVariants({ size }),
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="cn-checkbox-indicator grid place-content-center text-current transition-none"
        // Ours (a11y fix): while indeterminate, which the checkbox announces
        // as "mixed", the indicator shows a minus instead of upstream's check.
        // It reads the state, so a parent checkbox of a CheckboxGroup, which
        // is indeterminate without the prop, shows it too. Otherwise the
        // indicator is upstream's span with upstream's check.
        render={(indicatorProps, state) => (
          <span {...indicatorProps}>
            {state.indeterminate ? (
              <IconPlaceholder
                lucide="MinusIcon"
                tabler="IconMinus"
                hugeicons="MinusSignIcon"
                phosphor="MinusIcon"
                remixicon="RiSubtractLine"
              />
            ) : (
              indicatorProps.children
            )}
          </span>
        )}
      >
        <IconPlaceholder
          lucide="CheckIcon"
          tabler="IconCheck"
          hugeicons="Tick02Icon"
          phosphor="CheckIcon"
          remixicon="RiCheckLine"
        />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
