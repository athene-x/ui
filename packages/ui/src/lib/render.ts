import { cloneElement, createElement, isValidElement } from "react"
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

/** Props of a part that renders `E` by default and takes a `render` prop. */
type PartProps<E extends keyof React.JSX.IntrinsicElements> = Omit<
  React.ComponentProps<E>,
  "className"
> &
  RenderProp & { className?: string }

/**
 * Renders `render` (or `defaultElement` without one) with `props`. Parts that
 * stay server components can't use Base UI's `useRender` hook, so this is a
 * plain clone with the same rule: the render element's own props win, and
 * class names and styles are merged.
 */
function renderElement(
  render: RenderProp["render"],
  defaultElement: keyof React.JSX.IntrinsicElements,
  props: ElementProps
): React.ReactElement {
  if (!isValidElement(render)) {
    return createElement(defaultElement, props)
  }

  const own = render.props
  return cloneElement(render as React.ReactElement<ElementProps>, {
    ...props,
    ...own,
    className: cn(props.className, own.className),
    style:
      props.style || own.style ? { ...props.style, ...own.style } : undefined,
  })
}

/** `renderElement` for a part with a `data-slot` and base classes. */
function renderPart<P extends RenderProp & { className?: string }>(
  { render, className, ...props }: P,
  slot: string,
  baseClassName: string,
  defaultElement: keyof React.JSX.IntrinsicElements = "div"
) {
  return renderElement(render, defaultElement, {
    "data-slot": slot,
    ...props,
    className: cn(baseClassName, className),
  })
}

export { renderElement, renderPart, type PartProps, type RenderProp }
