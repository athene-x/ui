import { Switch as SwitchPrimitive } from "@base-ui/react/switch"

import { cn } from "@athene-x/ui/lib/utils"

const sizes = {
  sm: "h-5 [--switch-width:2rem] [--switch-thumb:0.75rem]",
  default: "h-6 [--switch-width:2.5rem] [--switch-thumb:1rem]",
  lg: "h-7 [--switch-width:3rem] [--switch-thumb:1.25rem]",
}

type SwitchProps = Omit<
  SwitchPrimitive.Root.Props,
  "className" | "children"
> & {
  className?: string
  /** Size of the switch track and thumb. */
  size?: keyof typeof sizes
}

function Switch({ className, size = "default", ...props }: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      {...props}
      className={cn(
        "peer relative inline-flex w-(--switch-width) shrink-0 items-center rounded-full border-(length:--control-border-width) border-input bg-muted p-0.5 shadow-(--control-shadow) transition-colors outline-none motion-reduce:transition-none",
        "[--switch-travel:calc(var(--switch-width)_-_var(--switch-thumb)_-_2_*_var(--control-border-width)_-_0.25rem)]",
        "after:absolute after:-inset-1 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 data-invalid:border-destructive data-invalid:focus-visible:ring-destructive/40 data-checked:border-primary data-checked:bg-primary",
        sizes[size],
        className
      )}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        aria-hidden="true"
        className="pointer-events-none block size-(--switch-thumb) shrink-0 rounded-full bg-foreground transition-transform motion-reduce:transition-none data-checked:translate-x-(--switch-travel) data-checked:bg-primary-foreground [&:dir(rtl)]:data-checked:-translate-x-(--switch-travel)"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
