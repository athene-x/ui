import { cloneElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

const tones = {
  default: "[--alert-color:var(--foreground)]",
  info: "[--alert-color:var(--brand)]",
  success: "[--alert-color:var(--success)]",
  warning: "[--alert-color:var(--warning)]",
  destructive: "[--alert-color:var(--destructive)]",
}

type AlertPartProps = React.ComponentProps<"div"> & {
  /** Element to render in place of the default div. */
  render?: React.ReactElement<{ className?: string }>
}

type AlertProps = AlertPartProps & {
  /** Visual treatment of the message. Use role to opt into live announcements. */
  tone?: keyof typeof tones
  /** Padding density. */
  size?: "default" | "sm"
  /** Decorative icon. The title or description should convey its meaning. */
  icon?: React.ReactNode
}

function renderPart(
  { className, render, ...props }: AlertPartProps,
  slot: string,
  baseClassName: string
) {
  const elementProps = {
    "data-slot": slot,
    ...props,
    className: cn(baseClassName, className, render?.props.className),
  }

  return render ? cloneElement(render, elementProps) : <div {...elementProps} />
}

function Alert({
  children,
  tone = "default",
  size = "default",
  icon,
  ...props
}: AlertProps) {
  return renderPart(
    {
      ...props,
      children: (
        <>
          {icon && (
            <span
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-[color:color-mix(in_oklab,var(--alert-color)_70%,var(--foreground))] [&>svg]:size-5"
            >
              {icon}
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1">{children}</div>
        </>
      ),
    },
    "alert",
    cn(
      "flex w-full min-w-0 gap-3 rounded-lg border-(length:--surface-border-width) border-(--alert-color)/30 bg-(--alert-color)/8 text-sm/relaxed wrap-anywhere text-foreground",
      size === "sm" ? "p-4" : "p-6",
      tones[tone]
    )
  )
}

function AlertTitle(props: AlertPartProps) {
  return renderPart(
    props,
    "alert-title",
    "font-heading text-base/snug font-semibold"
  )
}

function AlertDescription(props: AlertPartProps) {
  return renderPart(
    props,
    "alert-description",
    "[&_a]:underline [&_a]:underline-offset-3 [&_p+p]:mt-2"
  )
}

function AlertAction(props: AlertPartProps) {
  return renderPart(
    props,
    "alert-action",
    "mt-2 flex flex-wrap items-center gap-2"
  )
}

export { Alert, AlertTitle, AlertDescription, AlertAction }
