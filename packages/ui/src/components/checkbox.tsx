import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { IconCheck, IconMinus } from "@tabler/icons-react"

import { cn } from "@athene-x/ui/lib/utils"

const sizes = {
  sm: "size-4",
  default: "size-5",
  lg: "size-6",
}

type CheckboxProps = Omit<
  CheckboxPrimitive.Root.Props,
  "className" | "children"
> & {
  className?: string
  /** Size of the checkbox indicator. A visible label also acts as a pointer target. */
  size?: keyof typeof sizes
}

function Checkbox({ className, size = "default", ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      data-size={size}
      {...props}
      className={cn(
        "group/checkbox peer relative inline-grid shrink-0 place-items-center rounded-sm border-(length:--control-border-width) border-input bg-background text-primary-foreground shadow-(--control-shadow) transition-colors outline-none motion-reduce:transition-none",
        "after:absolute after:-inset-1 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        "data-indeterminate:border-primary data-indeterminate:bg-primary data-checked:border-primary data-checked:bg-primary",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 data-invalid:border-destructive data-invalid:focus-visible:ring-destructive/40",
        sizes[size],
        className
      )}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        aria-hidden="true"
        className="grid place-items-center [&>svg]:size-3.5 group-data-[size=lg]/checkbox:[&>svg]:size-4 group-data-[size=sm]/checkbox:[&>svg]:size-3"
      >
        <IconCheck className="group-data-indeterminate/checkbox:hidden" />
        <IconMinus className="hidden group-data-indeterminate/checkbox:block" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
