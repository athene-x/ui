import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

const sizes = {
  sm: "size-7 text-xs",
  default: "size-9 text-sm",
  lg: "size-11 text-base",
}

type AvatarSize = keyof typeof sizes

type AvatarProps = Omit<AvatarPrimitive.Root.Props, "className"> & {
  className?: string
  size?: AvatarSize
  /** Accessible name that stays available while the image loads or falls back. */
  label?: string
  /** Hide the avatar from assistive technology if the person's name is adjacent. */
  decorative?: boolean
}

function Avatar({
  className,
  size = "default",
  label,
  decorative,
  ...props
}: AvatarProps) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-size={size}
      role={label && !decorative ? "img" : undefined}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      {...props}
      className={cn(
        "group/avatar relative inline-flex shrink-0 rounded-full bg-muted align-middle text-foreground",
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border-(length:--control-border-width) after:border-border",
        sizes[size],
        className
      )}
    />
  )
}

function AvatarImage({
  className,
  alt = "",
  ...props
}: Omit<AvatarPrimitive.Image.Props, "className"> & { className?: string }) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      alt={alt}
      {...props}
      className={cn(
        "absolute inset-0 size-full rounded-[inherit] object-cover data-error:invisible data-loading:invisible",
        className
      )}
    />
  )
}

function AvatarFallback({
  className,
  ...props
}: Omit<AvatarPrimitive.Fallback.Props, "className"> & {
  className?: string
}) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      {...props}
      className={cn(
        "grid size-full place-items-center overflow-hidden rounded-[inherit] px-0.5 leading-none font-(weight:--control-font-weight) whitespace-nowrap [&>svg]:size-1/2",
        className
      )}
    />
  )
}

type AvatarBadgeProps = React.ComponentProps<"span"> & {
  /** The containing avatar or adjacent text should describe the status. */
  variant?: "success" | "warning"
}

function AvatarBadge({
  className,
  variant = "success",
  ...props
}: AvatarBadgeProps) {
  return (
    <span
      aria-hidden="true"
      data-slot="avatar-badge"
      {...props}
      className={cn(
        "absolute end-0 bottom-0 z-1 size-2.5 rounded-full ring-2 ring-background group-data-[size=lg]/avatar:size-3",
        variant === "warning" ? "bg-warning" : "bg-success",
        className
      )}
    />
  )
}

function AvatarGroup({
  className,
  label,
  ...props
}: React.ComponentProps<"div"> & {
  /** Accessible name for the group of avatars. */
  label?: string
}) {
  return (
    <div
      data-slot="avatar-group"
      role={label ? "group" : undefined}
      aria-label={label}
      {...props}
      className={cn(
        "inline-flex max-w-full flex-wrap items-center [&>*]:ring-2 [&>*]:ring-background [&>*]:focus-within:z-10 [&>*+*]:-ms-2",
        className
      )}
    />
  )
}

function AvatarGroupCount({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"span"> & { size?: AvatarSize }) {
  return (
    <span
      data-slot="avatar-group-count"
      {...props}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full bg-muted font-(weight:--control-font-weight) text-foreground",
        sizes[size],
        className
      )}
    />
  )
}

export {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
}
