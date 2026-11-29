import { cloneElement } from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"
import { Textarea } from "@athene-x/ui/components/textarea"
import { cn } from "@athene-x/ui/lib/utils"

type GroupRender = {
  /** Custom element that forwards the part's props and children. */
  render?: React.ReactElement<{
    className?: string
    children?: React.ReactNode
    htmlFor?: string
  }>
}

const sizes = {
  sm: "[--input-group-height:--spacing(8)]",
  default: "[--input-group-height:--spacing(9)]",
  lg: "[--input-group-height:--spacing(10)]",
}

/** Composes one named input or textarea with inline or block accessories. */
function InputGroup({
  className,
  render,
  size = "default",
  ...props
}: React.ComponentProps<"div"> &
  GroupRender & {
    /** Minimum height of a single-line input group. */
    size?: keyof typeof sizes
  }) {
  const elementProps = {
    "data-slot": "input-group",
    "data-size": size,
    role: "group",
    ...props,
    className: cn(
      "group/input-group grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center rounded-md border-(length:--control-border-width) border-input bg-background text-sm text-foreground shadow-(--control-shadow) motion-safe:transition-colors [&>:is(input,textarea)]:col-start-2 [&>:is(input,textarea)]:row-start-2",
      "has-[>:is(input,textarea):disabled]:bg-muted has-[>:is(input,textarea):focus-visible]:border-ring has-[>:is(input,textarea):focus-visible]:ring-2 has-[>:is(input,textarea):focus-visible]:ring-ring/50",
      "has-[>:is(input,textarea)[aria-invalid=true]]:border-destructive has-[>:is(input,textarea)[aria-invalid=true]:focus-visible]:ring-destructive/40",
      sizes[size],
      className,
      render?.props.className
    ),
  }

  return render ? cloneElement(render, elementProps) : <div {...elementProps} />
}

const addonPositions = {
  "inline-start": "col-start-1 row-start-2 ps-3",
  "inline-end": "col-start-3 row-start-2 pe-2",
  "block-start": "col-span-full col-start-1 row-start-1 px-3 pt-2",
  "block-end": "col-span-full col-start-1 row-start-3 justify-end px-3 pb-2",
}

function InputGroupAddon({
  className,
  align = "inline-start",
  htmlFor,
  children,
  render,
  ...props
}: React.HTMLAttributes<HTMLElement> &
  GroupRender & {
    /** Position relative to the control in the current writing direction. */
    align?: keyof typeof addonPositions
    /** Make a noninteractive add-on a native label for the associated control. */
    htmlFor?: string
  }) {
  const elementProps = {
    "data-slot": "input-group-addon",
    "data-align": align,
    ...props,
    className: cn(
      "flex min-w-0 items-center gap-2 text-sm text-muted-foreground [&>svg]:size-4 [&>svg]:shrink-0",
      addonPositions[align],
      htmlFor && "cursor-text",
      className,
      render?.props.className
    ),
  }

  if (render) {
    return cloneElement(render, {
      ...elementProps,
      htmlFor,
      children: children ?? render.props.children,
    })
  }

  return htmlFor ? (
    <label htmlFor={htmlFor} {...elementProps}>
      {children}
    </label>
  ) : (
    <div {...elementProps}>{children}</div>
  )
}

function InputGroupButton({
  className,
  type = "button",
  variant = "ghost",
  size = "xs",
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      data-slot="input-group-button"
      type={type}
      variant={variant}
      size={size}
      {...props}
      className={cn("shadow-none", className)}
    />
  )
}

function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="input-group-text"
      {...props}
      className={cn(
        "flex min-w-0 items-center gap-1 text-sm wrap-anywhere text-muted-foreground [&_svg]:size-4",
        className
      )}
    />
  )
}

const controlStyles =
  "col-start-2 row-start-2 min-w-0 rounded-none border-0 bg-transparent text-foreground shadow-none focus-visible:ring-0 disabled:bg-transparent"

function InputGroupInput({
  className,
  ...props
}: React.ComponentProps<typeof Input>) {
  return (
    <Input
      data-slot="input-group-control"
      {...props}
      className={cn(
        controlStyles,
        "h-auto min-h-[calc(var(--input-group-height,2.25rem)-2*var(--control-border-width))] group-has-[[data-align=inline-end]]/input-group:pe-2 group-has-[[data-align=inline-start]]/input-group:ps-2",
        className
      )}
    />
  )
}

function InputGroupTextarea({
  className,
  ...props
}: React.ComponentProps<typeof Textarea>) {
  return (
    <Textarea
      data-slot="input-group-control"
      {...props}
      className={cn(
        controlStyles,
        "group-has-[[data-align=inline-end]]/input-group:pe-2 group-has-[[data-align=inline-start]]/input-group:ps-2",
        className
      )}
    />
  )
}

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
}
