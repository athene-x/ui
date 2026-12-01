"use client"

import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { useRender } from "@base-ui/react/use-render"
import { IconLoader2 } from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"
import { isValidElement, use, useEffect, useRef } from "react"
import type * as React from "react"

import { cn } from "@athene-x/ui/lib/utils"
import { warnOnce } from "@athene-x/ui/lib/warn"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center rounded-md border-(length:--control-border-width) border-transparent bg-clip-padding text-sm/relaxed font-(weight:--control-font-weight) whitespace-nowrap shadow-(--control-shadow) transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 data-loading:pointer-events-none data-loading:opacity-100 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        outline:
          "border-border hover:bg-input/50 hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:bg-input/30",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "shadow-none hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive:
          "bg-destructive/10 text-[color:color-mix(in_oklab,var(--destructive)_80%,var(--foreground))] hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        brand: "bg-brand text-brand-foreground hover:bg-brand/80",
        success:
          "bg-success/10 text-success hover:bg-success/20 focus-visible:border-success/40 focus-visible:ring-success/20 dark:bg-success/20 dark:hover:bg-success/30 dark:focus-visible:ring-success/40",
        warning:
          "bg-warning/10 text-warning hover:bg-warning/20 focus-visible:border-warning/40 focus-visible:ring-warning/20 dark:bg-warning/20 dark:hover:bg-warning/30 dark:focus-visible:ring-warning/40",
        link: "text-primary underline-offset-4 shadow-none hover:underline",
      },
      size: {
        default:
          "h-9 gap-1 px-4 text-sm/relaxed has-data-[icon=inline-end]:pe-3 has-data-[icon=inline-start]:ps-3 [&_svg:not([class*='size-'])]:size-4",
        xs: "h-6 gap-1 rounded-sm px-2 text-xs has-data-[icon=inline-end]:pe-1.5 has-data-[icon=inline-start]:ps-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 px-3 text-sm/relaxed has-data-[icon=inline-end]:pe-2.5 has-data-[icon=inline-start]:ps-2.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 gap-1 px-5 text-sm/relaxed has-data-[icon=inline-end]:pe-4 has-data-[icon=inline-start]:ps-4 [&_svg:not([class*='size-'])]:size-4.5",
        icon: "size-9 [&_svg:not([class*='size-'])]:size-4",
        "icon-xs": "size-6 rounded-sm [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-lg": "size-10 [&_svg:not([class*='size-'])]:size-4.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type ButtonProps = Omit<ButtonPrimitive.Props, "className"> & {
  className?: string
} & VariantProps<typeof buttonVariants> & {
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

const spinner = <IconLoader2 className="animate-spin" aria-hidden="true" />

// An icon-only button has no visible text, so it must be named for screen
// readers. Checked at runtime rather than in the types, because hidden
// (sr-only) text and wrapper components that pass `size` through are valid
// names TypeScript can't see.
function useWarnIfUnnamed(size: string | null | undefined) {
  const ref = useRef<HTMLElement | null>(null)
  useEffect(() => {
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

function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    }
  }
}

const lazyType = Symbol.for("react.lazy")

// React keeps a lazy element's value under this key.
const lazyPayload = "_payload"

// An element made in a server component can reach this client component as a
// lazy reference, so read it before checking whether it is a link; otherwise
// the server and the client disagree and hydration fails.
function useResolvedRender(
  render: ButtonProps["render"]
): ButtonProps["render"] {
  if (
    render !== null &&
    typeof render === "object" &&
    (render as unknown as { $$typeof?: symbol }).$$typeof === lazyType
  ) {
    const payload = (render as unknown as Record<string, unknown>)[lazyPayload]
    if (
      payload !== null &&
      typeof payload === "object" &&
      typeof (payload as PromiseLike<unknown>).then === "function"
    ) {
      return use(payload as PromiseLike<ButtonProps["render"]>)
    }
  }
  return render
}

function Button({
  className,
  variant,
  size,
  startIcon,
  endIcon,
  loading,
  loadingLabel = "Loading",
  disabled,
  focusableWhenDisabled,
  render: renderProp,
  nativeButton,
  children,
  ref,
  ...props
}: ButtonProps) {
  const render = useResolvedRender(renderProp)
  const nameRef = useWarnIfUnnamed(size)
  const mergedRef = mergeRefs<HTMLElement>(
    nameRef,
    ref as React.Ref<HTMLElement>
  )

  // A link (`<a>`, or an element with `href` such as Next's `<Link>`) navigates,
  // so it keeps link semantics and skips the button primitive entirely.
  const isLink =
    isValidElement<{ href?: unknown }>(render) &&
    (render.type === "a" || render.props.href !== undefined)
  // Any other non-<button> element acts as a button but isn't a native one.
  // Base UI can't tell from a render function, so those still pass `nativeButton`.
  const rendersNonButton = isValidElement(render) && render.type !== "button"

  // Links can't load, so they never show the spinner.
  const showSpinner = Boolean(loading) && !isLink
  // Without a start icon, the label fades out (keeping its width) and the
  // spinner is centered on top of it.
  const centerSpinner = showSpinner && !startIcon

  const classNames = cn(buttonVariants({ variant, size }), className)

  const content = (
    <>
      {startIcon && (
        <span
          data-icon="inline-start"
          className="grid place-items-center *:col-start-1 *:row-start-1"
        >
          <span
            className={cn("inline-flex", showSpinner && "animate-loading-out")}
          >
            {startIcon}
          </span>
          {showSpinner && (
            <span className="inline-flex animate-loading-in">{spinner}</span>
          )}
        </span>
      )}
      <span
        data-slot="button-label"
        className={cn(
          "inline-flex items-center gap-[inherit]",
          centerSpinner && "animate-loading-out"
        )}
      >
        {children}
      </span>
      {endIcon && (
        <span data-icon="inline-end" className="inline-flex">
          {endIcon}
        </span>
      )}
      {centerSpinner && (
        <span className="absolute inset-0 grid animate-loading-in place-items-center">
          {spinner}
        </span>
      )}
    </>
  )

  const ignoresLinkState = isLink && Boolean(loading || disabled)
  useEffect(() => {
    if (ignoresLinkState) {
      warnOnce(
        "Button: `loading` and `disabled` have no effect when rendering a link. Render a <button> instead."
      )
    }
  }, [ignoresLinkState])

  const link = useRender({
    enabled: isLink,
    render,
    state: { disabled: false },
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
      nativeButton={nativeButton ?? !rendersNonButton}
      className={classNames}
      {...props}
    >
      {content}
    </ButtonPrimitive>
  )

  // A live region only announces changes made after it mounts, so it exists
  // whenever the button takes part in loading, not only while loading.
  if (loading === undefined) {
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
