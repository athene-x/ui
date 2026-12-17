import { CheckboxGroup as CheckboxGroupPrimitive } from "@base-ui/react/checkbox-group"
import { cva } from "class-variance-authority"
import { cn } from "cn"

// `horizontal` is the same in every style, so it is plain classes, as on
// RadioGroup. It sets no data-orientation.
const checkboxGroupVariants = cva("", {
  variants: {
    orientation: {
      vertical: "",
      horizontal: "flex flex-wrap",
    },
  },
})

/** Shares one array value between checkboxes. Name it with a FieldSet legend or aria-label. */
function CheckboxGroup({
  className,
  orientation = "vertical",
  ...props
}: CheckboxGroupPrimitive.Props & {
  /** Layout of the choices. `horizontal` lays them in a row that wraps. */
  orientation?: "vertical" | "horizontal"
}) {
  return (
    <CheckboxGroupPrimitive
      data-slot="checkbox-group"
      className={cn(
        "cn-checkbox-group w-full",
        checkboxGroupVariants({ orientation }),
        className
      )}
      {...props}
    />
  )
}

export { CheckboxGroup }
