import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@athene-x/ui/lib/utils"

const sizes = {
  sm: "h-8 px-2.5",
  default: "h-9 px-3",
  lg: "h-10 px-3.5",
}

type InputProps = Omit<InputPrimitive.Props, "className" | "size"> & {
  className?: string
  /** Visual size. A number is forwarded as the native input size attribute. */
  size?: keyof typeof sizes | number
}

function Input({ className, size = "default", ...props }: InputProps) {
  return (
    <InputPrimitive
      data-slot="input"
      size={typeof size === "number" ? size : undefined}
      {...props}
      className={cn(
        "w-full min-w-0 rounded-md border-(length:--control-border-width) border-input bg-background text-sm/relaxed text-foreground shadow-(--control-shadow) transition-colors outline-none motion-reduce:transition-none",
        "placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground [&[readonly]]:bg-muted/50",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 data-invalid:border-destructive data-invalid:focus-visible:ring-destructive/40",
        "file:me-2 file:border-0 file:bg-transparent file:font-(weight:--control-font-weight) file:text-foreground file:enabled:cursor-pointer",
        sizes[typeof size === "number" ? "default" : size],
        className
      )}
    />
  )
}

export { Input }
