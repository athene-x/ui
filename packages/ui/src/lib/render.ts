import { Children, cloneElement, isValidElement } from "react"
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

const lazyType = Symbol.for("react.lazy")

/**
 * The element a `render` prop stands for. An element made in a server
 * component can reach a client component as a lazy reference (in `next dev`,
 * when the server component awaited something first). This reads it the way
 * Base UI's own render does, so the server and the client render the same
 * element. Anything else is returned as it is. A lazy reference that is not
 * ready yet suspends, as React does with any lazy child.
 */
function resolveRender<R>(render: R): R {
  if (
    typeof render === "object" &&
    render !== null &&
    (render as { $$typeof?: symbol }).$$typeof === lazyType
  ) {
    const [resolved] = Children.toArray(render as unknown as React.ReactNode)
    return isValidElement(resolved) ? (resolved as R) : render
  }
  return render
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
  renderProp: RenderProp["render"],
  element: React.ReactElement
): React.ReactElement {
  const render = resolveRender(renderProp)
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

export { renderElement, resolveRender, type RenderProp }
