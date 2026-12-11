"use client"

import { IconCheck, IconCopy, IconExclamationCircle } from "@tabler/icons-react"
import { useEffect, useRef, useState } from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { cn } from "@athene-x/ui/lib/utils"

type CopyStatus = "copying" | "copied" | "error"

function CodeBlockCopyButton({
  value,
  copyLabel = "Copy code",
  copyingLabel = "Copying code",
  copiedLabel = "Copied",
  errorLabel = "Could not copy code",
  variant = "ghost",
  size = "icon",
  className,
  onClick,
  disabled,
  ...props
}: Omit<
  React.ComponentProps<typeof Button>,
  "value" | "children" | "loading"
> & {
  /** Exact text to copy to the clipboard, including whitespace. */
  value: string
  copyLabel?: string
  copyingLabel?: string
  copiedLabel?: string
  errorLabel?: string
}) {
  const request = useRef(0)
  const [result, setResult] = useState<{ value: string; status: CopyStatus }>()
  const status = result?.value === value ? result?.status : undefined
  const busy = status === "copying"
  const Icon =
    status === "copied"
      ? IconCheck
      : status === "error"
        ? IconExclamationCircle
        : IconCopy

  useEffect(() => {
    if (!result || result.status === "copying") return
    const timeout = setTimeout(() => {
      setResult((current) => (current === result ? undefined : current))
    }, 2400)
    return () => clearTimeout(timeout)
  }, [result])

  async function copy() {
    const current = ++request.current
    setResult({ value, status: "copying" })
    try {
      await navigator.clipboard.writeText(value)
      if (current === request.current) setResult({ value, status: "copied" })
    } catch {
      if (current === request.current) setResult({ value, status: "error" })
    }
  }

  return (
    <>
      <Button
        // The live region below announces the outcome, so the name stays put
        // and screen readers hear "Copied" once rather than twice.
        aria-label={busy ? copyingLabel : copyLabel}
        data-slot="code-block-copy-button"
        data-copied={status === "copied" || undefined}
        {...props}
        variant={variant}
        size={size}
        disabled={disabled || busy || value.length === 0}
        focusableWhenDisabled={props.focusableWhenDisabled ?? busy}
        className={cn("shrink-0 motion-reduce:transition-none", className)}
        onClick={(event) => {
          onClick?.(event)
          if (!event.defaultPrevented) void copy()
        }}
      >
        <Icon aria-hidden="true" />
      </Button>
      <output
        className={
          status === "error"
            ? "max-w-full text-sm wrap-anywhere text-muted-foreground"
            : "sr-only"
        }
      >
        {status === "copied"
          ? copiedLabel
          : status === "error"
            ? errorLabel
            : null}
      </output>
    </>
  )
}

export { CodeBlockCopyButton }
