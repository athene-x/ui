"use client"

import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import { createContext, useContext } from "react"
import type * as React from "react"

import { buttonGroupVariants } from "@athene-x/ui/components/button-group"
import { Toggle } from "@athene-x/ui/components/toggle"
import { cn } from "@athene-x/ui/lib/utils"

type ToggleAppearance = Pick<
  React.ComponentProps<typeof Toggle>,
  "size" | "variant"
>

const ToggleAppearanceContext = createContext<ToggleAppearance>({})

function ToggleGroup<Value extends string = string>({
  className,
  children,
  orientation = "horizontal",
  spacing = 2,
  size = "default",
  variant = "default",
  style,
  ...props
}: Omit<ToggleGroupPrimitive.Props<Value>, "className"> &
  ToggleAppearance & {
    className?: string
    /** Gap in theme spacing units. Use zero to join the controls. */
    spacing?: number
    ref?: React.Ref<HTMLDivElement>
  }) {
  return (
    <ToggleGroupPrimitive<Value>
      data-slot="toggle-group"
      data-size={size}
      data-variant={variant}
      orientation={orientation}
      {...props}
      className={cn(
        spacing === 0
          ? buttonGroupVariants({ orientation })
          : cn(
              "flex w-fit max-w-full min-w-0 gap-(--toggle-group-gap)",
              orientation === "vertical"
                ? "flex-col items-stretch"
                : "flex-wrap items-center"
            ),
        className
      )}
      style={(state) => ({
        "--toggle-group-gap": `calc(var(--spacing) * ${Math.max(0, spacing)})`,
        ...(typeof style === "function" ? style(state) : style),
      })}
    >
      <ToggleAppearanceContext value={{ size, variant }}>
        {children}
      </ToggleAppearanceContext>
    </ToggleGroupPrimitive>
  )
}

/** Give each option a unique value and each icon-only option a stable accessible name. */
function ToggleGroupItem<Value extends string = string>({
  size,
  variant,
  ...props
}: Omit<
  React.ComponentProps<typeof Toggle<Value>>,
  "value" | "pressed" | "defaultPressed"
> & {
  value: Value
}) {
  const appearance = useContext(ToggleAppearanceContext)
  return (
    <Toggle<Value>
      data-slot="toggle-group-item"
      size={size ?? appearance.size}
      variant={variant ?? appearance.variant}
      {...props}
    />
  )
}

export { ToggleGroup, ToggleGroupItem }
