"use client"

import { cva } from "class-variance-authority"
import { Command as CommandPrimitive } from "cmdk"
import { cn } from "cn"
import * as React from "react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@athene-x/ui/components/dialog"
import {
  InputGroup,
  InputGroupAddon,
} from "@athene-x/ui/components/input-group"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

// Our name goes through cva because the style transform only resolves a cn-*
// name that is a plain string. The rule sits on the command and reaches the
// items by their data-slot.
const commandVariants = cva("", {
  variants: {
    spacing: {
      default: "",
      sm: "cn-command-spacing-sm",
    },
  },
})

function Command({
  className,
  spacing,
  ...props
}: React.ComponentProps<typeof CommandPrimitive> & {
  /** Padding of the items: `sm` is one step under the default. */
  spacing?: "default" | "sm"
}) {
  return (
    <CommandPrimitive
      data-slot="command"
      data-spacing={spacing}
      className={cn(
        "cn-command flex size-full flex-col overflow-hidden",
        commandVariants({ spacing }),
        className
      )}
      {...props}
    />
  )
}

function CommandDialog({
  title = "Command Palette",
  description = "Search for a command to run...",
  children,
  className,
  showCloseButton = false,
  trigger,
  width,
  closeLabel,
  initialFocus,
  finalFocus,
  ...props
}: Omit<React.ComponentProps<typeof Dialog>, "children"> & {
  title?: string
  description?: string
  className?: string
  showCloseButton?: boolean
  children: React.ReactNode
  /** A button that opens the dialog and gets the focus back when it closes. */
  trigger?: React.ReactElement
} & Pick<
    React.ComponentProps<typeof DialogContent>,
    "width" | "closeLabel" | "initialFocus" | "finalFocus"
  >) {
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  return (
    <Dialog {...props}>
      {trigger && <DialogTrigger ref={triggerRef} render={trigger} />}
      <DialogHeader className="sr-only">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogContent
        className={cn(
          "cn-command-dialog top-1/3 translate-y-0 overflow-hidden p-0",
          className
        )}
        showCloseButton={showCloseButton}
        width={width}
        closeLabel={closeLabel}
        initialFocus={initialFocus}
        // With a trigger, the focus returns to it however the dialog opened.
        finalFocus={finalFocus ?? (trigger ? triggerRef : undefined)}
      >
        {children}
      </DialogContent>
    </Dialog>
  )
}

function CommandInput({
  className,
  groupClassName,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Input> & {
  /** Class name of the box around the input; `className` styles the input. */
  groupClassName?: string
}) {
  return (
    <div data-slot="command-input-wrapper" className="cn-command-input-wrapper">
      <InputGroup className={cn("cn-command-input-group", groupClassName)}>
        <CommandPrimitive.Input
          data-slot="command-input"
          className={cn(
            "cn-command-input outline-hidden disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
          {...props}
        />
        <InputGroupAddon>
          <IconPlaceholder
            lucide="SearchIcon"
            tabler="IconSearch"
            hugeicons="SearchIcon"
            phosphor="MagnifyingGlassIcon"
            remixicon="RiSearchLine"
            className="cn-command-input-icon"
          />
        </InputGroupAddon>
      </InputGroup>
    </div>
  )
}

function CommandList({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn(
        "cn-command-list overflow-x-hidden overflow-y-auto",
        className
      )}
      {...props}
    />
  )
}

function CommandEmpty({
  className,
  children,
  emptyLabel,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Empty> & {
  /** The message when there are no children. */
  emptyLabel?: string
}) {
  // toArray drops null and booleans, so `{false}` falls back to the label.
  const content = React.Children.toArray(children).length
    ? children
    : emptyLabel
  const parts = React.Children.toArray(content)
  // a11y: a listbox that holds only text fails axe (aria-required-children),
  // so text becomes a disabled option, outside cmdk's selection. An element
  // stays as upstream has it: inside an option, a button or link would be
  // lost to screen readers.
  const textOnly =
    parts.length > 0 &&
    parts.every((part) => typeof part !== "object") &&
    parts.join("") !== ""
  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      className={cn("cn-command-empty", className)}
      {...props}
    >
      {textOnly ? (
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an <option> is only valid in a <select>
        <div role="option" aria-disabled="true" aria-selected={false}>
          {content}
        </div>
      ) : (
        content
      )}
    </CommandPrimitive.Empty>
  )
}

/**
 * A progress line for results that are on their way. Render it beside
 * CommandList, not inside: a listbox cannot hold a progressbar.
 */
function CommandLoading({
  className,
  children,
  loadingLabel = "Loading commands",
  label = loadingLabel,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Loading> & {
  /** The message, and the accessible name of the progressbar. */
  loadingLabel?: string
}) {
  return (
    <CommandPrimitive.Loading
      data-slot="command-loading"
      label={label}
      // The empty message's look: both are a status line under the input.
      className={cn("cn-command-empty", className)}
      {...props}
    >
      {children ?? loadingLabel}
    </CommandPrimitive.Loading>
  )
}

function CommandGroup({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={cn("cn-command-group", className)}
      {...props}
    />
  )
}

function CommandSeparator({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Separator>) {
  return (
    <CommandPrimitive.Separator
      data-slot="command-separator"
      className={cn("cn-command-separator", className)}
      {...props}
    />
  )
}

function CommandItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        "cn-command-item group/command-item data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      )}
      {...props}
    >
      {children}
      <IconPlaceholder
        lucide="CheckIcon"
        tabler="IconCheck"
        hugeicons="Tick02Icon"
        phosphor="CheckIcon"
        remixicon="RiCheckLine"
        className="cn-command-item-indicator ml-auto opacity-0 group-has-data-[slot=command-shortcut]/command-item:hidden group-data-[checked=true]/command-item:opacity-100"
      />
    </CommandPrimitive.Item>
  )
}

function CommandShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="command-shortcut"
      className={cn("cn-command-shortcut", className)}
      {...props}
    />
  )
}

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
  CommandLoading,
}
