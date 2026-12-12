"use client"

import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"

import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { useMergedRefs } from "@athene-x/ui/lib/refs"
import { warnOnce } from "@athene-x/ui/lib/warn"

const buttonVariants = cva(
  "cn-button group/button inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-all outline-none select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "cn-button-variant-default",
        outline: "cn-button-variant-outline",
        secondary: "cn-button-variant-secondary",
        ghost: "cn-button-variant-ghost",
        destructive: "cn-button-variant-destructive",
        link: "cn-button-variant-link",
        brand: "cn-button-variant-brand",
        success: "cn-button-variant-success",
        warning: "cn-button-variant-warning",
      },
      size: {
        default: "cn-button-size-default",
        xs: "cn-button-size-xs",
        sm: "cn-button-size-sm",
        lg: "cn-button-size-lg",
        icon: "cn-button-size-icon",
        "icon-xs": "cn-button-size-icon-xs",
        "icon-sm": "cn-button-size-icon-sm",
        "icon-lg": "cn-button-size-icon-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

const spinner = (
  <IconPlaceholder
    lucide="Loader2Icon"
    tabler="IconLoader"
    hugeicons="Loading03Icon"
    phosphor="SpinnerIcon"
    remixicon="RiLoaderLine"
    aria-hidden="true"
    className="animate-spin"
  />
)

// An icon-only button has no visible text, so it must be named for screen
// readers. Checked at runtime rather than in the types, because hidden
// (sr-only) text and wrapper components that pass `size` through are valid
// names TypeScript can't see.
function useWarnIfUnnamed(size: string | null | undefined) {
  const ref = React.useRef<HTMLElement | null>(null)
  React.useEffect(() => {
    const element = ref.current
    if (
      process.env.NODE_ENV === "production" ||
      !element ||
      !size?.startsWith("icon")
    ) {
      return
    }
    const named =
      element.hasAttribute("aria-label") ||
      element.hasAttribute("aria-labelledby") ||
      element.hasAttribute("title") ||
      element.textContent.trim() !== ""
    if (!named) {
      warnOnce(
        `Button: an icon-only button (size="${size}") needs an aria-label, or hidden text such as <span className="sr-only">.`,
        element
      )
    }
  }, [size])
  return ref
}

const lazyType = Symbol.for("react.lazy")

// An element made in a server component can reach this client component as a
// lazy reference. Read it (the way Base UI's own render does) before checking
// whether it is a link; otherwise the server and the client disagree.
function resolveRender(
  render: ButtonPrimitive.Props["render"]
): ButtonPrimitive.Props["render"] {
  if (
    typeof render === "object" &&
    render !== null &&
    (render as { $$typeof?: symbol }).$$typeof === lazyType
  ) {
    const [resolved] = React.Children.toArray(render)
    return React.isValidElement(resolved) ? resolved : render
  }
  return render
}

function Button({
  className,
  variant = "default",
  size = "default",
  startIcon,
  endIcon,
  loading,
  loadingLabel = "Loading",
  disabled,
  focusableWhenDisabled,
  nativeButton,
  render: renderProp,
  children,
  ref,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /** Icon before the label. While loading, the spinner takes its place. */
    startIcon?: React.ReactNode
    /** Icon after the label. */
    endIcon?: React.ReactNode
    /**
     * Blocks clicks and shows a spinner; the button keeps its size and focus.
     * Pass it (even as `false`) on buttons that can load, so the screen reader
     * announcement is in place before loading starts. Not supported on links.
     */
    loading?: boolean
    /** Announced to screen readers while loading. */
    loadingLabel?: string
  }) {
  const render = resolveRender(renderProp)
  const nameRef = useWarnIfUnnamed(size)
  const mergedRef = useMergedRefs<HTMLElement>(
    nameRef,
    ref as React.Ref<HTMLElement>
  )

  // A link (`<a>`, or an element with `href` such as Next's `<Link>`) navigates,
  // so it keeps link semantics and skips the button primitive entirely.
  const isLink =
    React.isValidElement<{ href?: unknown }>(render) &&
    (render.type === "a" || render.props.href !== undefined)
  // Any other tag acts as a button but isn't a native one. A component or a
  // render function may render a <button>, so those keep upstream's default.
  const rendersOtherTag =
    React.isValidElement(render) &&
    typeof render.type === "string" &&
    render.type !== "button"

  // Links can't load. Any other button passed `loading`, even `false`, wraps
  // its children and has a live region, so starting to load changes no more
  // than the spinner and the announcement.
  const canLoad = loading !== undefined && !isLink
  const showSpinner = Boolean(loading) && !isLink
  // Without a start icon, the label fades out (keeping its width) and the
  // spinner is centered on top of it.
  const centerSpinner = showSpinner && !startIcon

  const classNames = cn(
    buttonVariants({
      variant,
      size,
      // Before the caller's className, so that one still wins.
      className: canLoad
        ? ["relative data-loading:pointer-events-none", className]
        : className,
    })
  )

  const content =
    canLoad || startIcon || endIcon ? (
      <>
        {startIcon ? (
          <span
            data-icon="inline-start"
            className="grid place-items-center *:col-start-1 *:row-start-1"
          >
            <span
              className={cn(
                "inline-flex",
                showSpinner && "animate-loading-out"
              )}
            >
              {startIcon}
            </span>
            {showSpinner && (
              <span className="inline-flex animate-loading-in">{spinner}</span>
            )}
          </span>
        ) : null}
        {canLoad ? (
          <span
            data-slot="button-label"
            className={cn(
              "inline-flex items-center gap-[inherit]",
              centerSpinner && "animate-loading-out"
            )}
          >
            {children}
          </span>
        ) : (
          children
        )}
        {endIcon ? (
          <span data-icon="inline-end" className="inline-flex">
            {endIcon}
          </span>
        ) : null}
        {centerSpinner && (
          <span className="absolute inset-0 grid animate-loading-in place-items-center">
            {spinner}
          </span>
        )}
      </>
    ) : (
      children
    )

  const ignoresLinkState = isLink && Boolean(loading || disabled)
  React.useEffect(() => {
    if (ignoresLinkState) {
      warnOnce(
        "Button: `loading` and `disabled` have no effect when rendering a link. Render a <button> instead."
      )
    }
  }, [ignoresLinkState])

  const link = useRender({
    enabled: isLink,
    render: render as React.ReactElement,
    ref: mergedRef,
    props: {
      "data-slot": "button",
      className: classNames,
      children: content,
      ...props,
    },
  })

  if (link) {
    return link
  }

  const button = (
    <ButtonPrimitive
      ref={mergedRef}
      data-slot="button"
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      focusableWhenDisabled={focusableWhenDisabled ?? loading}
      render={render}
      nativeButton={nativeButton ?? !rendersOtherTag}
      className={classNames}
      {...props}
    >
      {content}
    </ButtonPrimitive>
  )

  // A live region only announces changes made after it mounts, so it exists
  // whenever the button takes part in loading, not only while loading.
  if (!canLoad) {
    return button
  }

  return (
    <>
      {button}
      <span className="sr-only" aria-live="polite">
        {loading ? loadingLabel : ""}
      </span>
    </>
  )
}

export { Button, buttonVariants }
