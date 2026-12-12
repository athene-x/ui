"use client"

// The part of Button that needs the client: its hooks, refs and effects.
// Upstream's button.tsx has no "use client", so a server component can call
// buttonVariants; this file keeps it that way. button.tsx computes the class
// with buttonVariants and renders ButtonClient with it and the size. This file
// does not import button.tsx.
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { useRender } from "@base-ui/react/use-render"
import { cn } from "cn"
import * as React from "react"

import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { useMergedRefs } from "@athene-x/ui/lib/refs"
import { warnOnce } from "@athene-x/ui/lib/warn"

/** The props we add to upstream's Button. */
type ButtonAddedProps = {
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
}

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

/**
 * Internal to button.tsx, which passes it the class from buttonVariants: use
 * `Button`. Exported only because it lives in its own "use client" file.
 */
function ButtonClient({
  className,
  size,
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
}: Omit<ButtonPrimitive.Props, "className"> &
  ButtonAddedProps & {
    /** The class button.tsx computed with buttonVariants. */
    className?: string
    /** Button's size, for the unnamed icon button warning. */
    size?: string | null
  }) {
  const render = resolveRender(renderProp)
  const nameRef = useWarnIfUnnamed(size)
  const mergedRef = useMergedRefs<HTMLElement>(
    nameRef,
    ref as React.Ref<HTMLElement>
  )

  // A link (an element with `href`, such as `<a href>` or Next's `<Link>`)
  // navigates, so it keeps link semantics and skips the button primitive
  // entirely. An `<a>` without `href` is not a link: it goes through the
  // primitive, as upstream's does.
  const isLink =
    React.isValidElement<{ href?: unknown }>(render) &&
    render.props.href !== undefined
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
  // A live region only announces changes made after it is in the page. When
  // `loading` is there from the first render the region is too, so its text
  // is set at once. When `loading` starts late the region is added empty and
  // gets its text one commit later.
  const [regionReady, setRegionReady] = React.useState(canLoad)
  React.useEffect(() => {
    setRegionReady(canLoad)
  }, [canLoad])
  const showSpinner = Boolean(loading) && !isLink
  // Without a start icon, the label fades out (keeping its width) and the
  // spinner is centered on top of it.
  const centerSpinner = showSpinner && !startIcon

  // Before the class from button.tsx, which ends with the caller's className,
  // so that one still wins.
  const classNames = canLoad
    ? cn("relative data-loading:pointer-events-none", className)
    : className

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

  // The region exists whenever the button takes part in loading, not only
  // while loading, and is never there for a button that is passed no
  // `loading`. The button keeps its place in the tree when it appears. The
  // region has no data-slot on purpose: upstream's ButtonGroup squares every
  // child with a data-slot and rounds the last one again
  // (`[&>[data-slot]:not(:has(~[data-slot]))]`), so a region with a slot,
  // the sibling after the button, would take the rounded corners from a
  // loading button at the end of a group.
  return (
    <>
      {button}
      {canLoad && (
        <span className="sr-only" aria-live="polite">
          {loading && regionReady ? loadingLabel : ""}
        </span>
      )}
    </>
  )
}

export { ButtonClient, type ButtonAddedProps }
