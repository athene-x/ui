import { IconChevronDown } from "@tabler/icons-react"
import { cloneElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

const sizes = {
  sm: "h-8 ps-2.5 pe-8",
  default: "h-9 ps-3 pe-9",
  lg: "h-10 ps-3.5 pe-9",
}

type NativeSelectProps = Omit<React.ComponentProps<"select">, "size"> & {
  /** Visual size or the number of rows in a native listbox. */
  size?: keyof typeof sizes | number
  /** Layout classes for the wrapper that positions the chevron. */
  wrapperClassName?: string
  /** Custom element that forwards native select props and children. */
  render?: React.ReactElement<{ className?: string }>
}

function NativeSelect({
  className,
  wrapperClassName,
  size = "default",
  multiple,
  render,
  ...props
}: NativeSelectProps) {
  const nativeSize = typeof size === "number" ? size : undefined
  const listbox = multiple || (nativeSize ?? 1) > 1
  const controlProps = {
    "data-slot": "native-select",
    size: nativeSize,
    multiple,
    ...props,
    className: cn(
      "block w-full min-w-0 rounded-md border-(length:--control-border-width) border-input bg-background text-sm/relaxed text-foreground scheme-light shadow-(--control-shadow) transition-colors outline-none motion-reduce:transition-none dark:scheme-dark",
      "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40",
      listbox
        ? "min-h-9 px-3 py-2"
        : cn(
            "appearance-none overflow-hidden text-ellipsis",
            sizes[typeof size === "number" ? "default" : size]
          ),
      className,
      render?.props.className
    ),
  }

  return (
    <div
      data-slot="native-select-wrapper"
      className={cn(
        "relative inline-block max-w-full min-w-0",
        wrapperClassName
      )}
    >
      {render ? (
        cloneElement(render, controlProps)
      ) : (
        <select {...controlProps} />
      )}
      {!listbox && (
        <IconChevronDown
          data-slot="native-select-icon"
          className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
      )}
    </div>
  )
}

function NativeSelectOption(props: React.ComponentProps<"option">) {
  return <option data-slot="native-select-option" {...props} />
}

function NativeSelectOptGroup(props: React.ComponentProps<"optgroup">) {
  return <optgroup data-slot="native-select-optgroup" {...props} />
}

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption }
