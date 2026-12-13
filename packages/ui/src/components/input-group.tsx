"use client"

import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"
import { Textarea } from "@athene-x/ui/components/textarea"
import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

// Ours: the height goes through cva because the style transform only resolves
// a cn-* name that is a plain string, not one behind a condition. It comes
// after upstream's classes and before the caller's className.
const inputGroupVariants = cva("", {
  variants: {
    size: {
      default: "",
      lg: "cn-input-group-size-lg",
    },
  },
})

function InputGroup({
  className,
  size = "default",
  render,
  ...props
}: React.ComponentProps<"div"> &
  RenderProp & {
    /** Height. `lg` is as high as a `Button` of size `lg`; the input inside follows it. */
    size?: "default" | "lg"
  }) {
  // Ours: `render` goes through renderElement (its own props win and class
  // names merge). Without it this is upstream's <div role="group">.
  return renderElement(
    render,
    <div
      data-slot="input-group"
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- upstream: another tag would change its DOM
      role="group"
      className={cn(
        "group/input-group cn-input-group relative flex w-full min-w-0 items-center outline-none has-[>textarea]:h-auto",
        inputGroupVariants({ size }),
        className
      )}
      {...props}
    />
  )
}

const inputGroupAddonVariants = cva(
  "cn-input-group-addon flex cursor-text items-center justify-center select-none",
  {
    variants: {
      align: {
        "inline-start": "cn-input-group-addon-align-inline-start order-first",
        "inline-end": "cn-input-group-addon-align-inline-end order-last",
        "block-start":
          "cn-input-group-addon-align-block-start order-first w-full justify-start",
        "block-end":
          "cn-input-group-addon-align-block-end order-last w-full justify-start",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  }
)

function InputGroupAddon({
  className,
  align = "inline-start",
  htmlFor,
  render,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof inputGroupAddonVariants> &
  RenderProp & {
    /** The control's id: the add-on becomes its <label>, which focuses it and names it. */
    htmlFor?: string
  }) {
  // Ours: with `htmlFor` the add-on is a native <label> for the control (an
  // input or a textarea), so it has no group role and no click handler.
  // Without it this is upstream's <div>. `render` goes through renderElement
  // (its own props win and class names merge).
  const element = htmlFor
    ? { htmlFor }
    : {
        role: "group",
        onClick: (e: React.MouseEvent<HTMLElement>) => {
          if ((e.target as HTMLElement).closest("button")) {
            return
          }
          e.currentTarget.parentElement?.querySelector("input")?.focus()
        },
      }
  const Tag = (htmlFor ? "label" : "div") as React.ElementType
  return renderElement(
    render,
    <Tag
      {...element}
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      {...props}
    />
  )
}

const inputGroupButtonVariants = cva(
  "cn-input-group-button flex items-center shadow-none",
  {
    variants: {
      size: {
        xs: "cn-input-group-button-size-xs",
        sm: "cn-input-group-button-size-sm",
        "icon-xs": "cn-input-group-button-size-icon-xs",
        "icon-sm": "cn-input-group-button-size-icon-sm",
        // Ours: these four are Button's own sizes, passed on to it.
        default: "",
        lg: "",
        icon: "",
        "icon-lg": "",
      },
    },
    defaultVariants: {
      size: "xs",
    },
  }
)

const buttonSizes = new Set<string>(["default", "lg", "icon", "icon-lg"])

function InputGroupButton({
  className,
  type = "button",
  variant = "ghost",
  size = "xs",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "size" | "type"> &
  VariantProps<typeof inputGroupButtonVariants> & {
    type?: "button" | "submit" | "reset"
  }) {
  return (
    <Button
      type={type}
      data-size={size}
      variant={variant}
      // Ours: Button gets the sizes upstream lacks; upstream's four keep
      // Button's default size with upstream's input group size rules over it.
      size={size && buttonSizes.has(size) ? size : undefined}
      className={cn(inputGroupButtonVariants({ size }), className)}
      {...props}
    />
  )
}

function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "cn-input-group-text flex items-center [&_svg]:pointer-events-none",
        className
      )}
      {...props}
    />
  )
}

function InputGroupInput({
  className,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <Input
      data-slot="input-group-control"
      className={cn("cn-input-group-input flex-1", className)}
      {...props}
    />
  )
}

function InputGroupTextarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <Textarea
      data-slot="input-group-control"
      className={cn("cn-input-group-textarea flex-1 resize-none", className)}
      {...props}
    />
  )
}

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupInput,
  InputGroupTextarea,
}
