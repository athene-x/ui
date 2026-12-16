"use client"

import { Accessibility } from "@dnd-kit/dom"
import { OptimisticSortingPlugin } from "@dnd-kit/dom/sortable"
import { move } from "@dnd-kit/helpers"
import { DragDropProvider, useDroppable } from "@dnd-kit/react"
import { isSortable, useSortable } from "@dnd-kit/react/sortable"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import type * as React from "react"

import { Button } from "@athene-x/ui/components/button"
import { useMergedRefs } from "@athene-x/ui/lib/refs"
import { renderElement, type RenderProp } from "@athene-x/ui/lib/render"
import { warnOnce } from "@athene-x/ui/lib/warn"

type KanbanItem = { id: string }

/** A card's position, as passed to `onValueChange`. */
type KanbanPosition = {
  /** The column's key in `value`. */
  column: string
  /** Zero-based index within the column. */
  index: number
}

type KanbanCardMove = {
  cardId: string
  from: KanbanPosition
  to: KanbanPosition
}

/** What an announcement can mention: names, a 1-based position and the column size. */
type KanbanAnnouncementInput = {
  card: string
  column: string
  position: number
  total: number
}

/** Screen reader messages during a drag. Each receives names, not ids. */
type KanbanAnnouncements = {
  start: (input: KanbanAnnouncementInput) => string
  over: (input: KanbanAnnouncementInput) => string
  drop: (input: KanbanAnnouncementInput) => string
  cancel: (input: KanbanAnnouncementInput) => string
}

const defaultAnnouncements: KanbanAnnouncements = {
  start: ({ card, column, position, total }) =>
    `Picked up ${card}. It is in ${column}, position ${position} of ${total}.`,
  over: ({ card, column, position, total }) =>
    `${card} moved to ${column}, position ${position} of ${total}.`,
  drop: ({ card, column, position, total }) =>
    `Dropped ${card} in ${column}, position ${position} of ${total}.`,
  cancel: ({ card, column }) =>
    `Move cancelled. ${card} returned to ${column}.`,
}

type BoardContextValue = {
  /** What the board shows: the preview while a card is dragged. */
  value: Record<string, KanbanItem[]>
  /** The caller's `value`, which the rendered cards follow. */
  committed: Record<string, KanbanItem[]>
  cardLabels: Map<string, string>
  columnLabels: Map<string, string>
  draggableLabel: string
  reducedMotion: boolean
}

const BoardContext = createContext<BoardContextValue | null>(null)
const ColumnContext = createContext<{ id: string; disabled: boolean } | null>(
  null
)
/** What a card hands its drag handle. */
const CardContext = createContext<{
  setHandle: (element: Element | null) => void
  handleProps: Record<string, unknown>
} | null>(null)

function useBoard(part: string) {
  const context = useContext(BoardContext)
  if (!context) throw new Error(`${part} must be used inside <Kanban>.`)
  return context
}

function useColumn(part: string) {
  const context = useContext(ColumnContext)
  if (!context) throw new Error(`${part} must be used inside <KanbanColumn>.`)
  return context
}

const reducedMotionQuery = "(prefers-reduced-motion: reduce)"

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia(reducedMotionQuery)
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => false
  )
}

type ProviderProps = React.ComponentProps<typeof DragDropProvider>
type DragStartEvent = Parameters<NonNullable<ProviderProps["onDragStart"]>>[0]
type DragOverEvent = Parameters<NonNullable<ProviderProps["onDragOver"]>>[0]
type DragEndEvent = Parameters<NonNullable<ProviderProps["onDragEnd"]>>[0]

// Skips the inert copy dnd-kit leaves in the card's old place while the drop
// animates.
function cardElement(board: HTMLElement | null, cardId: string) {
  return board?.querySelector<HTMLElement>(
    `[data-slot=kanban-card][data-card-id="${CSS.escape(cardId)}"]:not([data-dnd-placeholder])`
  )
}

function positionOf(value: Record<string, KanbanItem[]>, cardId: string) {
  for (const [column, items] of Object.entries(value)) {
    const index = items.findIndex((item) => item.id === cardId)
    if (index !== -1) return { column, index, total: items.length }
  }
  return undefined
}

type KanbanProps<T extends KanbanItem> = Omit<
  React.ComponentProps<"div">,
  "className" | "onChange" | "defaultValue"
> & {
  className?: string
  /**
   * Cards per column, keyed by column id. Columns render in the order you
   * place `KanbanColumn`s, not the key order.
   */
  value: Record<string, T[]>
  /**
   * Called after a card is dropped somewhere new, with the new columns and
   * what moved (for saving the change). Leave `value` unchanged to reject the
   * move and the card goes back. To save, update `value` straight away and
   * restore the previous value if saving fails.
   */
  onValueChange: (
    value: Record<string, T[]>,
    details: { move: KanbanCardMove }
  ) => void
  /** Spoken to screen reader users when a card gets focus. */
  instructionsLabel?: string
  /** Replaces the spoken role of a card, "draggable card" by default. */
  draggableLabel?: string
  /** Replaces the screen reader messages during a drag, for translation. */
  announcements?: Partial<KanbanAnnouncements>
}

/**
 * A board of columns whose cards can be dragged with a mouse, a finger or the
 * keyboard (Space to pick up, arrow keys to move, Space to drop, Escape to
 * cancel).
 */
function Kanban<T extends KanbanItem>({
  value,
  onValueChange,
  instructionsLabel = "To pick up a card, press Space or Enter. Use the arrow keys to move it, then press Space or Enter to drop it, or Escape to cancel.",
  draggableLabel = "draggable card",
  announcements: announcementsProp,
  className,
  children,
  ref,
  ...props
}: KanbanProps<T>) {
  const reducedMotion = useReducedMotion()
  const id = useId()
  const [cardLabels] = useState(() => new Map<string, string>())
  const [columnLabels] = useState(() => new Map<string, string>())
  // While a card is dragged, the announcements, positions and
  // the empty state read this copy. The caller still renders the cards from
  // its own `value`, so they move only when the drop is committed.
  const [preview, setPreview] = useState<Record<string, T[]> | null>(null)
  const previewRef = useRef<Record<string, T[]> | null>(null)
  const [announcement, setAnnouncement] = useState("")
  const shown = preview ?? value
  const boardRef = useRef<HTMLDivElement | null>(null)
  const mergedRef = useMergedRefs(boardRef, ref)
  const focusedPart = useRef<"card" | "handle" | null>(null)

  // The browser drops focus when React moves the card's element, or renders
  // a new one in another column, which would send keyboard users back to
  // the top of the page after every move. dnd-kit calls onDragEnd in a
  // transition, so the cards move in a later commit: focus comes back after
  // the commit that ends the preview, not at the drop.
  const pendingFocus = useRef<{
    cardId: string
    part: "card" | "handle"
  } | null>(null)

  useLayoutEffect(() => {
    const pending = pendingFocus.current
    if (!pending || preview !== null) return
    pendingFocus.current = null
    const { cardId, part } = pending
    let frame = 0
    let tries = 0
    function attempt() {
      const active = document.activeElement
      if (active && active !== document.body) return
      const card = cardElement(boardRef.current, cardId)
      const target =
        part === "handle"
          ? card?.querySelector<HTMLElement>("[data-slot=kanban-card-handle]")
          : card
      target?.focus()
      // While dnd-kit animates the drop, a card that stayed in its column is
      // a closed popover, which can't take focus yet; and a caller that
      // updates `value` a little later has not rendered the card yet. Both
      // get about a second.
      if (document.activeElement !== target && tries++ < 60) {
        frame = requestAnimationFrame(attempt)
      }
    }
    attempt()
    return () => cancelAnimationFrame(frame)
  }, [preview])

  function updatePreview(next: Record<string, T[]> | null) {
    previewRef.current = next
    setPreview(next)
  }

  function announce(
    kind: keyof KanbanAnnouncements,
    board: Record<string, KanbanItem[]>,
    cardId: string
  ) {
    const position = positionOf(board, cardId)
    if (!position) return
    const message = (announcementsProp?.[kind] ?? defaultAnnouncements[kind])({
      card: cardLabels.get(cardId) ?? cardId,
      column: columnLabels.get(position.column) ?? position.column,
      position: position.index + 1,
      total: position.total,
    })
    setAnnouncement(message)
  }

  function handleDragStart(event: DragStartEvent) {
    const { source } = event.operation
    if (!source || !isSortable(source)) return
    const active = document.activeElement
    const cardId = String(source.id)
    focusedPart.current = cardElement(boardRef.current, cardId)?.contains(
      active
    )
      ? active?.matches("[data-slot=kanban-card-handle]")
        ? "handle"
        : "card"
      : null
    pendingFocus.current = null
    updatePreview(value)
    announce("start", value, cardId)
  }

  function handleDragOver(event: DragOverEvent) {
    const current = previewRef.current
    const { source } = event.operation
    if (!current || !source || !isSortable(source)) return
    const next = move(current, event)
    if (next === current) return
    const cardId = String(source.id)
    const before = positionOf(current, cardId)
    const after = positionOf(next, cardId)
    updatePreview(next)
    if (
      after &&
      (before?.column !== after.column || before.index !== after.index)
    ) {
      announce("over", next, cardId)
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { source } = event.operation
    const next = previewRef.current
    updatePreview(null)
    if (!source || !isSortable(source) || !next) return
    const cardId = String(source.id)
    const part = focusedPart.current
    focusedPart.current = null
    pendingFocus.current = part ? { cardId, part } : null
    if (event.canceled) {
      announce("cancel", value, cardId)
      return
    }
    const from = positionOf(value, cardId)
    const to = positionOf(next, cardId)
    announce("drop", next, cardId)
    if (!from || !to) return
    if (from.column === to.column && from.index === to.index) return
    onValueChange(next, {
      move: {
        cardId,
        from: { column: from.column, index: from.index },
        to: { column: to.column, index: to.index },
      },
    })
  }

  return (
    <BoardContext.Provider
      value={{
        value: shown,
        committed: value,
        cardLabels,
        columnLabels,
        draggableLabel,
        reducedMotion,
      }}
    >
      <DragDropProvider
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        plugins={(defaults) => [
          ...defaults.filter((plugin) => plugin !== Accessibility),
          // Announcements come from the live region below, which reads
          // positions from the preview. The plugin only adds instructions.
          Accessibility.configure({
            id,
            screenReaderInstructions: { draggable: instructionsLabel },
            announcements: {
              dragstart: () => undefined,
              dragend: () => undefined,
            },
          }),
        ]}
      >
        <div
          ref={mergedRef}
          data-slot="kanban"
          className={cn(
            "flex items-start gap-4 overflow-x-auto overscroll-x-contain pb-2 text-sm",
            className
          )}
          {...props}
        >
          {children}
        </div>
        <output
          data-slot="kanban-announcer"
          aria-live="assertive"
          aria-atomic="true"
          className="sr-only"
        >
          {announcement}
        </output>
      </DragDropProvider>
    </BoardContext.Provider>
  )
}

const kanbanColumnVariants = cva(
  "cn-kanban-column flex max-h-full w-72 shrink-0 flex-col gap-2 bg-muted/50 p-2 transition-shadow data-drop-target:ring-2 data-drop-target:ring-ring/50 motion-reduce:transition-none",
  {
    variants: {
      disabled: {
        true: "opacity-70",
        false: "",
      },
    },
    defaultVariants: { disabled: false },
  }
)

type KanbanColumnProps = Omit<React.ComponentProps<"section">, "className"> & {
  className?: string
  /** The column's key in the board's `value`. */
  value: string
  /**
   * The column's name, used as its accessible name and in screen reader
   * announcements. Usually the same text as `KanbanColumnTitle`.
   */
  label: string
  /** Stops cards from being dropped in or dragged out of this column. */
  disabled?: boolean
}

function KanbanColumn({
  value,
  label,
  disabled = false,
  className,
  children,
  ref: refProp,
  ...props
}: KanbanColumnProps) {
  const board = useBoard("KanbanColumn")
  useEffect(() => {
    board.columnLabels.set(value, label)
  })
  const { ref, isDropTarget } = useDroppable({
    id: value,
    type: "column",
    accept: "card",
    collisionPriority: 0,
    disabled,
  })
  const columnRef = useMergedRefs<HTMLElement>(ref, refProp)

  if (!(value in board.committed)) {
    warnOnce(
      `KanbanColumn: "${value}" is not a key of the board's value, so it shows no cards. Add \`${value}: []\` to value.`
    )
  }

  return (
    <ColumnContext.Provider value={{ id: value, disabled }}>
      <section
        ref={columnRef}
        data-slot="kanban-column"
        data-drop-target={isDropTarget || undefined}
        aria-label={label}
        className={cn(kanbanColumnVariants({ disabled }), className)}
        {...props}
      >
        {children}
      </section>
    </ColumnContext.Provider>
  )
}

function KanbanColumnHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="kanban-column-header"
      className={cn(
        "flex min-h-9 items-center justify-between gap-2 px-2",
        className
      )}
      {...props}
    />
  )
}

function KanbanColumnTitle({
  children,
  className,
  render,
  ...props
}: React.ComponentProps<"h3"> & RenderProp) {
  return renderElement(
    render,
    <h3
      data-slot="kanban-column-title"
      className={cn(
        "cn-kanban-column-title cn-font-heading min-w-0 truncate text-sm",
        className
      )}
      {...props}
    >
      {children}
    </h3>
  )
}

type KanbanColumnContentProps = Omit<
  React.ComponentProps<"div">,
  "className"
> & {
  className?: string
  /** Shown when the column has no cards. */
  emptyLabel?: React.ReactNode
}

function KanbanColumnContent({
  emptyLabel = "No cards",
  className,
  children,
  ...props
}: KanbanColumnContentProps) {
  const board = useBoard("KanbanColumnContent")
  const column = useColumn("KanbanColumnContent")
  const empty = (board.value[column.id]?.length ?? 0) === 0

  return (
    <div
      data-slot="kanban-column-content"
      className={cn(
        "-m-1 flex min-h-16 flex-col gap-2 overflow-y-auto p-1",
        className
      )}
      {...props}
    >
      {children}
      {empty && (
        <p
          data-slot="kanban-column-empty"
          className="cn-kanban-column-empty flex min-h-16 items-center justify-center border border-dashed px-3 text-center text-muted-foreground"
        >
          {emptyLabel}
        </p>
      )}
    </div>
  )
}

const kanbanCardVariants = cva(
  "cn-kanban-card relative border bg-card p-3 wrap-anywhere text-card-foreground shadow-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-dragging:z-10 data-dragging:shadow-lg data-dragging:ring-2 data-dragging:ring-ring/40",
  {
    variants: {
      // The whole card starts a drag, as it has no handle.
      whole: {
        true: "cursor-grab touch-none select-none active:cursor-grabbing",
        false: "",
      },
      locked: {
        true: "",
        false: "",
      },
      disabled: {
        true: "opacity-60",
        false: "",
      },
    },
    compoundVariants: [
      {
        whole: true,
        locked: true,
        className: "cursor-default active:cursor-default",
      },
    ],
    defaultVariants: { whole: true, locked: false, disabled: false },
  }
)

type KanbanCardProps = Omit<React.ComponentProps<"div">, "className" | "id"> & {
  className?: string
  /** The card's `id` in the board's `value`. */
  id: string
  /**
   * The card's name in screen reader announcements. Defaults to its text,
   * which is often too long for a card with details.
   */
  label?: string
  /** Keeps the card in place. It can still be focused and read. */
  disabled?: boolean
}

/**
 * A card that can be dragged. The whole card is the drag target unless it
 * contains a `KanbanCardHandle`. Use a handle when the card holds buttons or
 * links, since a draggable card is itself a button.
 */
function KanbanCard({
  id,
  label,
  disabled = false,
  className,
  children,
  ref: refProp,
  ...props
}: KanbanCardProps) {
  const board = useBoard("KanbanCard")
  const column = useColumn("KanbanCard")
  // Where the caller renders the card. Mid-drag the preview may already have
  // the dragged card in another column, so the warning reads this.
  const committedIndex =
    board.committed[column.id]?.findIndex((item) => item.id === id) ?? -1
  // dnd-kit's move() expects a sortable's index to be its place in the
  // preview (with the caller's index it moves a reordered card back), so the
  // sortable gets that, or the caller's index once the preview has taken the
  // card to another column.
  const shownIndex =
    board.value[column.id]?.findIndex((item) => item.id === id) ?? -1
  const index = shownIndex === -1 ? committedIndex : shownIndex
  const [handle, setHandle] = useState<Element | null>(null)
  const element = useRef<HTMLDivElement | null>(null)
  const locked = disabled || column.disabled

  const { ref, isDragSource, isDropping } = useSortable({
    id,
    index: Math.max(index, 0),
    group: column.id,
    type: "card",
    accept: "card",
    handle,
    disabled: locked,
    transition: board.reducedMotion ? null : undefined,
    plugins: (defaults) =>
      defaults.filter((plugin) => plugin !== OptimisticSortingPlugin),
  })
  const cardRef = useMergedRefs<HTMLDivElement>(element, ref, refProp)

  useEffect(() => {
    const node = element.current
    if (!node) return
    board.cardLabels.set(id, label ?? node.textContent?.trim() ?? id)
    // Checked in the DOM: on the first commit the handle's ref has fired but
    // the `handle` state it set hasn't reached this render yet.
    if (
      !node.querySelector("[data-slot=kanban-card-handle]") &&
      node.querySelector("a[href], button, input, select, textarea, [tabindex]")
    ) {
      warnOnce(
        `KanbanCard: card "${id}" contains a control but no KanbanCardHandle. The whole card is a button, so its controls are nested inside one. Add a KanbanCardHandle.`
      )
    }
  })

  if (committedIndex === -1) {
    warnOnce(
      `KanbanCard: "${id}" is not in value["${column.id}"]. Render cards from the same value you pass to Kanban.`
    )
  }

  const whole = !handle
  // Set here rather than left to dnd-kit, which adds them after mount and
  // only in English.
  const dragAttributes = {
    role: "button",
    tabIndex: 0,
    "aria-roledescription": board.draggableLabel,
    "aria-disabled": locked || undefined,
  }

  return (
    <CardContext.Provider
      value={{
        setHandle,
        handleProps: whole
          ? {}
          : {
              "aria-roledescription": board.draggableLabel,
              "aria-disabled": dragAttributes["aria-disabled"],
            },
      }}
    >
      <div
        ref={cardRef}
        data-slot="kanban-card"
        data-card-id={id}
        data-dragging={isDragSource || undefined}
        data-dropping={isDropping || undefined}
        {...(whole ? dragAttributes : {})}
        className={cn(
          kanbanCardVariants({ whole, locked, disabled }),
          className
        )}
        {...props}
      >
        {children}
      </div>
    </CardContext.Provider>
  )
}

const kanbanCardHandleIconVariants = cva("cn-kanban-card-handle-icon shrink-0")

type KanbanCardHandleProps = Omit<
  React.ComponentProps<typeof Button>,
  "variant" | "size"
> & {
  /** Names the handle for screen readers, such as "Move Fix login". */
  "aria-label": string
}

/**
 * The part of a card that starts a drag, so the rest of the card can hold
 * buttons and links. A ghost icon `Button` showing a bar by default.
 */
function KanbanCardHandle({
  className,
  children,
  ref,
  ...props
}: KanbanCardHandleProps) {
  const card = useContext(CardContext)
  if (!card)
    throw new Error("KanbanCardHandle must be used inside <KanbanCard>.")
  const { setHandle, handleProps } = card
  const handleRef = useMergedRefs<HTMLButtonElement>(setHandle, ref)

  return (
    <Button
      ref={handleRef}
      variant="ghost"
      size="icon-sm"
      data-slot="kanban-card-handle"
      {...handleProps}
      {...props}
      className={cn(
        "cursor-grab touch-none text-muted-foreground active:cursor-grabbing aria-disabled:cursor-default",
        className
      )}
    >
      {children ?? (
        <span aria-hidden="true" className={kanbanCardHandleIconVariants()} />
      )}
    </Button>
  )
}

export {
  Kanban,
  KanbanCard,
  KanbanCardHandle,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHeader,
  KanbanColumnTitle,
}
export type {
  KanbanAnnouncementInput,
  KanbanAnnouncements,
  KanbanCardMove,
  KanbanCardProps,
  KanbanColumnProps,
  KanbanItem,
  KanbanPosition,
  KanbanProps,
}
