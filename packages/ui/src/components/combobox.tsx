"use client"

import { Combobox as ComboboxPrimitive } from "@base-ui/react"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@athene-x/ui/components/input-group"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

const Combobox = ComboboxPrimitive.Root

function ComboboxValue({ ...props }: ComboboxPrimitive.Value.Props) {
  return <ComboboxPrimitive.Value data-slot="combobox-value" {...props} />
}

function ComboboxTrigger({
  className,
  children,
  openLabel,
  ...props
}: ComboboxPrimitive.Trigger.Props & {
  /** Accessible name of the trigger (its `aria-label`). */
  openLabel?: string
}) {
  return (
    <ComboboxPrimitive.Trigger
      data-slot="combobox-trigger"
      className={cn("cn-combobox-trigger", className)}
      aria-label={openLabel}
      {...props}
    >
      {children}
      <IconPlaceholder
        lucide="ChevronDownIcon"
        tabler="IconChevronDown"
        hugeicons="ArrowDown01Icon"
        phosphor="CaretDownIcon"
        remixicon="RiArrowDownSLine"
        className="cn-combobox-trigger-icon pointer-events-none"
      />
    </ComboboxPrimitive.Trigger>
  )
}

function ComboboxClear({
  className,
  clearLabel,
  ...props
}: ComboboxPrimitive.Clear.Props & {
  /** Accessible name of the clear button (its `aria-label`). */
  clearLabel?: string
}) {
  return (
    <ComboboxPrimitive.Clear
      data-slot="combobox-clear"
      render={<InputGroupButton variant="ghost" size="icon-xs" />}
      className={cn("cn-combobox-clear", className)}
      aria-label={clearLabel}
      {...props}
    >
      <IconPlaceholder
        lucide="XIcon"
        tabler="IconX"
        hugeicons="Cancel01Icon"
        phosphor="XIcon"
        remixicon="RiCloseLine"
        className="cn-combobox-clear-icon pointer-events-none"
      />
    </ComboboxPrimitive.Clear>
  )
}

function ComboboxInput({
  className,
  children,
  disabled = false,
  showTrigger = true,
  showClear = false,
  controlSize = "default",
  inputClassName,
  openLabel,
  clearLabel,
  ...props
}: ComboboxPrimitive.Input.Props & {
  showTrigger?: boolean
  showClear?: boolean
  /** Height, as `InputGroup`'s `size`. `lg` is as high as a `Button` of size `lg`. */
  controlSize?: "default" | "lg"
  /** Class name of the `<input>`. `className` styles the whole group. */
  inputClassName?: string
  /** Accessible name of the trigger button. */
  openLabel?: string
  /** Accessible name of the clear button. */
  clearLabel?: string
}) {
  // Ours: `controlSize` is the group's height; upstream's `size` stays the
  // HTML attribute (character width) and still reaches the <input>.
  return (
    <InputGroup
      className={cn("cn-combobox-input w-auto", className)}
      size={controlSize}
    >
      <ComboboxPrimitive.Input
        render={<InputGroupInput disabled={disabled} />}
        className={inputClassName}
        {...props}
      />
      <InputGroupAddon align="inline-end">
        {showTrigger && (
          <InputGroupButton
            size="icon-xs"
            variant="ghost"
            render={<ComboboxTrigger openLabel={openLabel} />}
            data-slot="input-group-button"
            className="group-has-data-[slot=combobox-clear]/input-group:hidden data-pressed:bg-transparent"
            disabled={disabled}
          />
        )}
        {showClear && (
          <ComboboxClear disabled={disabled} clearLabel={clearLabel} />
        )}
      </InputGroupAddon>
      {children}
    </InputGroup>
  )
}

function ComboboxContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset = 0,
  anchor,
  collisionPadding,
  positionMethod,
  container,
  keepMounted,
  ...props
}: ComboboxPrimitive.Popup.Props &
  Pick<
    ComboboxPrimitive.Positioner.Props,
    "side" | "align" | "sideOffset" | "alignOffset" | "anchor"
  > &
  Pick<
    ComboboxPrimitive.Positioner.Props,
    "collisionPadding" | "positionMethod"
  > &
  Pick<ComboboxPrimitive.Portal.Props, "container" | "keepMounted">) {
  // Ours: collisionPadding, positionMethod, container and keepMounted pass
  // on with Base UI's defaults.
  return (
    <ComboboxPrimitive.Portal container={container} keepMounted={keepMounted}>
      <ComboboxPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        collisionPadding={collisionPadding}
        positionMethod={positionMethod}
        className="isolate z-50"
      >
        <ComboboxPrimitive.Popup
          data-slot="combobox-content"
          data-chips={!!anchor}
          className={cn(
            "cn-combobox-content cn-combobox-content-logical cn-menu-target cn-menu-translucent group/combobox-content relative max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) min-w-[calc(var(--anchor-width)+--spacing(7))] origin-(--transform-origin) data-[chips=true]:min-w-(--anchor-width)",
            className
          )}
          {...props}
        />
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  )
}

function ComboboxList({
  className,
  listLabel,
  ...props
}: ComboboxPrimitive.List.Props & {
  /** Accessible name of the list (its `aria-label`). */
  listLabel?: string
}) {
  return (
    <ComboboxPrimitive.List
      data-slot="combobox-list"
      className={cn(
        "cn-combobox-list overflow-y-auto overscroll-contain",
        className
      )}
      aria-label={listLabel}
      {...props}
    />
  )
}

function ComboboxItem({
  className,
  children,
  ...props
}: ComboboxPrimitive.Item.Props) {
  return (
    <ComboboxPrimitive.Item
      data-slot="combobox-item"
      className={cn(
        "cn-combobox-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      )}
      {...props}
    >
      {children}
      <ComboboxPrimitive.ItemIndicator
        render={<span className="cn-combobox-item-indicator" />}
      >
        <IconPlaceholder
          lucide="CheckIcon"
          tabler="IconCheck"
          hugeicons="Tick02Icon"
          phosphor="CheckIcon"
          remixicon="RiCheckLine"
          className="cn-combobox-item-indicator-icon pointer-events-none"
        />
      </ComboboxPrimitive.ItemIndicator>
    </ComboboxPrimitive.Item>
  )
}

function ComboboxGroup({ className, ...props }: ComboboxPrimitive.Group.Props) {
  return (
    <ComboboxPrimitive.Group
      data-slot="combobox-group"
      className={cn("cn-combobox-group", className)}
      {...props}
    />
  )
}

function ComboboxLabel({
  className,
  ...props
}: ComboboxPrimitive.GroupLabel.Props) {
  return (
    <ComboboxPrimitive.GroupLabel
      data-slot="combobox-label"
      className={cn("cn-combobox-label", className)}
      {...props}
    />
  )
}

function ComboboxCollection({ ...props }: ComboboxPrimitive.Collection.Props) {
  return (
    <ComboboxPrimitive.Collection data-slot="combobox-collection" {...props} />
  )
}

function ComboboxEmpty({
  className,
  children,
  emptyLabel,
  ...props
}: ComboboxPrimitive.Empty.Props & {
  /** Text when there are no children; `null` children show nothing. */
  emptyLabel?: string
}) {
  return (
    <ComboboxPrimitive.Empty
      data-slot="combobox-empty"
      className={cn("cn-combobox-empty", className)}
      {...props}
    >
      {children === undefined ? emptyLabel : children}
    </ComboboxPrimitive.Empty>
  )
}

// Ours: Base UI's live region for a list that loads. It stays rendered (a
// live region must not be display: none); its rule takes no room while empty.
function ComboboxStatus({
  className,
  children,
  loading = false,
  loadingLabel,
  ...props
}: ComboboxPrimitive.Status.Props & {
  /** Shows `loadingLabel` in place of the children. */
  loading?: boolean
  /** Text while `loading`. */
  loadingLabel?: string
}) {
  return (
    <ComboboxPrimitive.Status
      data-slot="combobox-status"
      className={cn("cn-combobox-status", className)}
      {...props}
    >
      {loading ? loadingLabel : children}
    </ComboboxPrimitive.Status>
  )
}

function ComboboxSeparator({
  className,
  ...props
}: ComboboxPrimitive.Separator.Props) {
  return (
    <ComboboxPrimitive.Separator
      data-slot="combobox-separator"
      className={cn("cn-combobox-separator", className)}
      {...props}
    />
  )
}

// Ours: the height goes through cva because the style transform only resolves
// a cn-* name that is a plain string, not one behind a condition. It comes
// after upstream's classes and before the caller's className.
const comboboxChipsVariants = cva("", {
  variants: {
    size: {
      default: "",
      lg: "cn-combobox-chips-size-lg",
    },
  },
})

function ComboboxChips({
  className,
  size = "default",
  ...props
}: React.ComponentPropsWithRef<typeof ComboboxPrimitive.Chips> &
  ComboboxPrimitive.Chips.Props & {
    /** Minimum height. `lg` is as high as a `Button` of size `lg`. */
    size?: "default" | "lg"
  }) {
  return (
    <ComboboxPrimitive.Chips
      data-slot="combobox-chips"
      className={cn(
        "cn-combobox-chips",
        comboboxChipsVariants({ size }),
        className
      )}
      {...props}
    />
  )
}

function ComboboxChip({
  className,
  children,
  showRemove = true,
  removeLabel,
  ...props
}: ComboboxPrimitive.Chip.Props & {
  showRemove?: boolean
  /** Accessible name of the remove button (its `aria-label`). */
  removeLabel?: string
}) {
  return (
    <ComboboxPrimitive.Chip
      data-slot="combobox-chip"
      className={cn(
        "cn-combobox-chip has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
      {showRemove && (
        <ComboboxPrimitive.ChipRemove
          render={<Button variant="ghost" size="icon-xs" />}
          className="cn-combobox-chip-remove"
          data-slot="combobox-chip-remove"
          aria-label={removeLabel}
        >
          <IconPlaceholder
            lucide="XIcon"
            tabler="IconX"
            hugeicons="Cancel01Icon"
            phosphor="XIcon"
            remixicon="RiCloseLine"
            className="cn-combobox-chip-indicator-icon pointer-events-none"
          />
        </ComboboxPrimitive.ChipRemove>
      )}
    </ComboboxPrimitive.Chip>
  )
}

function ComboboxChipsInput({
  className,
  ...props
}: ComboboxPrimitive.Input.Props) {
  return (
    <ComboboxPrimitive.Input
      data-slot="combobox-chip-input"
      className={cn(
        "cn-combobox-chip-input min-w-16 flex-1 outline-none",
        className
      )}
      {...props}
    />
  )
}

function useComboboxAnchor() {
  return React.useRef<HTMLDivElement | null>(null)
}

export {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxCollection,
  ComboboxEmpty,
  ComboboxSeparator,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipsInput,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
  ComboboxClear,
  ComboboxStatus,
}
