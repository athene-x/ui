"use client"

import { cva } from "class-variance-authority"
import { cn } from "cn"
import { OTPInput, OTPInputContext } from "input-otp"
import * as React from "react"

import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { warnOnce } from "@athene-x/ui/lib/warn"

// Ours: the slot size goes through cva because the style transform only
// resolves a cn-* name that is a plain string, not one behind a condition.
// The name is on the container and reaches the slots with a selector, so a
// class on a slot does not win over it. `size` stays the HTML attribute
// (character width), so the prop is `controlSize`.
const inputOTPVariants = cva("", {
  variants: {
    controlSize: {
      default: "",
      lg: "cn-input-otp-control-size-lg",
    },
  },
})

function InputOTP({
  className,
  containerClassName,
  controlSize = "default",
  codeLabel,
  ...props
}: React.ComponentProps<typeof OTPInput> & {
  containerClassName?: string
  /** Slot size. `lg` is as high as a `Button` of size `lg`. */
  controlSize?: "default" | "lg"
  /** Accessible name of the input (its `aria-label`). */
  codeLabel?: string
}) {
  const { id } = props
  const named =
    codeLabel !== undefined ||
    props["aria-label"] !== undefined ||
    props["aria-labelledby"] !== undefined
  // An input with an id is named by a <label htmlFor>; warn when none points
  // at it and nothing else names it.
  React.useEffect(() => {
    if (process.env.NODE_ENV === "production" || !id || named) return
    const input = document.getElementById(id)
    if (input instanceof HTMLInputElement && input.labels?.length === 0) {
      warnOnce(
        `InputOTP: the input with id "${id}" has no name. Point a <label htmlFor="${id}"> at it, or pass aria-label, aria-labelledby or codeLabel.`
      )
    }
  }, [id, named])

  return (
    <OTPInput
      data-slot="input-otp"
      containerClassName={cn(
        "cn-input-otp flex items-center has-disabled:opacity-50",
        inputOTPVariants({ controlSize }),
        containerClassName
      )}
      spellCheck={false}
      className={cn(
        "cn-input-otp-input disabled:cursor-not-allowed",
        className
      )}
      aria-label={codeLabel}
      {...props}
    />
  )
}

function InputOTPGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-otp-group"
      className={cn("cn-input-otp-group flex items-center", className)}
      {...props}
    />
  )
}

function InputOTPSlot({
  index,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  index: number
}) {
  const inputOTPContext = React.useContext(OTPInputContext)
  const { char, hasFakeCaret, isActive } = inputOTPContext?.slots[index] ?? {}

  return (
    <div
      data-slot="input-otp-slot"
      data-active={isActive}
      className={cn(
        "cn-input-otp-slot relative flex items-center justify-center data-[active=true]:z-10",
        className
      )}
      {...props}
    >
      {char}
      {hasFakeCaret && (
        <div className="cn-input-otp-caret pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="cn-input-otp-caret-line" />
        </div>
      )}
    </div>
  )
}

function InputOTPSeparator({ ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-otp-separator"
      className="cn-input-otp-separator flex items-center"
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- upstream: an <hr> would change its DOM
      role="separator"
      {...props}
    >
      <IconPlaceholder
        lucide="MinusIcon"
        tabler="IconMinus"
        hugeicons="MinusSignIcon"
        phosphor="MinusIcon"
        remixicon="RiSubtractLine"
      />
    </div>
  )
}

export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator }
