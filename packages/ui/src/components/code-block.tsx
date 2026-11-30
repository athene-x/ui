import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

const inset = "px-6 group-data-[size=sm]/code-block:px-4"

function CodeBlock({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<"div"> & {
  variant?: "default" | "destructive"
  /** Spacing around the code and its controls. */
  size?: "default" | "sm"
}) {
  return (
    <div
      data-slot="code-block"
      data-variant={variant}
      data-size={size}
      {...props}
      className={cn(
        "group/code-block flex w-full min-w-0 flex-col rounded-xl border-(length:--surface-border-width) border-border bg-background text-sm text-foreground shadow-(--surface-shadow) data-[variant=destructive]:border-destructive/60",
        className
      )}
    />
  )
}

function CodeBlockHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-header"
      {...props}
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-2 pt-4 group-data-[size=sm]/code-block:pt-3",
        inset,
        className
      )}
    />
  )
}

function CodeBlockTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-title"
      {...props}
      className={cn(
        "min-w-0 flex-1 basis-24 text-base font-semibold wrap-anywhere",
        className
      )}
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
      {...props}
      className={cn("ms-auto flex min-w-0 items-center gap-2", className)}
    />
  )
}

function CodeBlockContent({
  className,
  children,
  style,
  wrap = false,
  lineNumbers = false,
  startLine = 1,
  codeLabel = "Code sample",
  ...props
}: React.ComponentProps<"section"> & {
  /** Wraps long lines. */
  wrap?: boolean
  /** Displays a line number gutter. */
  lineNumbers?: boolean
  /** Starting line number when the gutter is shown. */
  startLine?: number
  /** Accessible name for the region that scrolls. */
  codeLabel?: string
}) {
  const lines =
    lineNumbers && typeof children === "string"
      ? children
          .replace(/\n$/, "")
          .split("\n")
          .map((line, index) => (
            <CodeBlockLine key={index}>{line}</CodeBlockLine>
          ))
      : children

  return (
    <section
      aria-label={codeLabel}
      data-slot="code-block-content"
      data-wrap={wrap || undefined}
      data-numbered={lineNumbers || undefined}
      // The code region must be focusable for keyboard scrolling.
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      {...props}
      style={{
        counterReset: `code-line ${Math.trunc(startLine) - 1}`,
        ...style,
      }}
      className={cn(
        "group/code-region min-h-0 min-w-0 overflow-auto overscroll-contain rounded-[inherit] py-6 font-mono text-sm/relaxed outline-none group-has-[[data-slot=code-block-header]]/code-block:pt-3 group-data-[size=sm]/code-block:py-4 group-data-[size=sm]/code-block:group-has-[[data-slot=code-block-header]]/code-block:pt-2 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
        inset,
        className
      )}
    >
      <pre
        dir="ltr"
        className={cn(
          "min-h-lh text-start",
          wrap ? "wrap-anywhere whitespace-pre-wrap" : "w-max min-w-full"
        )}
      >
        <code data-slot="code-block-code">{lines}</code>
      </pre>
    </section>
  )
}

function CodeBlockLine({
  className,
  variant = "default",
  children,
  ...props
}: React.ComponentProps<"span"> & {
  /** Marks edited or emphasized lines without changing the copied code. */
  variant?: "default" | "added" | "removed" | "highlighted"
}) {
  return (
    <span
      data-slot="code-block-line"
      data-variant={variant}
      {...props}
      className={cn(
        "relative block min-h-lh rounded-sm [counter-increment:code-line] group-data-numbered/code-region:grid group-data-numbered/code-region:grid-cols-[3ch_minmax(0,1fr)] group-data-numbered/code-region:gap-x-3 group-data-numbered/code-region:before:text-end group-data-numbered/code-region:before:text-muted-foreground group-data-numbered/code-region:before:content-[counter(code-line)_/_''] group-data-numbered/code-region:before:select-none data-[variant=added]:bg-success/10 data-[variant=highlighted]:bg-muted data-[variant=removed]:bg-destructive/10",
        className
      )}
    >
      <span>{children === "" || children == null ? "\n" : children}</span>
    </span>
  )
}

function CodeBlockFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-footer"
      {...props}
      className={cn(
        "min-w-0 pb-4 text-sm wrap-anywhere text-muted-foreground",
        inset,
        className
      )}
    />
  )
}

export { CodeBlockCopyButton } from "@athene-x/ui/components/code-block-copy-button"
export {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
}
