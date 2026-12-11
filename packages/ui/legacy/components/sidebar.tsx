"use client"

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { useRender } from "@base-ui/react/use-render"
import { IconLayoutSidebar } from "@tabler/icons-react"
import {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"
import { Separator } from "@athene-x/ui/components/separator"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@athene-x/ui/components/sheet"
import { Skeleton } from "@athene-x/ui/components/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@athene-x/ui/components/tooltip"
import { useIsMobile } from "@athene-x/ui/hooks/use-mobile"
import { cn } from "@athene-x/ui/lib/utils"

const SIDEBAR_COOKIE_NAME = "sidebar_state"
const cookieLifetime = 60 * 60 * 24 * 7

type SidebarState = {
  state: "expanded" | "collapsed"
  open: boolean
  setOpen: (open: boolean | ((open: boolean) => boolean)) => void
  openMobile: boolean
  setOpenMobile: (open: boolean) => void
  isMobile: boolean
  toggleSidebar: () => void
  sidebarId: string
  mobileWidth: string
  keyboardShortcut: string | false
  mobileHandle: DialogPrimitive.Handle<unknown>
}

const SidebarContext = createContext<SidebarState | null>(null)

function useSidebar() {
  const sidebar = useContext(SidebarContext)
  if (!sidebar)
    throw new Error("Sidebar parts must be rendered within <SidebarProvider>.")
  return sidebar
}

type SidebarProviderProps = React.ComponentProps<"div"> & {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Desktop width, as a CSS length. */
  width?: string
  /** Width when only navigation icons are visible. */
  iconWidth?: string
  /** Width of the mobile sheet. */
  mobileWidth?: string
  /** Cookie used to remember desktop state. Pass false for an ephemeral sidebar. */
  cookieName?: string | false
  /** Toggles with Control or Command plus this key. Pass false to disable. */
  keyboardShortcut?: string | false
}

function SidebarProvider({
  defaultOpen = true,
  open: controlledOpen,
  onOpenChange,
  width = "16rem",
  iconWidth = "3.5rem",
  mobileWidth = "18rem",
  cookieName = SIDEBAR_COOKIE_NAME,
  keyboardShortcut = "b",
  children,
  className,
  style,
  ...props
}: SidebarProviderProps) {
  const sidebarId = useId()
  const isMobile = useIsMobile()
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const [openMobile, setOpenMobile] = useState(false)
  const [mobileHandle] = useState(() => DialogPrimitive.createHandle())
  const [previousIsMobile, setPreviousIsMobile] = useState(isMobile)
  if (isMobile !== previousIsMobile) {
    setPreviousIsMobile(isMobile)
    if (!isMobile && openMobile) setOpenMobile(false)
  }
  const open = controlledOpen ?? internalOpen
  const previousOpen = useRef(open)
  const state = open ? "expanded" : "collapsed"

  const setOpen = useCallback(
    (value: boolean | ((open: boolean) => boolean)) => {
      const next = typeof value === "function" ? value(open) : value
      if (controlledOpen === undefined) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [controlledOpen, onOpenChange, open]
  )

  const toggleSidebar = useCallback(() => {
    if (isMobile) setOpenMobile((current) => !current)
    else setOpen(!open)
  }, [isMobile, open, setOpen])

  useEffect(() => {
    if (open === previousOpen.current) return
    previousOpen.current = open
    if (cookieName)
      document.cookie = `${encodeURIComponent(cookieName)}=${open}; path=/; max-age=${cookieLifetime}; SameSite=Lax`
  }, [cookieName, open])

  useEffect(() => {
    if (!keyboardShortcut) return
    const key = keyboardShortcut.toLowerCase()
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target
      if (
        event.defaultPrevented ||
        event.repeat ||
        !(event.ctrlKey || event.metaKey) ||
        event.altKey ||
        event.shiftKey ||
        event.key.toLowerCase() !== key ||
        (target instanceof HTMLElement &&
          (target.isContentEditable || target.matches("input,textarea,select")))
      )
        return
      event.preventDefault()
      toggleSidebar()
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [keyboardShortcut, toggleSidebar])

  return (
    <SidebarContext.Provider
      value={{
        state,
        open,
        setOpen,
        openMobile,
        setOpenMobile,
        isMobile,
        toggleSidebar,
        sidebarId,
        mobileWidth,
        keyboardShortcut,
        mobileHandle,
      }}
    >
      <div
        data-slot="sidebar-wrapper"
        {...props}
        style={
          {
            "--sidebar-width": width,
            "--sidebar-icon-width": iconWidth,
            ...style,
          } as React.CSSProperties
        }
        className={cn(
          "group/sidebar-wrapper flex min-h-svh w-full min-w-0 bg-background has-[[data-variant=inset]]:bg-sidebar",
          className
        )}
      >
        {children}
      </div>
    </SidebarContext.Provider>
  )
}

type SidebarProps = React.ComponentProps<"aside"> & {
  /** Physical edge on which the sidebar is placed. */
  side?: "left" | "right"
  variant?: "sidebar" | "floating" | "inset"
  /** Desktop behavior. A noncollapsible sidebar stays in flow at every viewport. */
  collapsible?: "offcanvas" | "icon" | "none"
  /** Names the sidebar landmark and mobile dialog. */
  sidebarLabel?: string
  /** Names the mobile dialog's close button. */
  closeLabel?: string
}

function Sidebar({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  sidebarLabel = "Navigation",
  closeLabel = "Close navigation",
  className,
  children,
  style,
  ref,
  "aria-label": accessibleName = sidebarLabel,
  ...props
}: SidebarProps) {
  const {
    state,
    isMobile,
    openMobile,
    setOpenMobile,
    sidebarId,
    mobileWidth,
    mobileHandle,
  } = useSidebar()
  const collapsed =
    collapsible === "none" || state === "expanded" ? undefined : collapsible

  if (isMobile && collapsible !== "none") {
    // The root lives here, not in the provider: a Dialog rendered inside
    // another Dialog root counts as nested and Base UI drops its backdrop.
    return (
      <Sheet
        handle={mobileHandle}
        open={openMobile}
        onOpenChange={setOpenMobile}
      >
        <SheetContent
          {...props}
          // The popup is a div, which satisfies a ref to the aside's HTMLElement.
          ref={ref as React.Ref<HTMLDivElement> | undefined}
          aria-label={accessibleName}
          id={sidebarId}
          side={side}
          size="sm"
          closeLabel={closeLabel}
          data-slot="sidebar"
          data-mobile=""
          className={cn(
            "group/sidebar overflow-hidden bg-sidebar text-sidebar-foreground",
            className
          )}
          style={{ width: mobileWidth, ...style }}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>{accessibleName}</SheetTitle>
          </SheetHeader>
          {children}
        </SheetContent>
      </Sheet>
    )
  }

  // The rail stays outside the inner panel, which is inert while the
  // sidebar is off canvas: the rail is how a pointer brings it back.
  const parts = Children.toArray(children)
  const rails = parts.filter(
    (child) => isValidElement(child) && child.type === SidebarRail
  )

  // Scoped to the panel so moving between collapsed entries skips the open
  // delay without changing tooltip timing elsewhere in the app.
  return (
    <TooltipProvider>
      <aside
        aria-label={accessibleName}
        id={sidebarId}
        ref={ref}
        {...props}
        style={style}
        data-slot="sidebar"
        data-state={state}
        data-side={side}
        data-variant={variant}
        data-collapsible={collapsed}
        className={cn(
          "group/sidebar sticky top-0 flex h-svh w-(--sidebar-width) shrink-0 flex-col text-sidebar-foreground data-[collapsible=icon]:w-(--sidebar-icon-width) data-[collapsible=offcanvas]:w-0 motion-safe:transition-[width] motion-safe:duration-200",
          side === "left"
            ? "order-first rtl:order-last"
            : "order-last rtl:order-first",
          collapsible !== "none" && "hidden md:flex",
          variant === "floating" &&
            "p-2 data-[collapsible=icon]:w-[calc(var(--sidebar-icon-width)+1rem)] data-[collapsible=offcanvas]:p-0",
          className
        )}
      >
        <div
          data-slot="sidebar-inner"
          inert={collapsed === "offcanvas"}
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col bg-sidebar group-data-[collapsible=offcanvas]/sidebar:overflow-hidden",
            variant === "floating" &&
              "rounded-xl border-(length:--surface-border-width) border-sidebar-border shadow-(--surface-shadow)",
            variant === "sidebar" &&
              (side === "left"
                ? "border-r-(length:--surface-border-width) border-sidebar-border group-data-[collapsible=offcanvas]/sidebar:border-r-0"
                : "border-l-(length:--surface-border-width) border-sidebar-border group-data-[collapsible=offcanvas]/sidebar:border-l-0")
          )}
        >
          {rails.length > 0
            ? parts.filter((child) => !rails.includes(child))
            : children}
        </div>
        {rails}
      </aside>
    </TooltipProvider>
  )
}

type SidebarTriggerProps = React.ComponentProps<typeof Button> & {
  /** Accessible name while the sidebar is collapsed or the sheet is closed. */
  expandLabel?: string
  /** Accessible name while the sidebar is expanded or the sheet is open. */
  collapseLabel?: string
}

function SidebarTrigger({
  expandLabel = "Open navigation",
  collapseLabel = "Close navigation",
  children = <IconLayoutSidebar aria-hidden="true" />,
  onClick,
  size = "icon",
  variant = "ghost",
  ...props
}: SidebarTriggerProps) {
  const {
    open,
    openMobile,
    toggleSidebar,
    isMobile,
    sidebarId,
    keyboardShortcut,
    mobileHandle,
  } = useSidebar()
  const label = (isMobile ? openMobile : open) ? collapseLabel : expandLabel
  const button = (
    <Button
      aria-label={label}
      aria-keyshortcuts={
        keyboardShortcut
          ? `Meta+${keyboardShortcut.toUpperCase()} Control+${keyboardShortcut.toUpperCase()}`
          : undefined
      }
      data-slot="sidebar-trigger"
      size={size}
      variant={variant}
      {...props}
    >
      {children}
    </Button>
  )

  if (isMobile) {
    return (
      <SheetTrigger
        handle={mobileHandle}
        render={button}
        onClick={(event) => {
          onClick?.(event)
          // Base UI only skips its own handler on preventBaseUIHandler(), so
          // pass the consumer's preventDefault() on, as the desktop path does.
          if (event.defaultPrevented) event.preventBaseUIHandler()
        }}
      />
    )
  }
  return (
    <Button
      {...button.props}
      aria-controls={sidebarId}
      aria-expanded={open}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) toggleSidebar()
      }}
    />
  )
}

function SidebarRail({
  className,
  onClick,
  railLabel = "Toggle navigation",
  ...props
}: React.ComponentProps<"button"> & {
  /** Accessible name of the pointer shortcut at the panel edge. */
  railLabel?: string
}) {
  const { toggleSidebar } = useSidebar()
  return (
    <button
      type="button"
      data-slot="sidebar-rail"
      aria-label={railLabel}
      tabIndex={-1}
      {...props}
      className={cn(
        // The cursor points the way the panel will move; a hairline marks the edge on hover.
        "absolute inset-y-0 z-10 hidden w-4 bg-transparent outline-none group-data-[side=left]/sidebar:-right-2 group-data-[side=left]/sidebar:cursor-w-resize group-data-[side=right]/sidebar:-left-2 group-data-[side=right]/sidebar:cursor-e-resize group-data-[state=collapsed]/sidebar:group-data-[side=left]/sidebar:cursor-e-resize group-data-[state=collapsed]/sidebar:group-data-[side=right]/sidebar:cursor-w-resize after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 hover:after:bg-sidebar-border focus-visible:ring-2 focus-visible:ring-sidebar-ring md:block",
        className
      )}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) toggleSidebar()
      }}
    />
  )
}

function SidebarInset({
  className,
  render,
  ...props
}: useRender.ComponentProps<"main">) {
  return useRender({
    defaultTagName: "main",
    render,
    props: {
      "data-slot": "sidebar-inset",
      ...props,
      className: cn(
        "flex min-w-0 flex-1 flex-col bg-background md:group-has-[[data-variant=inset]]/sidebar-wrapper:m-2 md:group-has-[[data-variant=inset]]/sidebar-wrapper:rounded-xl md:group-has-[[data-variant=inset]]/sidebar-wrapper:shadow-(--surface-shadow)",
        className
      ),
    },
  })
}

function SidebarInput({
  className,
  ...props
}: React.ComponentProps<typeof Input>) {
  return (
    <Input
      data-slot="sidebar-input"
      {...props}
      className={cn("group-data-[collapsible=icon]/sidebar:hidden", className)}
    />
  )
}

const chrome =
  "flex shrink-0 flex-col gap-2 p-4 group-data-[collapsible=icon]/sidebar:px-2"

function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      {...props}
      className={cn(chrome, "group-data-mobile/sidebar:pe-14", className)}
    />
  )
}

function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      {...props}
      className={cn(chrome, className)}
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
      {...props}
      className={cn("mx-2 w-auto shrink-0 bg-sidebar-border", className)}
    />
  )
}

function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-content"
      {...props}
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-2 overflow-x-hidden overflow-y-auto overscroll-contain p-2",
        className
      )}
    />
  )
}

function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group"
      {...props}
      className={cn("relative flex min-w-0 flex-col gap-1", className)}
    />
  )
}

function SidebarGroupLabel({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) {
  return useRender({
    defaultTagName: "div",
    render,
    props: {
      "data-slot": "sidebar-group-label",
      ...props,
      className: cn(
        "min-h-8 px-2 py-1.5 text-sm font-semibold wrap-anywhere group-data-[collapsible=icon]/sidebar:hidden",
        className
      ),
    },
  })
}

function SidebarGroupAction({
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      data-slot="sidebar-group-action"
      variant="ghost"
      size="icon-xs"
      {...props}
      className={cn(
        "absolute end-1 top-1 group-data-[collapsible=icon]/sidebar:hidden",
        className
      )}
    />
  )
}

function SidebarGroupContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group-content"
      {...props}
      className={cn("min-w-0", className)}
    />
  )
}

function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu"
      {...props}
      className={cn("grid min-w-0 gap-1", className)}
    />
  )
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-item"
      {...props}
      className={cn("group/sidebar-item relative min-w-0", className)}
    />
  )
}

const menuSizes = { sm: "min-h-8", default: "min-h-9", lg: "min-h-10" }
const menuControl =
  "flex w-full min-w-0 items-center gap-2 rounded-md px-2 text-start text-sm outline-none motion-safe:transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground data-active:font-semibold [&>svg]:size-4 [&>svg]:shrink-0 [&>span]:truncate"

type SidebarMenuButtonProps = useRender.ComponentProps<"button"> & {
  isActive?: boolean
  size?: keyof typeof menuSizes
  variant?: "default" | "outline"
  /** Visual hint for this entry in the collapsed sidebar. */
  tooltip?: string | React.ComponentProps<typeof TooltipContent>
}

function SidebarMenuButton({
  render,
  isActive,
  size = "default",
  variant = "default",
  className,
  tooltip,
  ...props
}: SidebarMenuButtonProps) {
  const { isMobile, state } = useSidebar()
  const control = useRender({
    defaultTagName: "button",
    render,
    props: {
      type: render ? undefined : "button",
      "data-slot": "sidebar-menu-button",
      "data-size": size,
      "data-active": isActive || undefined,
      "aria-current": isActive ? "page" : undefined,
      ...props,
      className: cn(
        menuControl,
        menuSizes[size],
        variant === "outline" &&
          "border-(length:--control-border-width) border-sidebar-border shadow-(--control-shadow)",
        "group-has-[[data-slot=sidebar-menu-action]]/sidebar-item:pe-9 group-has-[[data-slot=sidebar-menu-badge]]/sidebar-item:pe-9 group-data-[collapsible=icon]/sidebar:justify-center group-data-[collapsible=icon]/sidebar:px-1 group-data-[collapsible=icon]/sidebar:has-[>svg]:[&>span]:sr-only",
        className
      ),
    },
  })

  if (tooltip == null || isMobile || state !== "collapsed") return control
  const tooltipProps =
    typeof tooltip === "string" ? { children: tooltip } : tooltip
  return (
    <Tooltip>
      <TooltipTrigger render={control} />
      <TooltipContent side="right" {...tooltipProps} />
    </Tooltip>
  )
}

function SidebarMenuAction({
  className,
  showOnHover,
  ...props
}: React.ComponentProps<typeof Button> & {
  showOnHover?: boolean
}) {
  return (
    <Button
      data-slot="sidebar-menu-action"
      variant="ghost"
      size="icon-xs"
      {...props}
      className={cn(
        "absolute end-1 top-1/2 -translate-y-1/2 shadow-none group-data-[collapsible=icon]/sidebar:hidden",
        showOnHover &&
          "md:opacity-0 md:group-focus-within/sidebar-item:opacity-100 md:group-hover/sidebar-item:opacity-100",
        className
      )}
    />
  )
}

function SidebarMenuBadge({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-menu-badge"
      {...props}
      className={cn(
        "pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 rounded-sm bg-sidebar-accent px-1.5 text-xs font-medium text-sidebar-accent-foreground tabular-nums group-data-[collapsible=icon]/sidebar:hidden",
        className
      )}
    />
  )
}

function SidebarMenuSkeleton({
  className,
  showIcon,
  ...props
}: React.ComponentProps<"div"> & { showIcon?: boolean }) {
  return (
    <div
      data-slot="sidebar-menu-skeleton"
      {...props}
      aria-hidden="true"
      className={cn(
        "flex h-9 items-center gap-2 px-2 group-data-[collapsible=icon]/sidebar:justify-center",
        className
      )}
    >
      {showIcon && <Skeleton variant="circle" className="size-4" />}
      <Skeleton
        variant="text"
        className="w-2/3 group-data-[collapsible=icon]/sidebar:hidden"
      />
    </div>
  )
}

function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      {...props}
      className={cn(
        "ms-4 grid gap-1 border-s border-sidebar-border ps-2 group-data-[collapsible=icon]/sidebar:hidden",
        className
      )}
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
      {...props}
      className={cn("min-w-0", className)}
    />
  )
}

function SidebarMenuSubButton({
  render,
  className,
  isActive,
  size = "default",
  ...props
}: useRender.ComponentProps<"a"> & {
  isActive?: boolean
  size?: "sm" | "default"
}) {
  return useRender({
    defaultTagName: "a",
    render,
    props: {
      "data-slot": "sidebar-menu-sub-button",
      "data-size": size,
      "data-active": isActive || undefined,
      "aria-current": isActive ? "page" : undefined,
      ...props,
      className: cn(
        menuControl,
        size === "sm" ? "min-h-8" : "min-h-9",
        className
      ),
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
