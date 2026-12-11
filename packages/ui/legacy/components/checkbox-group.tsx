import { CheckboxGroup as CheckboxGroupPrimitive } from "@base-ui/react/checkbox-group"

import { cn } from "@athene-x/ui/lib/utils"

type CheckboxGroupProps = Omit<CheckboxGroupPrimitive.Props, "className"> & {
  className?: string
  /** Layout of the choices. Horizontal groups wrap as space runs out. */
  orientation?: "vertical" | "horizontal"
}

/** Shares one array value between checkboxes. Name it with a FieldSet legend or aria-label. */
function CheckboxGroup({
  className,
  orientation = "vertical",
  ...props
}: CheckboxGroupProps) {
  return (
    <CheckboxGroupPrimitive
      data-slot="checkbox-group"
      data-orientation={orientation}
      {...props}
      className={cn(
        "min-w-0 gap-x-4 gap-y-2",
        orientation === "horizontal" ? "flex flex-wrap items-center" : "grid",
        className
      )}
    />
  )
}

export { CheckboxGroup }
