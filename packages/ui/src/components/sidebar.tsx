"use client"

import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"
import { createPortal } from "react-dom"

import { Button, buttonVariants } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"
import { Separator } from "@athene-x/ui/components/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@athene-x/ui/components/sheet"
import { Skeleton } from "@athene-x/ui/components/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@athene-x/ui/components/tooltip"
import { useIsMobile } from "@athene-x/ui/hooks/use-mobile"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"
import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"

const SIDEBAR_COOKIE_NAME = "sidebar_state"
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7
const SIDEBAR_WIDTH = "16rem"
const SIDEBAR_WIDTH_MOBILE = "18rem"
const SIDEBAR_WIDTH_ICON = "3rem"
const SIDEBAR_KEYBOARD_SHORTCUT = "b"

type SidebarContextProps = {
  state: "expanded" | "collapsed"
  open: boolean
  // Ours: the type now admits the updater that upstream's setOpen already runs.
  setOpen: (open: boolean | ((open: boolean) => boolean)) => void
  openMobile: boolean
  setOpenMobile: (open: boolean) => void
  isMobile: boolean
  toggleSidebar: () => void
  /** The `id` of the panel (or the sheet on a phone) the trigger controls. */
  sidebarId: string
  /** Ours: the sheet's width on a phone. */
  mobileWidth: string
  /** Ours: the provider's `keyboardShortcut`, as passed. */
  keyboardShortcut: string | false | undefined
}

const SidebarContext = React.createContext<SidebarContextProps | null>(null)

// Ours, not part of useSidebar. The first collapsible Sidebar claims the
// panel the trigger controls (upstream renders no id, so only one may carry
// the shared one); `panelOwner` is its key, null while none has.
type SidebarSetup = {
  panelOwner: string | null
  claimPanel: (owner: string, id: string | undefined) => void
  releasePanel: (owner: string) => void
  customMobileWidth: boolean
}

const SidebarSetupContext = React.createContext<SidebarSetup>({
  panelOwner: null,
  claimPanel: () => {},
  releasePanel: () => {},
  customMobileWidth: false,
})

// Ours: the panel's container while the sidebar is `offcanvas`, where a
// SidebarRail renders itself, outside the part that turns inert.
const SidebarRailHostContext = React.createContext<HTMLElement | null>(null)

function useSidebar() {
  const context = React.useContext(SidebarContext)
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.")
  }

  return context
}

// Ours: with a key of the caller's, Control or Command plus that key, in
// either case, outside text fields, not repeated and without Shift or Alt.
function isGuardedShortcut(event: KeyboardEvent, key: string) {
  const target = event.target
  return (
    (event.metaKey || event.ctrlKey) &&
    !event.shiftKey &&
    !event.altKey &&
    !event.repeat &&
    event.key.toLowerCase() === key.toLowerCase() &&
    !(
      target instanceof HTMLElement &&
      (target.isContentEditable || target.matches("input, textarea, select"))
    )
  )
}

function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange: setOpenProp,
  width = SIDEBAR_WIDTH,
  iconWidth = SIDEBAR_WIDTH_ICON,
  mobileWidth: mobileWidthProp,
  cookieName = SIDEBAR_COOKIE_NAME,
  keyboardShortcut,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Width of the panel on a desktop, as a CSS length. */
  width?: string
  /** Width of the panel collapsed to its icons (`collapsible="icon"`). */
  iconWidth?: string
  /** Width of the sheet on a phone. */
  mobileWidth?: string
  /** Name of the cookie that keeps the state; `false` keeps none. */
  cookieName?: string | false
  /**
   * Without it, Control or Command plus "b" toggles the sidebar, as in
   * shadcn. A key makes Control or Command plus that key toggle it, except
   * in a text field, while held, or with Shift or Alt, and the trigger
   * announces it with `aria-keyshortcuts`. `false` turns the shortcut off.
   */
  keyboardShortcut?: string | false
}) {
  const isMobile = useIsMobile()
  const [openMobile, setOpenMobile] = React.useState(false)
  const generatedId = React.useId()
  const [panel, setPanel] = React.useState<{
    owner: string
    id: string | undefined
  } | null>(null)
  const sidebarId = panel?.id ?? generatedId
  const mobileWidth = mobileWidthProp ?? SIDEBAR_WIDTH_MOBILE
  const claimPanel = React.useCallback(
    (owner: string, id: string | undefined) =>
      setPanel((current) =>
        current && current.owner !== owner ? current : { owner, id }
      ),
    []
  )
  const releasePanel = React.useCallback(
    (owner: string) =>
      setPanel((current) => (current?.owner === owner ? null : current)),
    []
  )
  const setup = React.useMemo<SidebarSetup>(
    () => ({
      panelOwner: panel?.owner ?? null,
      claimPanel,
      releasePanel,
      customMobileWidth: mobileWidthProp !== undefined,
    }),
    [panel?.owner, claimPanel, releasePanel, mobileWidthProp]
  )

  // This is the internal state of the sidebar.
  // We use openProp and setOpenProp for control from outside the component.
  const [_open, _setOpen] = React.useState(defaultOpen)
  const open = openProp ?? _open
  const setOpen = React.useCallback(
    (value: boolean | ((value: boolean) => boolean)) => {
      const openState = typeof value === "function" ? value(open) : value
      if (setOpenProp) {
        setOpenProp(openState)
      } else {
        _setOpen(openState)
      }

      // This sets the cookie to keep the sidebar state.
      if (cookieName !== false) {
        document.cookie = `${cookieName}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`
      }
    },
    [setOpenProp, open, cookieName]
  )

  // Helper to toggle the sidebar.
  const toggleSidebar = React.useCallback(() => {
    return isMobile ? setOpenMobile((open) => !open) : setOpen((open) => !open)
  }, [isMobile, setOpen, setOpenMobile])

  // Adds a keyboard shortcut to toggle the sidebar.
  React.useEffect(() => {
    if (keyboardShortcut === false) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        keyboardShortcut === undefined
          ? event.key === SIDEBAR_KEYBOARD_SHORTCUT &&
            (event.metaKey || event.ctrlKey)
          : isGuardedShortcut(event, keyboardShortcut)
      ) {
        event.preventDefault()
        toggleSidebar()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [toggleSidebar, keyboardShortcut])

  // We add a state so that we can do data-state="expanded" or "collapsed".
  // This makes it easier to style the sidebar with Tailwind classes.
  const state = open ? "expanded" : "collapsed"

  const contextValue = React.useMemo<SidebarContextProps>(
    () => ({
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
      sidebarId,
      mobileWidth,
      keyboardShortcut,
    }),
    [
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
      sidebarId,
      mobileWidth,
      keyboardShortcut,
    ]
  )

  return (
    <SidebarContext.Provider value={contextValue}>
      <div
        data-slot="sidebar-wrapper"
        style={
          {
            "--sidebar-width": width,
            "--sidebar-width-icon": iconWidth,
            ...style,
          } as React.CSSProperties
        }
        className={cn(
          "group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar",
          className
        )}
        {...props}
      >
        <SidebarSetupContext.Provider value={setup}>
          {children}
        </SidebarSetupContext.Provider>
      </div>
    </SidebarContext.Provider>
  )
}

function Sidebar({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  sidebarLabel,
  closeLabel,
  className,
  children,
  dir,
  ...props
}: React.ComponentProps<"div"> & {
  side?: "left" | "right"
  variant?: "sidebar" | "floating" | "inset"
  collapsible?: "offcanvas" | "icon" | "none"
  /**
   * Makes the panel a `complementary` landmark with this name, and names the
   * sheet on a phone (shadcn's title there is "Sidebar").
   */
  sidebarLabel?: string
  /** Shows the sheet's close button on a phone, with this name. */
  closeLabel?: string
}) {
  const { isMobile, state, openMobile, setOpenMobile, sidebarId, mobileWidth } =
    useSidebar()
  const { panelOwner, claimPanel, releasePanel, customMobileWidth } =
    React.useContext(SidebarSetupContext)
  // Ours: a collapsible Sidebar claims the panel the trigger controls, unless
  // another one has; a `none` one toggles with nothing, so it never does.
  // Its own `id`, if any, is the one the trigger points at.
  const owner = React.useId()
  const { id } = props
  const mayClaim =
    collapsible !== "none" && (panelOwner === null || panelOwner === owner)
  React.useEffect(() => {
    if (!mayClaim) {
      return
    }
    claimPanel(owner, id)
    return () => releasePanel(owner)
  }, [mayClaim, owner, id, claimPanel, releasePanel])
  const panelId = panelOwner === owner ? sidebarId : undefined
  const offcanvas = collapsible === "offcanvas"
  const [railHost, setRailHost] = React.useState<HTMLElement | null>(null)
  const railHostRef = React.useCallback(
    (inner: HTMLDivElement | null) => setRailHost(inner?.parentElement ?? null),
    []
  )
  // Ours: the landmark, only with a label.
  const landmark =
    sidebarLabel === undefined
      ? undefined
      : { role: "complementary", "aria-label": sidebarLabel }

  if (collapsible === "none") {
    return (
      <div
        {...landmark}
        data-slot="sidebar"
        className={cn(
          "flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground",
          className
        )}
        {...props}
      >
        {children}
      </div>
    )
  }

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile} {...props}>
        <SheetContent
          // a11y fix: what the trigger's aria-controls points at.
          id={panelId}
          dir={dir}
          data-sidebar="sidebar"
          data-slot="sidebar"
          data-mobile="true"
          className={cn(
            "w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground",
            // Ours: closeLabel shows the X that shadcn hides.
            closeLabel === undefined && "[&>button]:hidden"
          )}
          closeLabel={closeLabel}
          style={
            {
              "--sidebar-width": mobileWidth,
              // Ours: the sheet's own width rule wins over
              // w-(--sidebar-width), so a mobileWidth of the caller's is set
              // here; without one the sheet is shadcn's.
              ...(customMobileWidth && {
                width: mobileWidth,
                maxWidth: "none",
              }),
            } as React.CSSProperties
          }
          side={side}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>{sidebarLabel ?? "Sidebar"}</SheetTitle>
            <SheetDescription>Displays the mobile sidebar.</SheetDescription>
          </SheetHeader>
          <div className="flex h-full w-full flex-col">{children}</div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <div
      className="group peer hidden text-sidebar-foreground md:block"
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-variant={variant}
      data-side={side}
      data-slot="sidebar"
    >
      {/* This is what handles the sidebar gap on desktop */}
      <div
        data-slot="sidebar-gap"
        className={cn(
          "cn-sidebar-gap relative w-(--sidebar-width) bg-transparent",
          "group-data-[collapsible=offcanvas]:w-0",
          "group-data-[side=right]:rotate-180",
          variant === "floating" || variant === "inset"
            ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)"
        )}
      />
      <div
        {...landmark}
        // a11y fix: what the trigger's aria-controls points at.
        id={panelId}
        data-slot="sidebar-container"
        data-side={side}
        className={cn(
          "fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-linear data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)] data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)] md:flex",
          // Adjust the padding for floating and inset variants.
          variant === "floating" || variant === "inset"
            ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-r group-data-[side=right]:border-l",
          className
        )}
        {...props}
      >
        <div
          data-sidebar="sidebar"
          data-slot="sidebar-inner"
          className="cn-sidebar-inner flex size-full flex-col"
          // a11y fix: off canvas, the panel is inert, so it leaves the tab
          // order and the accessibility tree. A SidebarRail renders itself
          // into the container instead (see SidebarRailHostContext).
          inert={offcanvas && state === "collapsed" ? true : undefined}
          ref={offcanvas ? railHostRef : undefined}
        >
          <SidebarRailHostContext.Provider value={offcanvas ? railHost : null}>
            {children}
          </SidebarRailHostContext.Provider>
        </div>
      </div>
    </div>
  )
}

// Ours: the classes Button adds itself, whatever the variant; buttonVariants
// starts with them.
const buttonBase = buttonVariants({ variant: null, size: null })

function SidebarTrigger({
  className,
  onClick,
  expandLabel,
  collapseLabel,
  ...props
}: React.ComponentProps<typeof Button> & {
  /** Name while the sidebar is collapsed (or the sheet closed). */
  expandLabel?: string
  /** Name while the sidebar is expanded (or the sheet open). */
  collapseLabel?: string
}) {
  const {
    toggleSidebar,
    isMobile,
    open,
    openMobile,
    sidebarId,
    keyboardShortcut,
  } = useSidebar()
  const { panelOwner } = React.useContext(SidebarSetupContext)
  // a11y fix: only with a collapsible Sidebar to point at.
  const controls = panelOwner !== null
  const expanded = isMobile ? openMobile : open
  const shortcut =
    typeof keyboardShortcut === "string"
      ? keyboardShortcut.toUpperCase()
      : undefined
  // a11y fix: upstream's button variants paint aria-expanded="true" as
  // pressed (ghost, outline, secondary), a look upstream's trigger never
  // shows. With aria-expanded set, the trigger takes the variant's classes
  // without those (and without the base classes Button adds anyway) and
  // renders Button with no variant of its own, so a caller's classes merge
  // with them as with upstream's.
  const variant = "variant" in props ? props.variant : "ghost"
  const size = "size" in props ? props.size : "icon-sm"
  const full = buttonVariants({
    variant: variant === undefined ? "default" : variant,
    size: size === undefined ? "default" : size,
  })
  const look = controls
    ? (full.startsWith(buttonBase) ? full.slice(buttonBase.length) : full)
        .split(" ")
        .filter((name) => !name.includes("aria-expanded:"))
        .join(" ")
    : undefined

  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon-sm"
      // a11y fix: whether the panel is open, and which one.
      aria-expanded={controls ? expanded : undefined}
      aria-controls={controls ? sidebarId : undefined}
      aria-keyshortcuts={shortcut && `Meta+${shortcut} Control+${shortcut}`}
      className={cn(look, "cn-sidebar-trigger", className)}
      onClick={(event) => {
        onClick?.(event)
        toggleSidebar()
      }}
      {...props}
      {...(look !== undefined && { variant: null })}
    >
      <IconPlaceholder
        lucide="PanelLeftIcon"
        tabler="IconLayoutSidebar"
        hugeicons="SidebarLeftIcon"
        phosphor="SidebarIcon"
        remixicon="RiSideBarLine"
        className="cn-rtl-flip"
      />
      <span className="sr-only">
        {(expanded ? collapseLabel : expandLabel) ?? "Toggle Sidebar"}
      </span>
    </Button>
  )
}

function SidebarRail({
  className,
  railLabel = "Toggle Sidebar",
  ...props
}: React.ComponentProps<"button"> & {
  /** Name and title of the rail. */
  railLabel?: string
}) {
  const { toggleSidebar } = useSidebar()
  const railHost = React.useContext(SidebarRailHostContext)

  const rail = (
    <button
      data-sidebar="rail"
      data-slot="sidebar-rail"
      aria-label={railLabel}
      tabIndex={-1}
      onClick={toggleSidebar}
      title={railLabel}
      className={cn(
        "cn-sidebar-rail absolute inset-y-0 z-20 hidden w-4 transition-all ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2",
        "in-data-[side=left]:cursor-w-resize in-data-[side=right]:cursor-e-resize",
        "[[data-side=left][data-state=collapsed]_&]:cursor-e-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize",
        "group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full hover:group-data-[collapsible=offcanvas]:bg-sidebar",
        "[[data-side=left][data-collapsible=offcanvas]_&]:-right-2",
        "[[data-side=right][data-collapsible=offcanvas]_&]:-left-2",
        className
      )}
      {...props}
    />
  )

  // a11y fix: off canvas, the rail sits in the panel's container, outside
  // the inert part, so a pointer can still bring the panel back. The
  // container is its containing block either way, so it stays in place.
  return railHost ? createPortal(rail, railHost) : rail
}

function SidebarInset({
  className,
  render,
  ...props
}: React.ComponentProps<"main"> & RenderProp) {
  // Ours: `render` replaces the <main>; without it, upstream's element.
  return renderElement(
    render,
    <main
      data-slot="sidebar-inset"
      className={cn(
        "cn-sidebar-inset relative flex w-full flex-1 flex-col",
        className
      )}
      {...props}
    />
  )
}

function SidebarInput({
  className,
  ...props
}: React.ComponentProps<typeof Input>) {
  return (
    <Input
      data-slot="sidebar-input"
      data-sidebar="input"
      className={cn("cn-sidebar-input", className)}
      {...props}
    />
  )
}

function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      className={cn("cn-sidebar-header flex flex-col", className)}
      {...props}
    />
  )
}

function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      className={cn("cn-sidebar-footer flex flex-col", className)}
      {...props}
    />
  )
}

function SidebarSeparator({
  className,
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="sidebar-separator"
      data-sidebar="separator"
      className={cn("cn-sidebar-separator w-auto", className)}
      {...props}
    />
  )
}

function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-content"
      data-sidebar="content"
      className={cn(
        "cn-sidebar-content flex min-h-0 flex-1 flex-col overflow-auto group-data-[collapsible=icon]:overflow-hidden",
        className
      )}
      {...props}
    />
  )
}

function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group"
      data-sidebar="group"
      className={cn(
        "cn-sidebar-group relative flex w-full min-w-0 flex-col",
        className
      )}
      {...props}
    />
  )
}

function SidebarGroupLabel({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div"> & React.ComponentProps<"div">) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          "cn-sidebar-group-label flex shrink-0 items-center outline-hidden [&>svg]:shrink-0",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "sidebar-group-label",
      sidebar: "group-label",
    },
  })
}

function SidebarGroupAction({
  className,
  render,
  ...props
}: useRender.ComponentProps<"button"> & React.ComponentProps<"button">) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          "cn-sidebar-group-action flex aspect-square items-center justify-center outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 md:after:hidden [&>svg]:shrink-0",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "sidebar-group-action",
      sidebar: "group-action",
    },
  })
}

function SidebarGroupContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group-content"
      data-sidebar="group-content"
      className={cn("cn-sidebar-group-content w-full", className)}
      {...props}
    />
  )
}

function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      className={cn("cn-sidebar-menu flex w-full min-w-0 flex-col", className)}
      {...props}
    />
  )
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={cn("group/menu-item relative", className)}
      {...props}
    />
  )
}

const sidebarMenuButtonVariants = cva(
  "cn-sidebar-menu-button peer/menu-button group/menu-button flex w-full items-center overflow-hidden outline-hidden disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&>span:last-child]:truncate",
  {
    variants: {
      variant: {
        default: "cn-sidebar-menu-button-variant-default",
        outline: "cn-sidebar-menu-button-variant-outline",
      },
      size: {
        default: "cn-sidebar-menu-button-size-default",
        sm: "cn-sidebar-menu-button-size-sm",
        lg: "cn-sidebar-menu-button-size-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function SidebarMenuButton({
  render,
  isActive = false,
  variant = "default",
  size = "default",
  tooltip,
  className,
  ...props
}: useRender.ComponentProps<"button"> &
  React.ComponentProps<"button"> & {
    isActive?: boolean
    tooltip?: string | React.ComponentProps<typeof TooltipContent>
  } & VariantProps<typeof sidebarMenuButtonVariants>) {
  const { isMobile, state } = useSidebar()
  const comp = useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(sidebarMenuButtonVariants({ variant, size }), className),
      },
      props
    ),
    render: !tooltip ? render : <TooltipTrigger render={render} />,
    state: {
      slot: "sidebar-menu-button",
      sidebar: "menu-button",
      size,
      active: isActive,
    },
  })

  if (!tooltip) {
    return comp
  }

  if (typeof tooltip === "string") {
    tooltip = {
      children: tooltip,
    }
  }

  return (
    <Tooltip>
      {comp}
      <TooltipContent
        side="right"
        align="center"
        hidden={state !== "collapsed" || isMobile}
        {...tooltip}
      />
    </Tooltip>
  )
}

function SidebarMenuAction({
  className,
  render,
  showOnHover = false,
  ...props
}: useRender.ComponentProps<"button"> &
  React.ComponentProps<"button"> & {
    showOnHover?: boolean
  }) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          "cn-sidebar-menu-action flex items-center justify-center outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 md:after:hidden [&>svg]:shrink-0",
          showOnHover &&
            "group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-sidebar-accent-foreground aria-expanded:opacity-100 md:opacity-0",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "sidebar-menu-action",
      sidebar: "menu-action",
    },
  })
}

function SidebarMenuBadge({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-menu-badge"
      data-sidebar="menu-badge"
      className={cn(
        "cn-sidebar-menu-badge flex items-center justify-center tabular-nums select-none group-data-[collapsible=icon]:hidden",
        className
      )}
      {...props}
    />
  )
}

function SidebarMenuSkeleton({
  className,
  showIcon = false,
  ...props
}: React.ComponentProps<"div"> & {
  showIcon?: boolean
}) {
  // Random width between 50 to 90%.
  const [width] = React.useState(() => {
    return `${Math.floor(Math.random() * 40) + 50}%`
  })

  return (
    <div
      data-slot="sidebar-menu-skeleton"
      data-sidebar="menu-skeleton"
      className={cn("cn-sidebar-menu-skeleton flex items-center", className)}
      {...props}
    >
      {showIcon && (
        <Skeleton
          className="cn-sidebar-menu-skeleton-icon"
          data-sidebar="menu-skeleton-icon"
        />
      )}
      <Skeleton
        className="cn-sidebar-menu-skeleton-text max-w-(--skeleton-width) flex-1"
        data-sidebar="menu-skeleton-text"
        style={
          {
            "--skeleton-width": width,
          } as React.CSSProperties
        }
      />
    </div>
  )
}

function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      data-sidebar="menu-sub"
      className={cn("cn-sidebar-menu-sub flex min-w-0 flex-col", className)}
      {...props}
    />
  )
}

function SidebarMenuSubItem({
  className,
  ...props
}: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-sub-item"
      data-sidebar="menu-sub-item"
      className={cn("group/menu-sub-item relative", className)}
      {...props}
    />
  )
}

function SidebarMenuSubButton({
  render,
  size = "md",
  isActive = false,
  className,
  ...props
}: useRender.ComponentProps<"a"> &
  React.ComponentProps<"a"> & {
    size?: "sm" | "md"
    isActive?: boolean
  }) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          "cn-sidebar-menu-sub-button flex min-w-0 -translate-x-px items-center overflow-hidden outline-hidden group-data-[collapsible=icon]:hidden disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&>span:last-child]:truncate [&>svg]:shrink-0",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "sidebar-menu-sub-button",
      sidebar: "menu-sub-button",
      size,
      active: isActive,
    },
  })
}

export {
  SIDEBAR_COOKIE_NAME,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
}
