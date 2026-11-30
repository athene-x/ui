"use client"

import { IconSearch } from "@tabler/icons-react"
import { Command as Primitive } from "cmdk"
import { useRef } from "react"
import type * as React from "react"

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
  InputGroupInput,
} from "@athene-x/ui/components/input-group"
import { cn } from "@athene-x/ui/lib/utils"

type CommandSize = "sm" | "default"

function Command({
  className,
  size = "default",
  label = "Search commands",
  ...props
}: React.ComponentProps<typeof Primitive> & {
  /** Padding and item height. */
  size?: CommandSize
}) {
  return (
    <Primitive
      data-slot="command"
      data-size={size}
      label={label}
      {...props}
      className={cn(
        "group/command flex min-h-0 w-full min-w-0 flex-col gap-2 rounded-lg border-(length:--surface-border-width) border-border bg-popover text-sm text-popover-foreground shadow-(--surface-shadow) in-data-[command-dialog]:border-0 in-data-[command-dialog]:bg-transparent in-data-[command-dialog]:shadow-none",
        size === "sm" ? "p-4" : "p-6",
        className
      )}
    />
  )
}

function CommandDialog({
  title,
  titleLabel = title ?? "Command palette",
  description,
  descriptionLabel = description ??
    "Search for a command and press Enter to run it.",
  trigger,
  className,
  children,
  size = "default",
  showCloseButton = true,
  closeLabel,
  initialFocus,
  finalFocus,
  ...props
}: Omit<React.ComponentProps<typeof Dialog>, "children"> & {
  /** Accessible title of the dialog. */
  titleLabel?: string
  /** Accessible description of how to use the dialog. */
  descriptionLabel?: string
  /** Accessible title. Prefer titleLabel. */
  title?: string
  /** Accessible description. Prefer descriptionLabel. */
  description?: string
  /** Element that opens the dialog and receives focus on dismissal. */
  trigger?: React.ReactElement
  className?: string
  children: React.ReactNode
} & Pick<
    React.ComponentProps<typeof DialogContent>,
    "size" | "showCloseButton" | "closeLabel" | "initialFocus" | "finalFocus"
  >) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  return (
    <Dialog {...props}>
      {trigger && <DialogTrigger ref={triggerRef} render={trigger} />}
      <DialogContent
        data-command-dialog=""
        data-show-close={showCloseButton || undefined}
        size={size}
        showCloseButton={showCloseButton}
        closeLabel={closeLabel}
        initialFocus={initialFocus}
        finalFocus={finalFocus ?? (trigger ? triggerRef : undefined)}
        className={cn(
          "[&>[data-slot=dialog-layout]]:gap-0 [&>[data-slot=dialog-layout]]:py-0",
          className
        )}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{titleLabel}</DialogTitle>
          <DialogDescription>{descriptionLabel}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

function CommandInput({
  className,
  asChild,
  children,
  inputClassName,
  ...props
}: React.ComponentProps<typeof Primitive.Input> & {
  /** Class name of the text input. The className prop styles the whole group. */
  inputClassName?: string
}) {
  return (
    <InputGroup
      className={cn(
        "shrink-0 group-data-[size=sm]/command:[--input-group-height:--spacing(8)] in-data-[show-close]:me-10 in-data-[show-close]:w-auto in-data-[show-close]:pe-0",
        className
      )}
    >
      <InputGroupAddon>
        <IconSearch aria-hidden="true" />
      </InputGroupAddon>
      <Primitive.Input
        asChild
        data-slot="command-input"
        {...props}
        className={cn(inputClassName)}
      >
        {asChild ? children : <InputGroupInput />}
      </Primitive.Input>
    </InputGroup>
  )
}

function CommandList({
  className,
  label = "Matching commands",
  ...props
}: React.ComponentProps<typeof Primitive.List>) {
  return (
    <Primitive.List
      label={label}
      data-slot="command-list"
      {...props}
      className={cn(
        "max-h-[min(22rem,50dvh)] min-h-0 scroll-py-1 overflow-y-auto overscroll-contain rounded-md outline-none",
        className
      )}
    />
  )
}

const statusClassName =
  "px-2 py-4 text-center text-sm wrap-anywhere text-muted-foreground"

function CommandEmpty({
  className,
  children,
  asChild,
  emptyLabel = "No commands found",
  ...props
}: React.ComponentProps<typeof Primitive.Empty> & {
  /** Message shown when the query has no matches. */
  emptyLabel?: string
}) {
  return (
    <Primitive.Empty
      asChild
      data-slot="command-empty"
      {...props}
      className={cn(statusClassName, className)}
    >
      {asChild ? (
        children
      ) : (
        <div>
          {/* The empty row is a disabled option in the listbox, outside cmdk's selection model. */}
          {/* oxlint-disable jsx-a11y/prefer-tag-over-role */}
          <div role="option" aria-disabled="true" aria-selected={false}>
            {children ?? emptyLabel}
          </div>
          {/* oxlint-enable jsx-a11y/prefer-tag-over-role */}
        </div>
      )}
    </Primitive.Empty>
  )
}

/** Render beside CommandList and mark the list busy while results are loading. */
function CommandLoading({
  className,
  children,
  loadingLabel = "Loading commands",
  label = loadingLabel,
  ...props
}: React.ComponentProps<typeof Primitive.Loading> & {
  /** Message shown while commands are being loaded. */
  loadingLabel?: string
}) {
  return (
    <Primitive.Loading
      label={label}
      data-slot="command-loading"
      {...props}
      className={cn(statusClassName, className)}
    >
      {children ?? loadingLabel}
    </Primitive.Loading>
  )
}

function CommandGroup({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Group>) {
  return (
    <Primitive.Group
      data-slot="command-group"
      {...props}
      className={cn(
        "min-w-0 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground",
        className
      )}
    />
  )
}

function CommandItem({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Item>) {
  return (
    <Primitive.Item
      data-slot="command-item"
      {...props}
      className={cn(
        "group/command-item flex min-h-9 min-w-0 cursor-default flex-wrap items-center gap-x-2 gap-y-1 rounded-md px-2 py-1.5 text-sm wrap-anywhere outline-none select-none group-data-[size=sm]/command:min-h-8 data-[disabled=true]:opacity-50 data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground [&>svg]:size-4 [&>svg]:shrink-0",
        className
      )}
    />
  )
}

function CommandSeparator({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Separator>) {
  return (
    <Primitive.Separator
      data-slot="command-separator"
      {...props}
      className={cn("my-1 h-px bg-border", className)}
    />
  )
}

function CommandShortcut({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="command-shortcut"
      {...props}
      className={cn(
        "ms-auto shrink-0 font-mono text-xs text-muted-foreground group-data-[selected=true]/command-item:text-accent-foreground",
        className
      )}
    />
  )
}

export {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandLoading,
  CommandSeparator,
  CommandShortcut,
}
