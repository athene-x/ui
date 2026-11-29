import { Select as SelectPrimitive } from "@base-ui/react/select"
import { IconCheck, IconChevronDown, IconChevronUp } from "@tabler/icons-react"

import { cn } from "@athene-x/ui/lib/utils"

const Select = SelectPrimitive.Root

function SelectValue({
  className,
  placeholderLabel = "Select an option",
  placeholder = placeholderLabel,
  ...props
}: Omit<SelectPrimitive.Value.Props, "className"> & {
  className?: string
  /** Default placeholder text when no custom placeholder is provided. */
  placeholderLabel?: string
}) {
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      placeholder={placeholder}
      {...props}
      className={cn("min-w-0 flex-1 truncate text-start", className)}
    />
  )
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: Omit<SelectPrimitive.Trigger.Props, "className"> & {
  className?: string
  /** Height of the trigger. */
  size?: "sm" | "default" | "lg"
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      {...props}
      className={cn(
        "inline-flex w-full min-w-0 items-center justify-between gap-2 rounded-md border-(length:--control-border-width) border-input bg-background text-sm/relaxed font-(weight:--control-font-weight) text-foreground shadow-(--control-shadow) outline-none data-placeholder:text-muted-foreground",
        "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 data-popup-open:border-ring motion-safe:transition-colors",
        size === "sm" && "h-8 px-2.5",
        size === "default" && "h-9 px-3",
        size === "lg" && "h-10 px-3.5",
        className
      )}
    >
      {children}
      <SelectPrimitive.Icon className="shrink-0 text-muted-foreground">
        <IconChevronDown aria-hidden="true" className="size-4" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

type SelectContentProps = Omit<SelectPrimitive.Popup.Props, "className"> &
  Pick<
    SelectPrimitive.Positioner.Props,
    | "align"
    | "alignOffset"
    | "alignItemWithTrigger"
    | "collisionPadding"
    | "side"
    | "sideOffset"
  > & {
    className?: string
    /** Text shown when no options are supplied. */
    emptyLabel?: string
    /** Accessible name for the list of options. */
    listLabel?: string
    /** Portal target. Defaults to the document body. */
    container?: SelectPrimitive.Portal.Props["container"]
  }

function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset,
  alignItemWithTrigger = false,
  collisionPadding = 12,
  emptyLabel = "No options available",
  listLabel = "Options",
  container,
  ...props
}: SelectContentProps) {
  const empty =
    children == null || (Array.isArray(children) && !children.length)

  return (
    <SelectPrimitive.Portal container={container}>
      <SelectPrimitive.Positioner
        data-slot="select-positioner"
        className="isolate z-50 data-anchor-hidden:invisible"
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        collisionPadding={collisionPadding}
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          {...props}
          className={cn(
            "relative max-w-(--available-width) min-w-[min(var(--anchor-width),var(--available-width))] origin-(--transform-origin) overflow-hidden rounded-lg border-(length:--surface-border-width) border-border bg-popover text-sm text-popover-foreground shadow-(--popup-shadow) outline-none",
            "data-ending-style:opacity-0 data-starting-style:opacity-0 data-[side=none]:transition-none motion-safe:transition-opacity motion-safe:duration-150",
            className
          )}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.List
            aria-label={listLabel}
            className="relative max-h-[min(20rem,var(--available-height))] scroll-py-6 overflow-y-auto p-1"
          >
            {empty ? (
              // Native option elements require a native select or datalist.
              /* oxlint-disable jsx-a11y/prefer-tag-over-role */
              <div
                role="option"
                aria-disabled="true"
                aria-selected="false"
                className="px-2 py-1.5 wrap-anywhere text-muted-foreground"
              >
                {emptyLabel}
              </div>
            ) : (
              /* oxlint-enable jsx-a11y/prefer-tag-over-role */
              children
            )}
          </SelectPrimitive.List>
          <SelectScrollDownButton />
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  )
}

function SelectGroup({
  className,
  ...props
}: Omit<SelectPrimitive.Group.Props, "className"> & { className?: string }) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      {...props}
      className={cn("min-w-0", className)}
    />
  )
}

function SelectLabel({
  className,
  ...props
}: Omit<SelectPrimitive.GroupLabel.Props, "className"> & {
  className?: string
}) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-label"
      {...props}
      className={cn(
        "px-2 py-1.5 text-xs font-medium text-muted-foreground",
        className
      )}
    />
  )
}

function SelectItem({
  className,
  children,
  ...props
}: Omit<SelectPrimitive.Item.Props, "className"> & { className?: string }) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      {...props}
      className={cn(
        "grid min-h-8 cursor-default grid-cols-[1fr_1rem] items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50",
        className
      )}
    >
      <SelectPrimitive.ItemText className="min-w-0 wrap-anywhere">
        {children}
      </SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator className="col-start-2">
        <IconCheck aria-hidden="true" className="size-4" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  className,
  ...props
}: Omit<SelectPrimitive.Separator.Props, "className"> & {
  className?: string
}) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      {...props}
      className={cn("my-1 h-px bg-border", className)}
    />
  )
}

const scrollArrowClassName =
  "z-10 flex h-5 w-full cursor-default items-center justify-center bg-popover text-muted-foreground"

function SelectScrollUpButton({
  className,
  ...props
}: Omit<SelectPrimitive.ScrollUpArrow.Props, "className"> & {
  className?: string
}) {
  return (
    <SelectPrimitive.ScrollUpArrow
      data-slot="select-scroll-up-button"
      {...props}
      className={cn(scrollArrowClassName, "top-0", className)}
    >
      <IconChevronUp aria-hidden="true" className="size-4" />
    </SelectPrimitive.ScrollUpArrow>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}: Omit<SelectPrimitive.ScrollDownArrow.Props, "className"> & {
  className?: string
}) {
  return (
    <SelectPrimitive.ScrollDownArrow
      data-slot="select-scroll-down-button"
      {...props}
      className={cn(scrollArrowClassName, "bottom-0", className)}
    >
      <IconChevronDown aria-hidden="true" className="size-4" />
    </SelectPrimitive.ScrollDownArrow>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
