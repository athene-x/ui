"use client"

import { Combobox as Primitive } from "@base-ui/react/combobox"
import { IconCheck, IconChevronDown, IconX } from "@tabler/icons-react"
import { useEffect, useRef } from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@athene-x/ui/components/input-group"
import { useMergedRefs } from "@athene-x/ui/lib/refs"
import { cn } from "@athene-x/ui/lib/utils"
import { warnOnce } from "@athene-x/ui/lib/warn"

const Combobox = Primitive.Root
const ComboboxValue = Primitive.Value
const ComboboxCollection = Primitive.Collection

type ComboboxTriggerProps = Omit<Primitive.Trigger.Props, "className"> & {
  className?: string
  /** Accessible name when the trigger has no text. */
  openLabel?: string
}

// A combobox isn't named by the text inside it, which screen readers read as
// its value. Checked at runtime, because a label from a Field or a
// `<label htmlFor>` is a valid name the props don't show.
function useWarnIfUnnamed(hasText: boolean) {
  const ref = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const element = ref.current
    if (process.env.NODE_ENV === "production" || !element || !hasText) return
    const named =
      element.hasAttribute("aria-label") ||
      element.hasAttribute("aria-labelledby") ||
      element.hasAttribute("title") ||
      ((element as HTMLButtonElement).labels?.length ?? 0) > 0
    if (!named) {
      warnOnce(
        "ComboboxTrigger: a trigger with text needs a name, since its text is read as the value. Add an aria-label or aria-labelledby, or put it in a Field with a FieldLabel.",
        element
      )
    }
  }, [hasText])
  return ref
}

function ComboboxTrigger({
  className,
  children,
  openLabel = "Show options",
  render,
  ref,
  ...props
}: ComboboxTriggerProps) {
  const nameRef = useWarnIfUnnamed(children != null)
  const triggerRef = useMergedRefs<HTMLElement>(
    nameRef,
    ref as React.Ref<HTMLElement>
  )

  return (
    <Primitive.Trigger
      aria-label={children == null ? openLabel : undefined}
      data-slot="combobox-trigger"
      render={
        render ?? (
          <Button
            variant="outline"
            size={children == null ? "icon" : "default"}
          />
        )
      }
      {...props}
      ref={triggerRef}
      className={cn("min-w-0", className)}
    >
      {children}
      <IconChevronDown aria-hidden="true" className="size-4 shrink-0" />
    </Primitive.Trigger>
  )
}

function ComboboxClear({
  className,
  clearLabel = "Clear selection",
  ...props
}: Omit<Primitive.Clear.Props, "className"> & {
  className?: string
  /** Accessible name of the clear button. */
  clearLabel?: string
}) {
  return (
    <Primitive.Clear
      aria-label={clearLabel}
      render={<InputGroupButton size="icon-xs" />}
      data-slot="combobox-clear"
      {...props}
      className={cn("motion-reduce:transition-none", className)}
    >
      <IconX aria-hidden="true" />
    </Primitive.Clear>
  )
}

type ComboboxInputProps = Omit<
  Primitive.Input.Props,
  "className" | "size" | "children"
> & {
  className?: string
  /** Class name of the text input. The className prop styles the whole control. */
  inputClassName?: string
  size?: React.ComponentProps<typeof InputGroup>["size"]
  /** Additional InputGroup add-ons. */
  children?: React.ReactNode
  /** Shows the button that opens the list without typing. */
  showTrigger?: boolean
  /** Shows a clear button when there is a selection or query to clear. */
  showClear?: boolean
  openLabel?: string
  clearLabel?: string
}

function ComboboxInput({
  className,
  inputClassName,
  size = "default",
  children,
  showTrigger = true,
  showClear = false,
  openLabel,
  clearLabel,
  disabled,
  render,
  ...props
}: ComboboxInputProps) {
  return (
    <Primitive.InputGroup
      render={<InputGroup size={size} />}
      className={className}
    >
      <Primitive.Input
        disabled={disabled}
        render={render ?? <InputGroupInput />}
        {...props}
        className={inputClassName}
      />
      {(showTrigger || showClear) && (
        <InputGroupAddon align="inline-end">
          {showClear && (
            <ComboboxClear clearLabel={clearLabel} disabled={disabled} />
          )}
          {showTrigger && (
            <ComboboxTrigger
              render={<InputGroupButton size="icon-xs" />}
              openLabel={openLabel}
              disabled={disabled}
            />
          )}
        </InputGroupAddon>
      )}
      {children}
    </Primitive.InputGroup>
  )
}

function ComboboxContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset,
  anchor,
  collisionPadding = 8,
  positionMethod,
  container,
  keepMounted,
  ...props
}: Omit<Primitive.Popup.Props, "className"> & {
  className?: string
} & Pick<
    Primitive.Positioner.Props,
    | "side"
    | "sideOffset"
    | "align"
    | "alignOffset"
    | "anchor"
    | "collisionPadding"
    | "positionMethod"
  > &
  Pick<Primitive.Portal.Props, "container" | "keepMounted">) {
  return (
    <Primitive.Portal container={container} keepMounted={keepMounted}>
      <Primitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        collisionPadding={collisionPadding}
        positionMethod={positionMethod}
        className="isolate z-50"
      >
        <Primitive.Popup
          data-slot="combobox-content"
          {...props}
          className={cn(
            "flex max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) origin-(--transform-origin) flex-col rounded-lg border-(length:--surface-border-width) border-border bg-popover text-sm text-popover-foreground shadow-(--popup-shadow) outline-none motion-safe:transition-[opacity,scale] motion-safe:duration-150 motion-safe:data-ending-style:scale-95 motion-safe:data-ending-style:opacity-0 motion-safe:data-starting-style:scale-95 motion-safe:data-starting-style:opacity-0",
            className
          )}
        />
      </Primitive.Positioner>
    </Primitive.Portal>
  )
}

function ComboboxList({
  className,
  listLabel = "Options",
  ...props
}: Omit<Primitive.List.Props, "className"> & {
  className?: string
  /** Accessible name of the listbox. */
  listLabel?: string
}) {
  return (
    <Primitive.List
      aria-label={listLabel}
      data-slot="combobox-list"
      {...props}
      className={cn(
        "max-h-72 min-h-0 scroll-py-1 overflow-y-auto overscroll-contain p-1 data-empty:p-0",
        className
      )}
    />
  )
}

function ComboboxItem({
  className,
  children,
  ...props
}: Omit<Primitive.Item.Props, "className"> & { className?: string }) {
  return (
    <Primitive.Item
      data-slot="combobox-item"
      {...props}
      className={cn(
        "grid min-h-8 cursor-default grid-cols-[minmax(0,1fr)_1rem] items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50",
        className
      )}
    >
      <span className="min-w-0 wrap-anywhere">{children}</span>
      <Primitive.ItemIndicator>
        <IconCheck aria-hidden="true" className="size-4" />
      </Primitive.ItemIndicator>
    </Primitive.Item>
  )
}

function ComboboxGroup({
  className,
  ...props
}: Omit<Primitive.Group.Props, "className"> & { className?: string }) {
  return (
    <Primitive.Group
      data-slot="combobox-group"
      {...props}
      className={cn("min-w-0", className)}
    />
  )
}

function ComboboxLabel({
  className,
  ...props
}: Omit<Primitive.GroupLabel.Props, "className"> & { className?: string }) {
  return (
    <Primitive.GroupLabel
      data-slot="combobox-label"
      {...props}
      className={cn(
        "px-2 py-1.5 text-xs font-medium wrap-anywhere text-muted-foreground",
        className
      )}
    />
  )
}

const statusStyles =
  "text-sm wrap-anywhere text-muted-foreground [&:not(:empty)]:px-3 [&:not(:empty)]:py-2"

function ComboboxEmpty({
  className,
  children,
  emptyLabel = "No options found",
  ...props
}: Omit<Primitive.Empty.Props, "className"> & {
  className?: string
  /** Fallback content when there are no matches. Pass null as children to suppress it. */
  emptyLabel?: string
}) {
  return (
    <Primitive.Empty
      data-slot="combobox-empty"
      {...props}
      className={cn(statusStyles, className)}
    >
      {children === undefined ? emptyLabel : children}
    </Primitive.Empty>
  )
}

function ComboboxStatus({
  className,
  children,
  loading,
  loadingLabel = "Loading options",
  ...props
}: Omit<Primitive.Status.Props, "className"> & {
  className?: string
  loading?: boolean
  loadingLabel?: string
}) {
  return (
    <Primitive.Status
      data-slot="combobox-status"
      {...props}
      className={cn(statusStyles, className)}
    >
      {loading ? loadingLabel : children}
    </Primitive.Status>
  )
}

function ComboboxSeparator({
  className,
  ...props
}: Omit<Primitive.Separator.Props, "className"> & { className?: string }) {
  return (
    <Primitive.Separator
      data-slot="combobox-separator"
      {...props}
      className={cn("my-1 h-px bg-border", className)}
    />
  )
}

function ComboboxChips({
  className,
  size = "default",
  ...props
}: Omit<Primitive.Chips.Props, "className"> & {
  className?: string
  size?: "sm" | "default" | "lg"
}) {
  return (
    <Primitive.Chips
      data-slot="combobox-chips"
      {...props}
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-1 rounded-md border-(length:--control-border-width) border-input bg-background px-2 py-1 text-sm shadow-(--control-shadow) focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/50 has-aria-invalid:border-destructive has-[:disabled]:bg-muted motion-safe:transition-colors",
        size === "sm" ? "min-h-8" : size === "lg" ? "min-h-10" : "min-h-9",
        className
      )}
    />
  )
}

function ComboboxChip({
  className,
  children,
  showRemove = true,
  removeLabel = "Remove selection",
  ...props
}: Omit<Primitive.Chip.Props, "className"> & {
  className?: string
  showRemove?: boolean
  /** Accessible name of the remove button. Include the selected item for multiple chips. */
  removeLabel?: string
}) {
  return (
    <Primitive.Chip
      data-slot="combobox-chip"
      {...props}
      className={cn(
        "inline-flex min-h-6 max-w-full min-w-0 items-center gap-1 rounded-sm bg-muted ps-2 pe-1 text-sm font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none data-disabled:opacity-50",
        className
      )}
    >
      <span className="min-w-0 wrap-anywhere">{children}</span>
      {showRemove && (
        <Primitive.ChipRemove
          aria-label={removeLabel}
          render={<Button variant="ghost" size="icon-xs" />}
          data-slot="combobox-chip-remove"
          className="shadow-none"
        >
          <IconX aria-hidden="true" />
        </Primitive.ChipRemove>
      )}
    </Primitive.Chip>
  )
}

function ComboboxChipsInput({
  className,
  ...props
}: Omit<Primitive.Input.Props, "className"> & { className?: string }) {
  return (
    <Primitive.Input
      data-slot="combobox-chip-input"
      {...props}
      className={cn(
        "min-w-12 flex-1 bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-muted-foreground",
        className
      )}
    />
  )
}

function useComboboxAnchor() {
  return useRef<HTMLDivElement>(null)
}

export {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxClear,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxSeparator,
  ComboboxStatus,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
}
