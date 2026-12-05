import { Field as FieldPrimitive } from "@base-ui/react/field"
import { Fieldset as FieldsetPrimitive } from "@base-ui/react/fieldset"
import type * as React from "react"

import { Label } from "@athene-x/ui/components/label"
import { Separator } from "@athene-x/ui/components/separator"
import { renderPart, type RenderProp } from "@athene-x/ui/lib/render"
import { cn } from "@athene-x/ui/lib/utils"

type ClassName = { className?: string }

/** Groups fields under one legend. Render a CheckboxGroup or RadioGroup through `render` to name the group. */
function FieldSet({
  className,
  ...props
}: Omit<FieldsetPrimitive.Root.Props, "className"> & ClassName) {
  return (
    <FieldsetPrimitive.Root
      data-slot="field-set"
      {...props}
      className={cn(
        "flex min-w-0 flex-col gap-4 data-disabled:text-muted-foreground",
        className
      )}
    />
  )
}

function FieldLegend({
  className,
  variant = "legend",
  ...props
}: Omit<FieldsetPrimitive.Legend.Props, "className"> &
  ClassName & {
    /** Use label sizing for a compact fieldset. */
    variant?: "legend" | "label"
  }) {
  return (
    <FieldsetPrimitive.Legend
      data-slot="field-legend"
      data-variant={variant}
      {...props}
      className={cn(
        "mb-2 max-w-full font-heading font-semibold wrap-anywhere",
        variant === "legend" ? "text-base/snug" : "text-sm/snug",
        className
      )}
    />
  )
}

function FieldGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-group"
      {...props}
      className={cn(
        "@container/field-group flex min-w-0 flex-col gap-4",
        className
      )}
    />
  )
}

const orientationClasses = {
  vertical: "flex-col",
  horizontal:
    "flex-row items-center has-[>[data-slot=field-content]]:items-start",
  responsive:
    "flex-col @md/field-group:flex-row @md/field-group:items-center @md/field-group:has-[>[data-slot=field-content]]:items-start",
}

/** Use a Base UI form control such as Input, Checkbox or Select for automatic labeling. */
function Field({
  className,
  orientation = "vertical",
  ...props
}: Omit<FieldPrimitive.Root.Props, "className"> &
  ClassName & {
    /** Responsive fields stack until their FieldGroup is at least 28rem wide. */
    orientation?: keyof typeof orientationClasses
  }) {
  return (
    <FieldPrimitive.Root
      data-slot="field"
      data-orientation={orientation}
      {...props}
      className={cn(
        "group/field flex min-w-0 gap-2 text-sm",
        orientationClasses[orientation],
        className
      )}
    />
  )
}

/** One choice of a CheckboxGroup or RadioGroup inside a Field, so its FieldLabel names that choice. */
function FieldItem({
  className,
  ...props
}: Omit<FieldPrimitive.Item.Props, "className"> & ClassName) {
  return (
    <FieldPrimitive.Item
      data-slot="field-item"
      {...props}
      className={cn("flex min-w-0 items-start gap-2", className)}
    />
  )
}

function FieldContent(props: React.ComponentProps<"div"> & RenderProp) {
  return renderPart(
    props,
    "field-content",
    "flex min-w-0 flex-1 flex-col gap-1"
  )
}

function FieldLabel({
  className,
  nativeLabel = true,
  render = nativeLabel ? <Label /> : <span />,
  ...props
}: Omit<FieldPrimitive.Label.Props, "className"> & ClassName) {
  return (
    <FieldPrimitive.Label
      data-slot="field-label"
      nativeLabel={nativeLabel}
      render={render}
      {...props}
      className={cn(
        "w-fit max-w-full text-sm/snug font-(weight:--control-font-weight) wrap-anywhere data-disabled:text-muted-foreground",
        className
      )}
    />
  )
}

function FieldTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-title"
      {...props}
      className={cn(
        "text-sm/snug font-(weight:--control-font-weight) wrap-anywhere",
        className
      )}
    />
  )
}

const descriptionClasses =
  "text-sm/relaxed wrap-anywhere text-muted-foreground [&_a]:underline [&_a]:underline-offset-4"

/** Describes the control of its Field. Must be inside a Field: use FieldText anywhere else. */
function FieldDescription({
  className,
  ...props
}: Omit<FieldPrimitive.Description.Props, "className"> & ClassName) {
  return (
    <FieldPrimitive.Description
      data-slot="field-description"
      {...props}
      className={cn(descriptionClasses, className)}
    />
  )
}

/** Describes a FieldSet, FieldTitle or section outside a Field. Not linked to a control: pass its id to aria-describedby to announce it. */
function FieldText({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="field-text"
      {...props}
      className={cn(descriptionClasses, className)}
    />
  )
}

function FieldSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-separator"
      {...props}
      className={cn(
        "flex min-w-0 items-center gap-3 text-sm text-muted-foreground",
        className
      )}
    >
      <Separator decorative className="min-w-3 flex-1" />
      {children != null && (
        <>
          <span
            data-slot="field-separator-content"
            className="min-w-0 text-center wrap-anywhere"
          >
            {children}
          </span>
          <Separator decorative className="min-w-3 flex-1" />
        </>
      )}
    </div>
  )
}

function FieldError({
  className,
  children,
  errors,
  match,
  ...props
}: Omit<FieldPrimitive.Error.Props, "className"> &
  ClassName & {
    /** External validation messages. Set invalid on the Field when these apply. */
    errors?: ReadonlyArray<{ message?: string } | undefined>
  }) {
  const messages = errors
    ? [...new Set(errors.flatMap((error) => error?.message?.trim() || []))]
    : []
  if (errors && !messages.length && children == null) return null

  const content =
    children ??
    (messages.length > 1 ? (
      <ul className="space-y-1">
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    ) : (
      messages[0]
    ))

  return (
    <FieldPrimitive.Error
      data-slot="field-error"
      role="alert"
      match={match ?? (messages.length ? true : undefined)}
      {...props}
      {...(content !== undefined ? { children: content } : {})}
      className={cn(
        "text-sm/relaxed wrap-anywhere text-destructive [&_ul]:list-disc [&_ul]:ps-5",
        className
      )}
    />
  )
}

export {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldItem,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldText,
  FieldTitle,
}
