import { cva } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

// Ours: the size and the listbox look go through cva because the style
// transform only resolves a cn-* name that is a plain string, not one behind a
// condition. They come after upstream's classes and before the caller's
// className. `h-auto` lets a listbox be as tall as its rows.
const nativeSelectVariants = cva("", {
  variants: {
    size: {
      sm: "",
      default: "",
      lg: "cn-native-select-size-lg",
    },
    listbox: {
      true: "h-auto",
      false: "",
    },
  },
})

type NativeSelectProps = Omit<React.ComponentProps<"select">, "size"> &
  RenderProp & {
    /**
     * Height, or the number of rows of a native listbox. A number looks like
     * `default`; above 1 the select is a listbox without the arrow.
     */
    size?: "sm" | "default" | "lg" | number
    /** Class names for the `<select>`; `className` is for the wrapper. */
    selectClassName?: string
  }

function NativeSelect({
  className,
  selectClassName,
  size: sizeProp = "default",
  render,
  ...props
}: NativeSelectProps) {
  const rows = typeof sizeProp === "number" ? sizeProp : undefined
  const size = typeof sizeProp === "number" ? "default" : sizeProp
  const listbox = rows !== undefined && rows > 1
  return (
    <div
      className={cn(
        "cn-native-select-wrapper group/native-select relative w-fit has-[select:disabled]:opacity-50",
        className
      )}
      data-slot="native-select-wrapper"
      data-size={size}
    >
      {/* Ours: `render` goes through renderElement (no hook, as this file has
          no "use client"). Without it this is upstream's <select>. */}
      {renderElement(
        render,
        <select
          data-slot="native-select"
          data-size={size}
          size={rows}
          className={cn(
            "cn-native-select outline-none disabled:pointer-events-none disabled:cursor-not-allowed",
            nativeSelectVariants({ size, listbox }),
            selectClassName
          )}
          {...props}
        />
      )}
      {!listbox && (
        <IconPlaceholder
          lucide="ChevronDownIcon"
          tabler="IconSelector"
          hugeicons="UnfoldMoreIcon"
          phosphor="CaretDownIcon"
          remixicon="RiArrowDownSLine"
          className="cn-native-select-icon pointer-events-none absolute select-none"
          aria-hidden="true"
          data-slot="native-select-icon"
        />
      )}
    </div>
  )
}

function NativeSelectOption({
  className,
  ...props
}: React.ComponentProps<"option">) {
  return (
    <option
      data-slot="native-select-option"
      className={cn("bg-[Canvas] text-[CanvasText]", className)}
      {...props}
    />
  )
}

function NativeSelectOptGroup({
  className,
  ...props
}: React.ComponentProps<"optgroup">) {
  return (
    <optgroup
      data-slot="native-select-optgroup"
      className={cn("bg-[Canvas] text-[CanvasText]", className)}
      {...props}
    />
  )
}

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption }
