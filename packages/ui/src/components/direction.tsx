"use client"

import {
  DirectionProvider,
  useDirection,
  type TextDirection,
} from "@base-ui/react/direction-provider"
import { cn } from "cn"
import * as React from "react"

import { resolveRender } from "@athene-x/ui/lib/render"

/**
 * Applies text direction to a section. At app level, set dir on the document
 * and use DirectionProvider so portaled elements also inherit the direction.
 */
function Direction({
  children,
  className,
  direction = "ltr",
  render: renderProp,
  ...props
}: Omit<React.ComponentProps<"div">, "dir"> & {
  /** Reading direction for the DOM subtree and Base UI keyboard behavior. */
  direction?: TextDirection
  /** Element that carries dir. It must forward its children and dir attribute. */
  render?: React.ReactElement<{
    className?: string
    dir?: TextDirection
    children?: React.ReactNode
  }>
}) {
  // A `render` from a server component can be a lazy reference.
  const render = resolveRender(renderProp)
  const elementProps = {
    "data-slot": "direction",
    ...props,
    dir: direction,
    className: cn(className, render?.props.className),
  }

  // Not `renderElement`: `dir` has to match the provider, so the render
  // element can't override it the way it can other props.
  return (
    <DirectionProvider direction={direction}>
      {render ? (
        React.cloneElement(
          render,
          elementProps,
          children ?? render.props.children
        )
      ) : (
        <div {...elementProps}>{children}</div>
      )}
    </DirectionProvider>
  )
}

export { Direction, DirectionProvider, useDirection }
export type { TextDirection }
