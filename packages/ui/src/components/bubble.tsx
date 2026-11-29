import { cloneElement, type ComponentProps, type ReactElement } from "react"

import { cn } from "@athene-x/ui/lib/utils"

const variants = {
  default:
    "[--bubble-bg:var(--primary)] [--bubble-fg:var(--primary-foreground)]",
  secondary:
    "[--bubble-bg:var(--secondary)] [--bubble-fg:var(--secondary-foreground)]",
  muted: "[--bubble-bg:var(--muted)]",
  tinted:
    "[--bubble-bg:color-mix(in_oklab,var(--primary)_12%,var(--background))]",
  outline: "[--bubble-border:var(--border)] [--bubble-bg:var(--background)]",
  ghost: "[--bubble-bg:transparent]",
  destructive:
    "[--bubble-bg:color-mix(in_oklab,var(--destructive)_12%,var(--background))] [--bubble-fg:color-mix(in_oklab,var(--destructive)_75%,var(--foreground))]",
}

function BubbleGroup({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="bubble-group"
      {...props}
      className={cn("flex min-w-0 flex-col gap-3", className)}
    />
  )
}

function Bubble({
  variant = "default",
  align,
  size = "default",
  className,
  ...props
}: ComponentProps<"div"> & {
  variant?: keyof typeof variants
  /** Logical alignment. Can inherit alignment from a surrounding Message. */
  align?: "start" | "end"
  /** Padding around the content. */
  size?: "sm" | "default"
}) {
  return (
    <div
      data-slot="bubble"
      data-variant={variant}
      data-align={align}
      data-size={size}
      {...props}
      className={cn(
        "group/bubble flex w-fit max-w-[min(92%,42rem)] min-w-0 flex-col gap-1 self-start group-data-[align=end]/message:not-data-[align=start]:self-end data-[align=end]:self-end data-[variant=ghost]:max-w-full",
        variants[variant],
        className
      )}
    />
  )
}

function BubbleContent({
  className,
  children,
  render,
  ...props
}: ComponentProps<"div"> & {
  /** Use a semantic element, link, or button in place of the default div. */
  render?: ReactElement<{ className?: string; children?: React.ReactNode }>
}) {
  const elementProps = {
    "data-slot": "bubble-content",
    ...props,
    className: cn(
      "max-w-full min-w-0 rounded-xl border-(length:--surface-border-width) border-[var(--bubble-border,transparent)] bg-[var(--bubble-bg,var(--background))] p-6 text-start text-sm/relaxed wrap-anywhere text-[color:var(--bubble-fg,var(--foreground))] shadow-(--surface-shadow) group-data-[size=sm]/bubble:p-4 group-data-[variant=ghost]/bubble:border-0 group-data-[variant=ghost]/bubble:p-0 group-data-[variant=ghost]/bubble:shadow-none",
      "[&:is(a,button)]:outline-none [&:is(a,button)]:hover:brightness-95 [&:is(a,button)]:focus-visible:ring-2 [&:is(a,button)]:focus-visible:ring-ring [&:is(a,button)]:focus-visible:ring-offset-2 [&:is(a,button)]:motion-safe:transition-[filter] dark:[&:is(a,button)]:hover:brightness-110",
      className,
      render?.props.className
    ),
    children: children ?? render?.props.children,
  }

  return render ? cloneElement(render, elementProps) : <div {...elementProps} />
}

function BubbleReactions({
  align = "end",
  side = "bottom",
  className,
  ...props
}: ComponentProps<"div"> & {
  /** Logical alignment of the reaction cluster. */
  align?: "start" | "end"
  /** Places reactions above or below the message. */
  side?: "top" | "bottom"
}) {
  return (
    <div
      data-slot="bubble-reactions"
      data-align={align}
      data-side={side}
      {...props}
      className={cn(
        "inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-full border-(length:--surface-border-width) border-border bg-card px-2 py-1 text-sm wrap-anywhere text-card-foreground",
        align === "end" ? "self-end" : "self-start",
        side === "top" && "order-first",
        className
      )}
    />
  )
}

export { Bubble, BubbleContent, BubbleGroup, BubbleReactions }
