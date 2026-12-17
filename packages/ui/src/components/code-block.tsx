"use client"

import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

const codeBlockVariants = cva(
  "cn-code-block group/code-block relative flex w-full min-w-0 flex-col overflow-hidden",
  {
    variants: {
      variant: {
        default: "cn-code-block-variant-default",
        destructive: "cn-code-block-variant-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function CodeBlock({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof codeBlockVariants> & { size?: "default" | "sm" }) {
  return (
    <div
      data-slot="code-block"
      data-variant={variant}
      data-size={size}
      className={cn(codeBlockVariants({ variant }), className)}
      {...props}
    />
  )
}

function CodeBlockHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-header"
      className={cn(
        "cn-code-block-header flex min-w-0 shrink-0 items-center *:has-[>[data-slot=code-block-title]]:min-w-0",
        className
      )}
      {...props}
    />
  )
}

function CodeBlockTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-title"
      className={cn(
        "cn-code-block-title min-w-0 truncate [&_svg]:pointer-events-none [&_svg]:inline-block [&_svg]:align-middle",
        className
      )}
      {...props}
    />
  )
}

function CodeBlockActions({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-actions"
      className={cn(
        "cn-code-block-actions ms-auto flex shrink-0 items-center [[data-slot=code-block]>&]:absolute [[data-slot=code-block]>&]:z-10 [[data-slot=code-block]>&]:opacity-0 [[data-slot=code-block]>&]:transition-opacity [[data-slot=code-block]>&]:group-focus-within/code-block:opacity-100 [[data-slot=code-block]>&]:group-hover/code-block:opacity-100 [[data-slot=code-block]>&]:pointer-coarse:opacity-100",
        className
      )}
      {...props}
    />
  )
}

type CopyStatus = "copying" | "copied" | "error"

// Ours: the labels, the `copying` and `error` states, which exist only when
// their label is passed, and `resetOnValueChange`. Without them a copy behaves
// as upstream's.
function CodeBlockCopyButton({
  value,
  variant = "ghost",
  size = "icon-xs",
  className,
  onClick,
  copyLabel = "Copy",
  copiedLabel = "Copied",
  copyingLabel,
  errorLabel,
  resetOnValueChange = false,
  ...props
}: React.ComponentProps<typeof Button> & {
  value: string
  copyLabel?: string
  copiedLabel?: string
  copyingLabel?: string
  errorLabel?: string
  resetOnValueChange?: boolean
}) {
  const request = React.useRef(0)
  const [result, setResult] = React.useState<{
    value: string
    status: CopyStatus
  }>()
  const stale = resetOnValueChange && result?.value !== value
  const status = stale ? undefined : result?.status
  const copied = status === "copied"
  const copying = status === "copying"

  React.useEffect(() => {
    if (!result || result.status === "copying") {
      return
    }

    const timeout = setTimeout(() => setResult(undefined), 2000)
    return () => clearTimeout(timeout)
  }, [result])

  function copy() {
    const current = ++request.current
    // An unchanged result is kept, so that its timeout is not restarted.
    const show = (next: CopyStatus) =>
      setResult((last) =>
        last?.status === next && (!resetOnValueChange || last.value === value)
          ? last
          : { value, status: next }
      )

    // Without `errorLabel` a missing `navigator.clipboard` throws, as
    // upstream's; in an executor it fails like a write.
    const write =
      errorLabel === undefined
        ? navigator.clipboard.writeText(value)
        : new Promise<void>((resolve) =>
            resolve(navigator.clipboard.writeText(value))
          )

    if (copyingLabel !== undefined) {
      show("copying")
    } else if (status === "error") {
      setResult(undefined)
    }

    write.then(
      () => {
        // As upstream's, any write that succeeds shows "Copied"; with
        // `resetOnValueChange`, an older one may hold an older `value`.
        if (!resetOnValueChange || current === request.current) {
          show("copied")
        }
      },
      () => {
        if (current !== request.current) {
          return
        }
        if (errorLabel !== undefined) {
          show("error")
        } else if (copyingLabel !== undefined) {
          setResult(undefined)
        }
      }
    )
  }

  return (
    <>
      <Button
        data-slot="code-block-copy-button"
        data-copied={copied || undefined}
        variant={variant}
        size={size}
        aria-label={copied ? copiedLabel : copying ? copyingLabel : copyLabel}
        className={cn("cn-code-block-copy-button", className)}
        onClick={(event) => {
          onClick?.(event)
          copy()
        }}
        {...props}
        {...(copying && { disabled: true, focusableWhenDisabled: true })}
      >
        {copied ? (
          <IconPlaceholder
            lucide="CheckIcon"
            tabler="IconCheck"
            hugeicons="Tick02Icon"
            phosphor="CheckIcon"
            remixicon="RiCheckLine"
          />
        ) : (
          <IconPlaceholder
            lucide="CopyIcon"
            tabler="IconCopy"
            hugeicons="Copy01Icon"
            phosphor="CopyIcon"
            remixicon="RiFileCopyLine"
          />
        )}
      </Button>
      <span aria-live="polite" className="sr-only">
        {copied ? copiedLabel : ""}
      </span>
      {errorLabel !== undefined && (
        <span
          data-slot="code-block-copy-status"
          aria-live="polite"
          className="cn-code-block-copy-status max-w-full min-w-0 wrap-anywhere empty:sr-only [:where([data-slot=code-block]>[data-slot=code-block-actions]>&)]:bg-background"
        >
          {status === "error" ? errorLabel : null}
        </span>
      )}
    </>
  )
}

function CodeBlockContent({
  className,
  children,
  style,
  wrap = false,
  lineNumbers = false,
  startLine = 1,
  codeLabel,
  ...props
}: React.ComponentProps<"pre"> & {
  wrap?: boolean
  lineNumbers?: boolean
  startLine?: number
  codeLabel?: string
}) {
  return (
    <pre
      data-slot="code-block-content"
      data-wrap={wrap || undefined}
      data-numbered={lineNumbers || undefined}
      dir="ltr"
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- upstream
      tabIndex={0}
      // Ours: a name needs a role, which a `pre` has none of.
      role={codeLabel === undefined ? undefined : "region"}
      aria-label={codeLabel}
      style={{ counterReset: `line ${startLine - 1}`, ...style }}
      className={cn(
        "cn-code-block-content min-h-0 min-w-0 scroll-fade-x scrollbar-thin overflow-auto text-start font-mono outline-none data-wrap:scroll-fade-y data-wrap:wrap-break-word data-wrap:whitespace-pre-wrap",
        className
      )}
      {...props}
    >
      <code
        data-slot="code-block-code"
        className="cn-code-block-code grid min-h-lh min-w-max content-start in-data-numbered:grid-cols-[auto_1fr] in-data-wrap:min-w-0"
      >
        {lineNumbers && typeof children === "string"
          ? children
              .replace(/\n$/, "")
              .split("\n")
              .map((line, index) => (
                <CodeBlockLine key={index}>{line}</CodeBlockLine>
              ))
          : children}
      </code>
    </pre>
  )
}

const codeBlockLineVariants = cva(
  "cn-code-block-line relative block min-h-lh after:absolute after:top-0 after:select-none in-data-numbered:col-span-2 in-data-numbered:grid in-data-numbered:grid-cols-subgrid in-data-numbered:[counter-increment:line] in-data-numbered:before:content-[counter(line)] in-data-numbered:before:select-none in-data-numbered:supports-[content:counter(line)_/_'']:before:content-[counter(line)_/_'']",
  {
    variants: {
      variant: {
        default: "cn-code-block-line-variant-default",
        added: "cn-code-block-line-variant-added",
        removed: "cn-code-block-line-variant-removed",
        highlighted: "cn-code-block-line-variant-highlighted",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function CodeBlockLine({
  className,
  variant = "default",
  children,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof codeBlockLineVariants>) {
  // An empty line holds a newline so copying a selection keeps blank lines.
  const empty =
    children === undefined ||
    children === null ||
    children === "" ||
    (Array.isArray(children) && children.length === 0)

  return (
    <span
      data-slot="code-block-line"
      data-variant={variant}
      className={cn(codeBlockLineVariants({ variant }), className)}
      {...props}
    >
      <span data-slot="code-block-line-content" className="min-w-0">
        {empty ? "\n" : children}
      </span>
    </span>
  )
}

function CodeBlockFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-footer"
      className={cn(
        "cn-code-block-footer flex min-w-0 shrink-0 items-center",
        className
      )}
      {...props}
    />
  )
}

export {
  CodeBlock,
  CodeBlockHeader,
  CodeBlockTitle,
  CodeBlockActions,
  CodeBlockCopyButton,
  CodeBlockContent,
  CodeBlockLine,
  CodeBlockFooter,
}
