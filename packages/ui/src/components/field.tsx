"use client"

import { Field as FieldPrimitive } from "@base-ui/react/field"
import { Fieldset as FieldsetPrimitive } from "@base-ui/react/fieldset"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { createContext, isValidElement, useContext, useMemo } from "react"

import { Label } from "@athene-x/ui/components/label"
import { Separator } from "@athene-x/ui/components/separator"
import {
  renderElement,
  resolveRender,
  type RenderProp,
} from "@athene-x/ui/lib/render"

// Ours: the state of the nearest Field's Base UI Field.Root, or null when
// that Field is upstream's plain one. Base UI's Field.Label,
// Field.Description and Field.Error throw outside a Field.Root, so our parts
// render upstream's element unless this says they are inside one.
const FieldConnectedContext = createContext<FieldPrimitive.Root.State | null>(
  null
)

// Ours: whether the nearest FieldSet goes through Base UI's Fieldset.Root,
// and whether its element is a <fieldset> ("group" when `render` is not).
const FieldSetConnectedContext = createContext<"fieldset" | "group" | null>(
  null
)

function FieldSet({
  className,
  render: renderProp,
  ...props
}: React.ComponentProps<"fieldset"> & {
  /**
   * Renders the set through Base UI's Fieldset.Root, as this element (such as
   * `<RadioGroup />`), so that FieldLegend names the group.
   */
  render?: FieldsetPrimitive.Root.Props["render"]
}) {
  const fieldSet = (
    <fieldset
      data-slot="field-set"
      className={cn("cn-field-set flex flex-col", className)}
      {...props}
    />
  )
  // Ours: without `render` this is upstream's <fieldset>; with it, the same
  // props go to Fieldset.Root, which renders `render` with them. A `render`
  // from a server component can be a lazy reference, read before its type.
  const render = resolveRender(renderProp)
  const connected = render
    ? isValidElement(render) && render.type === "fieldset"
      ? "fieldset"
      : "group"
    : null
  return (
    <FieldSetConnectedContext.Provider value={connected}>
      {render ? (
        <FieldsetPrimitive.Root {...fieldSet.props} render={render} />
      ) : (
        fieldSet
      )}
    </FieldSetConnectedContext.Provider>
  )
}

function FieldLegend({
  className,
  variant = "legend",
  ...props
}: React.ComponentProps<"legend"> & { variant?: "legend" | "label" }) {
  const fieldSet = useContext(FieldSetConnectedContext)
  // Ours: a <legend> belongs in a <fieldset>, so in a FieldSet rendered as
  // another element (a radio group) the legend is a <div>.
  const Legend = (fieldSet === "group" ? "div" : "legend") as "legend"
  const legend = (
    <Legend
      data-slot="field-legend"
      data-variant={variant}
      className={cn("cn-field-legend", className)}
      {...props}
    />
  )
  // Ours: in a connected FieldSet, Fieldset.Legend names the group. The
  // caller's id goes to it, so that the group points at that id.
  if (!fieldSet) return legend
  return <FieldsetPrimitive.Legend id={props.id} render={legend} />
}

function FieldGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-group"
      className={cn(
        "cn-field-group group/field-group @container/field-group flex w-full flex-col",
        className
      )}
      {...props}
    />
  )
}

const fieldVariants = cva("cn-field group/field flex w-full", {
  variants: {
    orientation: {
      vertical:
        "cn-field-orientation-vertical flex-col *:w-full [&>.sr-only]:w-auto",
      horizontal:
        "cn-field-orientation-horizontal flex-row items-center has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
      responsive:
        "cn-field-orientation-responsive flex-col *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
    },
  },
  defaultVariants: {
    orientation: "vertical",
  },
})

type FieldRootProps = Pick<
  FieldPrimitive.Root.Props,
  | "name"
  | "validate"
  | "validationMode"
  | "validationDebounceTime"
  | "invalid"
  | "disabled"
  | "touched"
  | "dirty"
  | "actionsRef"
>

function Field({
  className,
  orientation = "vertical",
  name,
  validate,
  validationMode,
  validationDebounceTime,
  invalid,
  disabled,
  touched,
  dirty,
  actionsRef,
  ...props
}: Omit<React.ComponentProps<"div">, keyof FieldRootProps> &
  VariantProps<typeof fieldVariants> &
  FieldRootProps) {
  const rootProps = {
    name,
    validate,
    validationMode,
    validationDebounceTime,
    invalid,
    disabled,
    touched,
    dirty,
    actionsRef,
  }
  // Ours: with any of Base UI's props the element goes through Field.Root,
  // which links the parts and the control. Its invalid and disabled states
  // become the "true" that upstream's rules read (Base UI writes ""). A value
  // the caller sets for data-invalid or data-disabled wins; an undefined one
  // (such as `error || undefined`) leaves the state's value.
  const own = props as { "data-invalid"?: unknown; "data-disabled"?: unknown }
  const field = (
    baseProps?: React.HTMLAttributes<HTMLDivElement>,
    state?: FieldPrimitive.Root.State
  ) => (
    <div
      {...baseProps}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- upstream: the field is a <div role="group">
      role="group"
      data-slot="field"
      data-orientation={orientation}
      className={cn(fieldVariants({ orientation }), className)}
      {...props}
      {...(state && {
        "data-invalid":
          own["data-invalid"] ?? (state.valid === false ? "true" : undefined),
        "data-disabled":
          own["data-disabled"] ?? (state.disabled ? "true" : undefined),
      })}
    />
  )
  const connected = Object.values(rootProps).some(
    (value) => value !== undefined
  )
  if (!connected) {
    // A plain Field inside a connected one is upstream's again.
    return (
      <FieldConnectedContext.Provider value={null}>
        {field()}
      </FieldConnectedContext.Provider>
    )
  }
  return (
    <FieldPrimitive.Root
      {...rootProps}
      render={(baseProps, state) => (
        <FieldConnectedContext.Provider value={state}>
          {field(baseProps, state)}
        </FieldConnectedContext.Provider>
      )}
    />
  )
}

/**
 * Ours: one choice of a CheckboxGroup or RadioGroup in a connected Field
 * (Base UI's Field.Item), so that its FieldLabel names that choice. Outside a
 * connected Field it is the same <div>, without Base UI (whose Field.Item
 * throws outside a Field.Root).
 */
function FieldItem({
  className,
  disabled,
  ...props
}: React.ComponentProps<"div"> & {
  /** In a connected Field: disables this choice (Base UI's Field.Item). */
  disabled?: FieldPrimitive.Item.Props["disabled"]
}) {
  const connected = useContext(FieldConnectedContext) !== null
  const item = (
    <div
      data-slot="field-item"
      className={cn(
        "cn-field-item flex flex-row items-center has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
        className
      )}
      {...props}
    />
  )
  if (!connected) return item
  return <FieldPrimitive.Item disabled={disabled} render={item} />
}

function FieldContent({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & RenderProp) {
  // Ours: `render` goes through renderElement (its own props win and class
  // names merge). Without it this is upstream's <div>.
  return renderElement(
    render,
    <div
      data-slot="field-content"
      className={cn(
        "cn-field-content group/field-content flex flex-1 flex-col leading-snug",
        className
      )}
      {...props}
    />
  )
}

function FieldLabel({
  className,
  nativeLabel = true,
  render = nativeLabel ? undefined : <span />,
  ...props
}: React.ComponentProps<typeof Label> & {
  /**
   * Whether the element is a <label>. With `false` it is a <span>, for a
   * label that names a control without being a native one.
   */
  nativeLabel?: boolean
}) {
  const connected = useContext(FieldConnectedContext) !== null
  const label = (
    <Label
      data-slot="field-label"
      className={cn(
        "cn-field-label group/field-label peer/field-label flex w-fit",
        "has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col",
        className
      )}
      render={render}
      {...props}
    />
  )
  // Ours: in a connected Field, Field.Label links the label to the control.
  // The caller's id goes to it, so that the control points at that id.
  if (!connected) return label
  return (
    <FieldPrimitive.Label
      id={props.id}
      nativeLabel={nativeLabel}
      render={label}
    />
  )
}

function FieldTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-label"
      className={cn("cn-field-title flex w-fit items-center", className)}
      {...props}
    />
  )
}

function FieldDescription({ className, ...props }: React.ComponentProps<"p">) {
  const connected = useContext(FieldConnectedContext) !== null
  const description = (
    <p
      data-slot="field-description"
      className={cn(
        "cn-field-description leading-normal font-normal group-has-data-horizontal/field:text-balance",
        "last:mt-0 nth-last-2:-mt-1",
        "[&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className
      )}
      {...props}
    />
  )
  // Ours: in a connected Field, Field.Description describes the control. The
  // caller's id goes to it, so that the control points at that id.
  if (!connected) return description
  return <FieldPrimitive.Description id={props.id} render={description} />
}

/**
 * Ours: describes a FieldSet or a section without being linked to a control.
 * Pass its id to the element's aria-describedby to announce it.
 */
function FieldText({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="field-text"
      className={cn(
        "cn-field-text leading-normal font-normal",
        "[&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className
      )}
      {...props}
    />
  )
}

function FieldSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  children?: React.ReactNode
}) {
  return (
    <div
      data-slot="field-separator"
      data-content={!!children}
      className={cn("cn-field-separator relative", className)}
      {...props}
    >
      <Separator className="absolute inset-0 top-1/2" />
      {children && (
        <span
          className="cn-field-separator-content relative mx-auto block w-fit bg-background"
          data-slot="field-separator-content"
        >
          {children}
        </span>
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
}: React.ComponentProps<"div"> & {
  errors?: Array<{ message?: string } | undefined>
  /**
   * In a connected Field: when to show the error (Base UI's Field.Error
   * `match`). `true` shows it whatever the field's validity.
   */
  match?: FieldPrimitive.Error.Props["match"]
}) {
  const field = useContext(FieldConnectedContext)
  const content = useMemo(() => {
    if (children) {
      return children
    }

    if (!errors?.length) {
      return null
    }

    const uniqueErrors = [
      ...new Map(errors.map((error) => [error?.message, error])).values(),
    ]

    if (uniqueErrors?.length == 1) {
      return uniqueErrors[0]?.message
    }

    return (
      <ul className="ml-4 flex list-disc flex-col gap-1">
        {uniqueErrors.map(
          (error, index) =>
            error?.message && <li key={index}>{error.message}</li>
        )}
      </ul>
    )
  }, [children, errors])

  // Ours: in a connected Field, Field.Error shows the error while the field
  // is invalid (or as `match` says), with Base UI's validity message when
  // there is no content of ours. Base UI's own test reads the control's
  // validity and a Form's errors only, so content of ours is matched while
  // the field is invalid by any source, the `invalid` prop included.
  if (!content && !field) {
    return null
  }

  const error = (
    <div
      role="alert"
      data-slot="field-error"
      className={cn("cn-field-error font-normal", className)}
      {...props}
      // Without content of ours there is no children key, so that Base UI's
      // message is not replaced by an empty one.
      {...(content ? { children: content } : {})}
    />
  )
  if (!field) return error
  return (
    <FieldPrimitive.Error
      id={props.id}
      match={match ?? (content && field.valid === false ? true : undefined)}
      render={error}
    />
  )
}

export {
  Field,
  FieldLabel,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldContent,
  FieldTitle,
  FieldItem,
  FieldText,
}
