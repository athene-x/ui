"use client"

import { IconMinus } from "@tabler/icons-react"
import {
  OTPInput,
  OTPInputContext,
  REGEXP_ONLY_DIGITS,
  type OTPInputProps,
} from "input-otp"
import { useContext, useEffect } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"
import { warnOnce } from "@athene-x/ui/lib/warn"

type InputOTPProps = Omit<
  OTPInputProps,
  "children" | "render" | "maxLength" | "size"
> & {
  ref?: React.Ref<HTMLInputElement>
  /** Number of characters to enter. */
  maxLength?: number
  /** Accessible name used when there's no `aria-label`, `aria-labelledby` or `id` for a label to point at. */
  codeLabel?: string
  /** Slot height and width. */
  size?: "sm" | "default"
} & (
    | { render: NonNullable<OTPInputProps["render"]>; children?: never }
    | { render?: never; children?: React.ReactNode }
  )

function InputOTP({
  className,
  containerClassName,
  codeLabel = "Verification code",
  maxLength = 6,
  size = "default",
  children,
  render,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  ...props
}: InputOTPProps) {
  const { id } = props
  const named = ariaLabel !== undefined || labelledBy !== undefined
  // With an `id` the fallback name is left out for a label to take its
  // place, so without that label the input has no name at all.
  useEffect(() => {
    if (process.env.NODE_ENV === "production" || !id || named) return
    const input = document.getElementById(id)
    if (input instanceof HTMLInputElement && input.labels?.length === 0) {
      warnOnce(
        `InputOTP: the input with id "${id}" has no name. Point a <label htmlFor="${id}"> at it, or pass aria-label or aria-labelledby.`
      )
    }
  }, [id, named])

  const presentation = render
    ? { render }
    : {
        children: children ?? (
          <InputOTPGroup>
            {Array.from({ length: maxLength }, (_, index) => (
              <InputOTPSlot key={index} index={index} />
            ))}
          </InputOTPGroup>
        ),
      }

  return (
    <div
      dir="ltr"
      data-slot="input-otp-wrapper"
      data-size={size}
      className="group/input-otp min-w-0"
    >
      <OTPInput
        data-slot="input-otp"
        maxLength={maxLength}
        inputMode="numeric"
        pattern={REGEXP_ONLY_DIGITS}
        autoComplete="one-time-code"
        spellCheck={false}
        // The fallback name would override a <label htmlFor> pointing at `id`.
        aria-label={
          labelledBy
            ? undefined
            : (ariaLabel ?? (props.id ? undefined : codeLabel))
        }
        aria-labelledby={labelledBy}
        {...props}
        {...presentation}
        containerClassName={cn(
          "flex w-fit max-w-full flex-wrap items-center gap-2 has-disabled:cursor-not-allowed has-disabled:opacity-50",
          containerClassName
        )}
        className={cn("disabled:cursor-not-allowed", className)}
      />
    </div>
  )
}

function InputOTPGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-otp-group"
      {...props}
      className={cn("flex min-w-0 items-center gap-1", className)}
    />
  )
}

function InputOTPSlot({
  index,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  /** Zero-based position of this slot in the complete code. */
  index: number
}) {
  const slot = useContext(OTPInputContext)?.slots?.[index]

  return (
    <div
      data-slot="input-otp-slot"
      data-active={slot?.isActive ? "" : undefined}
      {...props}
      aria-hidden="true"
      className={cn(
        "relative grid aspect-square size-9 min-w-0 shrink place-items-center rounded-md border-(length:--control-border-width) border-input bg-background text-sm text-foreground tabular-nums shadow-(--control-shadow)",
        "group-data-[size=sm]/input-otp:size-8 data-active:z-1 data-active:border-ring data-active:ring-2 data-active:ring-ring/50",
        "group-has-aria-invalid/input-otp:border-destructive group-has-aria-invalid/input-otp:data-active:ring-destructive/40",
        className
      )}
    >
      {slot?.char ?? (
        <span className="text-muted-foreground">{slot?.placeholderChar}</span>
      )}
      {slot?.hasFakeCaret && (
        <span className="pointer-events-none absolute h-4 w-px bg-foreground motion-safe:animate-pulse" />
      )}
    </div>
  )
}

function InputOTPSeparator({
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "children">) {
  return (
    <span
      data-slot="input-otp-separator"
      {...props}
      aria-hidden="true"
      className={cn("inline-flex shrink-0 text-muted-foreground", className)}
    >
      <IconMinus className="size-4" />
    </span>
  )
}

export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator }
