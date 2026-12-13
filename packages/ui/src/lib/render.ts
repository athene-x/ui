import { cloneElement, isValidElement } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"

type ElementProps = {
  className?: string
  style?: React.CSSProperties
  [prop: string]: unknown
}

/** The `render` prop of parts that stay server components. */
type RenderProp = {
  /**
   * Element to render instead of the default one. Its props win over the
   * part's props, and the class names and styles are merged.
   */
  render?: React.ReactElement<{
    className?: string
    style?: React.CSSProperties
  }>
}

/**
 * Renders `element`, or `render` in its place with the element's props. Parts
 * that stay server components can't use Base UI's `useRender` hook, so this is
 * a plain clone with the same rule: the render element's own props win, and
 * class names and styles are merged.
 *
 * The part writes `element` in JSX because an rtl install only converts the
 * classes the shadcn CLI finds in a JSX `className` (or in `cva`).
 */
function renderElement(
  render: RenderProp["render"],
  element: React.ReactElement
): React.ReactElement {
  if (!isValidElement(render)) {
    return element
  }

  const props = element.props as ElementProps
  const own = render.props
  return cloneElement(render as React.ReactElement<ElementProps>, {
    ...props,
    ...own,
    className: cn(props.className, own.className),
    style:
      props.style || own.style ? { ...props.style, ...own.style } : undefined,
  })
}

export { renderElement, type RenderProp }
