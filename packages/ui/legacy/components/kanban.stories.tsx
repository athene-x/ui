import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconDots } from "@tabler/icons-react"
import { useState } from "react"
import { expect, spyOn, userEvent, waitFor } from "storybook/test"

import { Avatar, AvatarFallback } from "@athene-x/ui/components/avatar"
import { Badge } from "@athene-x/ui/components/badge"
import { Button } from "@athene-x/ui/components/button"
import {
  Kanban,
  KanbanCard,
  KanbanCardHandle,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHeader,
  KanbanColumnTitle,
  type KanbanCardMove,
} from "@athene-x/ui/components/kanban"

type Task = { id: string; title: string }

const columns = [
  { id: "todo", label: "To do" },
  { id: "doing", label: "In progress" },
  { id: "done", label: "Done" },
]

const initialTasks: Record<string, Task[]> = {
  todo: [
    { id: "t1", title: "Write release notes" },
    { id: "t2", title: "Fix login redirect" },
  ],
  doing: [{ id: "t3", title: "Review invoice export" }],
  done: [],
}

function Board({
  initial = initialTasks,
  accept = () => true,
  disabledColumn,
}: {
  initial?: Record<string, Task[]>
  accept?: (next: Record<string, Task[]>) => boolean
  disabledColumn?: string
}) {
  const [tasks, setTasks] = useState(initial)
  const [last, setLast] = useState<KanbanCardMove | null>(null)
  return (
    <div className="grid gap-3">
      <Kanban
        value={tasks}
        onValueChange={(next, { move }) => {
          setLast(move)
          if (accept(next)) setTasks(next)
        }}
      >
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            value={column.id}
            label={column.label}
            disabled={column.id === disabledColumn}
          >
            <KanbanColumnHeader>
              <KanbanColumnTitle>{column.label}</KanbanColumnTitle>
              <Badge size="sm" variant="neutral">
                {tasks[column.id]?.length ?? 0}
              </Badge>
            </KanbanColumnHeader>
            <KanbanColumnContent>
              {tasks[column.id]?.map((task) => (
                <KanbanCard key={task.id} id={task.id}>
                  {task.title}
                </KanbanCard>
              ))}
            </KanbanColumnContent>
          </KanbanColumn>
        ))}
      </Kanban>
      <output aria-label="Last move" className="text-sm text-muted-foreground">
        {last
          ? `${last.cardId}: ${last.from.column}[${last.from.index}] → ${last.to.column}[${last.to.index}]`
          : "No moves"}
      </output>
    </div>
  )
}

function liveRegion() {
  return document.querySelector<HTMLElement>("[data-slot=kanban-announcer]")
}

const meta = {
  title: "Components/Kanban",
  component: Kanban,
} satisfies Meta<typeof Kanban>

export default meta
type Story = StoryObj<typeof meta>

const boardArgs = {
  value: initialTasks,
  onValueChange: () => {},
}

export const KeyboardMove: Story = {
  args: boardArgs,
  render: () => <Board />,
  play: async ({ canvas }) => {
    const card = await canvas.findByRole("button", {
      name: "Write release notes",
    })
    await expect(card).toHaveAttribute("aria-roledescription", "draggable card")
    await waitFor(() =>
      expect(card).toHaveAccessibleDescription(/press Space or Enter/)
    )
    card.focus()
    await userEvent.keyboard(" ")
    await waitFor(() =>
      expect(liveRegion()).toHaveTextContent(
        "Picked up Write release notes. It is in To do, position 1 of 2."
      )
    )
    await userEvent.keyboard("{ArrowRight}")
    await userEvent.keyboard(" ")
    await waitFor(() =>
      expect(
        canvas.getByRole("status", { name: "Last move" })
      ).toHaveTextContent("t1: todo[0] → doing[0]")
    )
    const doing = canvas.getByRole("region", { name: "In progress" })
    await expect(doing).toHaveTextContent("Write release notes")
    await waitFor(() =>
      expect(liveRegion()).toHaveTextContent(
        /Dropped Write release notes in In progress/
      )
    )
  },
}

export const CancelWithEscape: Story = {
  args: boardArgs,
  render: () => <Board />,
  play: async ({ canvas }) => {
    const card = await canvas.findByRole("button", {
      name: "Fix login redirect",
    })
    card.focus()
    await userEvent.keyboard(" ")
    await userEvent.keyboard("{ArrowRight}")
    await userEvent.keyboard("{Escape}")
    await waitFor(() =>
      expect(liveRegion()).toHaveTextContent(
        "Move cancelled. Fix login redirect returned to To do."
      )
    )
    await expect(
      canvas.getByRole("status", { name: "Last move" })
    ).toHaveTextContent("No moves")
    await expect(
      canvas.getByRole("region", { name: "To do" })
    ).toHaveTextContent("Fix login redirect")
  },
}

export const PointerDrag: Story = {
  args: boardArgs,
  render: () => <Board />,
  play: async ({ canvas }) => {
    const card = await canvas.findByRole("button", {
      name: "Fix login redirect",
    })
    const done = canvas.getByRole("region", { name: "Done" })
    const from = card.getBoundingClientRect()
    const to = done.getBoundingClientRect()
    const start = { x: from.left + 20, y: from.top + 10 }
    const end = { x: to.left + to.width / 2, y: to.top + 80 }
    // A set-up instance keeps the button pressed across calls, so the
    // release can wait until the board has caught up with the pointer. The
    // dragged card has pointer-events: none, which the check would refuse.
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    await user.pointer({ keys: "[MouseLeft>]", target: card, coords: start })
    for (let step = 1; step <= 8; step++) {
      await user.pointer({
        coords: {
          x: start.x + ((end.x - start.x) * step) / 8,
          y: start.y + ((end.y - start.y) * step) / 8,
        },
      })
    }
    await waitFor(() =>
      expect(liveRegion()).toHaveTextContent("Fix login redirect moved to Done")
    )
    await user.pointer({ keys: "[/MouseLeft]" })
    await waitFor(() =>
      expect(
        canvas.getByRole("status", { name: "Last move" })
      ).toHaveTextContent("t2: todo[1] → done[0]")
    )
    await expect(done).toHaveTextContent("Fix login redirect")
  },
}

export const ReorderInColumn: Story = {
  args: boardArgs,
  render: () => <Board />,
  play: async ({ canvas }) => {
    const card = await canvas.findByRole("button", {
      name: "Write release notes",
    })
    card.focus()
    await userEvent.keyboard(" ")
    await userEvent.keyboard("{ArrowDown}")
    await waitFor(() =>
      expect(liveRegion()).toHaveTextContent(
        "Write release notes moved to To do, position 2 of 2."
      )
    )
    await userEvent.keyboard(" ")
    await waitFor(() =>
      expect(
        canvas.getByRole("status", { name: "Last move" })
      ).toHaveTextContent("t1: todo[0] → todo[1]")
    )
    const titles = canvas
      .getByRole("region", { name: "To do" })
      .querySelectorAll("[data-slot=kanban-card]")
    await expect([...titles].map((node) => node.textContent)).toEqual([
      "Fix login redirect",
      "Write release notes",
    ])
  },
}

export const RejectedMove: Story = {
  args: boardArgs,
  render: () => <Board accept={(next) => (next.done?.length ?? 0) === 0} />,
  play: async ({ canvas }) => {
    const card = await canvas.findByRole("button", {
      name: "Review invoice export",
    })
    card.focus()
    await userEvent.keyboard(" ")
    await userEvent.keyboard("{ArrowRight}")
    await userEvent.keyboard(" ")
    await waitFor(() =>
      expect(
        canvas.getByRole("status", { name: "Last move" })
      ).toHaveTextContent("t3: doing[0] → done[0]")
    )
    await expect(
      canvas.getByRole("region", { name: "In progress" })
    ).toHaveTextContent("Review invoice export")
    await expect(
      canvas.getByRole("region", { name: "Done" })
    ).toHaveTextContent("No cards")
  },
}

export const EmptyAndSizing: Story = {
  args: boardArgs,
  render: () => <Board />,
  play: async ({ canvas }) => {
    const done = canvas.getByRole("region", { name: "Done" })
    await expect(done).toHaveTextContent("No cards")
    await expect(done.getBoundingClientRect().width).toBe(288)
    const card = await canvas.findByRole("button", {
      name: "Write release notes",
    })
    const style = getComputedStyle(card)
    await expect(style.fontSize).toBe("14px")
    await expect(style.paddingTop).toBe("12px")
    await expect(style.cursor).toBe("grab")
    const title = canvas.getByRole("heading", { name: "To do" })
    await expect(getComputedStyle(title).fontWeight).toBe("600")
    await userEvent.tab()
    await expect(card).toHaveFocus()
    await expect(style.boxShadow).not.toBe("none")
  },
}

type Issue = {
  id: string
  title: string
  assignee: string
  priority: "high" | "low"
}

const issues: Record<string, Issue[]> = {
  todo: [
    {
      id: "i1",
      title: "Payment page times out",
      assignee: "SK",
      priority: "high",
    },
    {
      id: "i2",
      title: "Update privacy policy",
      assignee: "PN",
      priority: "low",
    },
  ],
  doing: [],
  done: [],
}

function IssueBoard() {
  const [value, setValue] = useState(issues)
  const [opened, setOpened] = useState("")
  return (
    <div className="grid gap-3">
      <Kanban value={value} onValueChange={setValue}>
        {columns.map((column) => (
          <KanbanColumn key={column.id} value={column.id} label={column.label}>
            <KanbanColumnHeader>
              <KanbanColumnTitle>{column.label}</KanbanColumnTitle>
            </KanbanColumnHeader>
            <KanbanColumnContent emptyLabel="Drop an issue here">
              {value[column.id]?.map((issue) => (
                <KanbanCard
                  key={issue.id}
                  id={issue.id}
                  label={issue.title}
                  className="grid gap-3"
                >
                  <div className="flex items-start gap-2">
                    <KanbanCardHandle aria-label={`Move ${issue.title}`} />
                    <p className="min-w-0 flex-1 font-medium">{issue.title}</p>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Open ${issue.title}`}
                      onClick={() => setOpened(issue.title)}
                    >
                      <IconDots />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <Badge
                      size="sm"
                      variant={
                        issue.priority === "high" ? "destructive" : "neutral"
                      }
                    >
                      {issue.priority}
                    </Badge>
                    <Avatar size="sm" decorative>
                      <AvatarFallback>{issue.assignee}</AvatarFallback>
                    </Avatar>
                  </div>
                </KanbanCard>
              ))}
            </KanbanColumnContent>
          </KanbanColumn>
        ))}
      </Kanban>
      <output aria-label="Opened" className="text-sm">
        {opened}
      </output>
    </div>
  )
}

export const CustomCardsWithHandle: Story = {
  args: boardArgs,
  render: () => <IssueBoard />,
  play: async ({ canvas }) => {
    const handle = await canvas.findByRole("button", {
      name: "Move Payment page times out",
    })
    await expect(handle).toHaveAttribute(
      "aria-roledescription",
      "draggable card"
    )
    const card = handle.closest("[data-slot=kanban-card]")!
    await expect(card).not.toHaveAttribute("role")
    await expect(getComputedStyle(card).cursor).toBe("auto")

    await userEvent.click(
      canvas.getByRole("button", { name: "Open Payment page times out" })
    )
    await expect(
      canvas.getByRole("status", { name: "Opened" })
    ).toHaveTextContent("Payment page times out")

    handle.focus()
    await userEvent.keyboard(" ")
    await userEvent.keyboard("{ArrowRight}")
    await userEvent.keyboard(" ")
    await waitFor(() =>
      expect(
        canvas.getByRole("region", { name: "In progress" })
      ).toHaveTextContent("Payment page times out")
    )
    await waitFor(() =>
      expect(liveRegion()).toHaveTextContent(
        "Dropped Payment page times out in In progress, position 1 of 1."
      )
    )
    await expect(
      canvas.getByRole("region", { name: "In progress" })
    ).not.toHaveTextContent("Drop an issue here")
  },
}

export const DisabledColumn: Story = {
  args: boardArgs,
  render: () => <Board disabledColumn="doing" />,
  play: async ({ canvas }) => {
    const locked = await canvas.findByRole("button", {
      name: "Review invoice export",
    })
    await expect(locked).toHaveAttribute("aria-disabled", "true")
    locked.focus()
    await userEvent.keyboard(" ")
    await userEvent.keyboard("{ArrowRight}")
    await userEvent.keyboard(" ")
    await expect(
      canvas.getByRole("status", { name: "Last move" })
    ).toHaveTextContent("No moves")
    await expect(
      canvas.getByRole("region", { name: "In progress" })
    ).toHaveTextContent("Review invoice export")
  },
}

function markRef(name: string) {
  return (node: HTMLElement | null) => {
    if (node) node.dataset.forwardedRef = name
  }
}

function RefBoard() {
  const [value, setValue] = useState<Record<string, Task[]>>({
    todo: [
      { id: "grip", title: "Card with handle" },
      { id: "whole", title: "Whole card" },
    ],
    done: [],
  })
  return (
    <Kanban value={value} onValueChange={setValue}>
      {[
        { id: "todo", label: "To do" },
        { id: "done", label: "Done" },
      ].map((column) => (
        <KanbanColumn
          key={column.id}
          ref={markRef("column")}
          value={column.id}
          label={column.label}
        >
          <KanbanColumnContent>
            {value[column.id]?.map((task) =>
              task.id === "grip" ? (
                <KanbanCard key={task.id} id={task.id} label={task.title}>
                  <KanbanCardHandle
                    ref={markRef("handle")}
                    aria-label={`Move ${task.title}`}
                  />
                  {task.title}
                </KanbanCard>
              ) : (
                <KanbanCard key={task.id} ref={markRef("card")} id={task.id}>
                  {task.title}
                </KanbanCard>
              )
            )}
          </KanbanColumnContent>
        </KanbanColumn>
      ))}
    </Kanban>
  )
}

// A ref from the caller must not replace the one that makes the part
// draggable or droppable.
export const ForwardedRefs: Story = {
  args: boardArgs,
  render: () => <RefBoard />,
  play: async ({ canvas }) => {
    const todo = canvas.getByRole("region", { name: "To do" })
    const card = await canvas.findByRole("button", { name: "Whole card" })
    await expect(todo).toHaveAttribute("data-forwarded-ref", "column")
    await expect(card).toHaveAttribute("data-forwarded-ref", "card")
    await waitFor(() =>
      expect(card).toHaveAccessibleDescription(/press Space or Enter/)
    )
    card.focus()
    await userEvent.keyboard(" ")
    await userEvent.keyboard("{ArrowUp}")
    await userEvent.keyboard(" ")
    await waitFor(() =>
      expect(liveRegion()).toHaveTextContent(
        "Dropped Whole card in To do, position 1 of 2."
      )
    )
    const cards = todo.querySelectorAll("[data-slot=kanban-card]")
    await expect([...cards].map((node) => node.textContent)).toEqual([
      "Whole card",
      "Card with handle",
    ])
  },
}

export const ForwardedHandleRef: Story = {
  args: boardArgs,
  render: () => <RefBoard />,
  play: async ({ canvas }) => {
    const done = canvas.getByRole("region", { name: "Done" })
    const handle = await canvas.findByRole("button", {
      name: "Move Card with handle",
    })
    await expect(handle).toHaveAttribute("data-forwarded-ref", "handle")
    await expect(handle.closest("[data-slot=kanban-card]")).not.toHaveAttribute(
      "role"
    )
    await waitFor(() =>
      expect(handle).toHaveAccessibleDescription(/press Space or Enter/)
    )
    handle.focus()
    await userEvent.keyboard(" ")
    await userEvent.keyboard("{ArrowRight}")
    await userEvent.keyboard(" ")
    await waitFor(() => expect(done).toHaveTextContent("Card with handle"))
    await expect(done).toHaveAttribute("data-forwarded-ref", "column")
  },
}

export const Translated: Story = {
  args: boardArgs,
  render: function Example() {
    const [value, setValue] = useState<Record<string, Task[]>>({
      todo: [{ id: "a", title: "ตรวจใบเสนอราคา" }],
      done: [],
    })
    return (
      <Kanban
        value={value}
        onValueChange={setValue}
        draggableLabel="การ์ดที่ลากได้"
        instructionsLabel="กด Space เพื่อหยิบการ์ด ใช้ลูกศรเพื่อย้าย กด Space เพื่อวาง หรือ Escape เพื่อยกเลิก"
        announcements={{
          start: ({ card, column, position, total }) =>
            `หยิบ ${card} จาก ${column} ลำดับ ${position} จาก ${total}`,
          over: ({ card, column, position, total }) =>
            `${card} อยู่ที่ ${column} ลำดับ ${position} จาก ${total}`,
          drop: ({ card, column }) => `วาง ${card} ใน ${column} แล้ว`,
          cancel: ({ card, column }) => `ยกเลิก ${card} กลับไปที่ ${column}`,
        }}
      >
        {[
          { id: "todo", label: "ต้องทำ" },
          { id: "done", label: "เสร็จแล้ว" },
        ].map((column) => (
          <KanbanColumn key={column.id} value={column.id} label={column.label}>
            <KanbanColumnHeader>
              <KanbanColumnTitle>{column.label}</KanbanColumnTitle>
            </KanbanColumnHeader>
            <KanbanColumnContent emptyLabel="ยังไม่มีงาน">
              {value[column.id]?.map((task) => (
                <KanbanCard key={task.id} id={task.id}>
                  {task.title}
                </KanbanCard>
              ))}
            </KanbanColumnContent>
          </KanbanColumn>
        ))}
      </Kanban>
    )
  },
  play: async ({ canvas }) => {
    const card = await canvas.findByRole("button", { name: "ตรวจใบเสนอราคา" })
    await expect(card).toHaveAttribute("aria-roledescription", "การ์ดที่ลากได้")
    await waitFor(() =>
      expect(card).toHaveAccessibleDescription(/กด Space เพื่อหยิบการ์ด/)
    )
    await expect(
      canvas.getByRole("region", { name: "เสร็จแล้ว" })
    ).toHaveTextContent("ยังไม่มีงาน")
    card.focus()
    await userEvent.keyboard(" ")
    await waitFor(() =>
      expect(liveRegion()).toHaveTextContent(
        "หยิบ ตรวจใบเสนอราคา จาก ต้องทำ ลำดับ 1 จาก 1"
      )
    )
    await userEvent.keyboard("{ArrowRight}")
    await userEvent.keyboard(" ")
    await waitFor(() =>
      expect(liveRegion()).toHaveTextContent(
        "วาง ตรวจใบเสนอราคา ใน เสร็จแล้ว แล้ว"
      )
    )
  },
}

export const LongContentNarrow: Story = {
  args: boardArgs,
  render: () => (
    <div className="w-80">
      <Board
        initial={{
          todo: [
            {
              id: "long",
              title:
                "ตรวจสอบสัญญาบริการรายปีของลูกค้าองค์กรขนาดใหญ่ทั้งหมดก่อนสิ้นไตรมาส SUPERCALIFRAGILISTICEXPIALIDOCIOUS-REFERENCE-0001",
            },
          ],
          doing: [],
          done: [],
        }}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const board = canvasBoard(canvas.getByRole("region", { name: "To do" }))
    await expect(board.getBoundingClientRect().width).toBe(320)
    await expect(board.scrollWidth).toBeGreaterThan(board.clientWidth)
    await expect(getComputedStyle(board).overflowX).toBe("auto")
    const card = await canvas.findByRole("button", { name: /ตรวจสอบสัญญา/ })
    await expect(card.scrollWidth).toBe(card.clientWidth)
  },
}

function canvasBoard(column: HTMLElement) {
  return column.closest<HTMLElement>("[data-slot=kanban]")!
}

export const Themed: Story = {
  args: boardArgs,
  globals: { theme: "dark" },
  render: () => (
    <div className="grid gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="bg-background p-2">
          <Kanban value={{ [theme]: [{ id: theme }] }} onValueChange={() => {}}>
            <KanbanColumn value={theme} label={theme}>
              <KanbanColumnContent>
                <KanbanCard id={theme}>{theme} card</KanbanCard>
              </KanbanColumnContent>
            </KanbanColumn>
          </Kanban>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const cards = await Promise.all(
      ["bold", "soft", "editorial"].map((theme) =>
        canvas.findByRole("button", { name: `${theme} card` })
      )
    )
    await expect(
      cards.map((card) => getComputedStyle(card).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    await expect(
      new Set(cards.map((card) => getComputedStyle(card).boxShadow)).size
    ).toBeGreaterThan(1)
  },
}

export const MisuseWarns: Story = {
  args: boardArgs,
  // The nested link is the misuse this story shows.
  parameters: {
    a11y: { config: { rules: [{ id: "nested-interactive", enabled: false }] } },
  },
  beforeEach: () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {})
    return () => warn.mockRestore()
  },
  render: () => (
    <Kanban value={{ todo: [{ id: "a" }] }} onValueChange={() => {}}>
      <KanbanColumn value="todo" label="To do">
        <KanbanColumnContent>
          <KanbanCard id="a">
            Card with a control <a href="#details">Details</a>
          </KanbanCard>
          <KanbanCard id="ghost">Not in value</KanbanCard>
        </KanbanColumnContent>
      </KanbanColumn>
      <KanbanColumn value="archive" label="Archive" />
    </Kanban>
  ),
  play: async () => {
    await waitFor(() =>
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining(
          'card "a" contains a control but no KanbanCardHandle'
        )
      )
    )
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('"ghost" is not in value["todo"]')
    )
    await expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('"archive" is not a key of the board\'s value')
    )
  },
}

export const FocusStaysOnDroppedCard: Story = {
  args: boardArgs,
  render: () => <Board />,
  play: async ({ canvas }) => {
    const moved = () =>
      canvas.getByRole("button", { name: "Write release notes" })
    const lastMove = canvas.getByRole("status", { name: "Last move" })
    ;(
      await canvas.findByRole("button", { name: "Write release notes" })
    ).focus()
    await userEvent.keyboard(" ")
    await userEvent.keyboard("{ArrowDown}")
    await userEvent.keyboard(" ")
    await waitFor(() =>
      expect(lastMove).toHaveTextContent("t1: todo[0] → todo[1]")
    )
    // Losing focus to the page would leave keyboard users at the top again.
    await waitFor(() => expect(moved()).toHaveFocus())

    // Another column renders the card as a new element.
    await userEvent.keyboard(" ")
    await userEvent.keyboard("{ArrowRight}")
    await userEvent.keyboard(" ")
    await waitFor(() => expect(lastMove).toHaveTextContent(/^t1: todo\[1\] → /))
    await waitFor(() => expect(moved()).toHaveFocus())

    await userEvent.keyboard(" ")
    await userEvent.keyboard("{ArrowRight}")
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(moved()).toHaveFocus())
  },
}
