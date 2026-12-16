import { waitFor } from "@testing-library/dom"
import { useState } from "react"
import { expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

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

import { render } from "../internal/test"

// The main behaviour of the board: a card moves by keyboard (Space, arrows,
// Space) or by pointer, one step or several, Escape cancels a keyboard move,
// the move is announced and focus stays on the card, or on its handle when it
// has one. Edge cases were cut with the owner's scope (recipe section I).
// "Last move" is a fixture of these tests, not of the component.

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

function Board() {
  const [tasks, setTasks] = useState(initialTasks)
  const [last, setLast] = useState<KanbanCardMove | null>(null)
  return (
    <div className="grid gap-3">
      <Kanban
        value={tasks}
        onValueChange={(next, { move }) => {
          setLast(move)
          setTasks(next)
        }}
      >
        {columns.map((column) => (
          <KanbanColumn key={column.id} value={column.id} label={column.label}>
            <KanbanColumnHeader>
              <KanbanColumnTitle>{column.label}</KanbanColumnTitle>
              <Badge variant="secondary">{tasks[column.id]?.length ?? 0}</Badge>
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
      <output aria-label="Last move">
        {last
          ? `${last.cardId}: ${last.from.column}[${last.from.index}] → ${last.to.column}[${last.to.index}]`
          : "No moves"}
      </output>
    </div>
  )
}

function announcer() {
  return document.querySelector<HTMLElement>("[data-slot=kanban-announcer]")
}

// The cards a column shows, without the inert copy dnd-kit leaves behind
// while a drop animates.
function cardTitles(column: HTMLElement) {
  return [
    ...column.querySelectorAll(
      "[data-slot=kanban-card]:not([data-dnd-placeholder])"
    ),
  ].map((node) => node.textContent)
}

test("Space, an arrow and Space move a card to the next column, announce it and keep focus on the card", async () => {
  const { canvas } = await render(<Board />)
  const card = await canvas.findByRole("button", {
    name: "Write release notes",
  })
  expect(card).toHaveAttribute("aria-roledescription", "draggable card")
  await waitFor(() =>
    expect(card).toHaveAccessibleDescription(/press Space or Enter/)
  )
  card.focus()
  await userEvent.keyboard(" ")
  await waitFor(() =>
    expect(announcer()).toHaveTextContent(
      "Picked up Write release notes. It is in To do, position 1 of 2."
    )
  )
  await userEvent.keyboard("{ArrowRight}")
  await userEvent.keyboard(" ")
  await waitFor(() =>
    expect(canvas.getByRole("status", { name: "Last move" })).toHaveTextContent(
      "t1: todo[0] → doing[0]"
    )
  )
  await waitFor(() =>
    expect(announcer()).toHaveTextContent(
      "Dropped Write release notes in In progress, position 1 of 2."
    )
  )
  await waitFor(() =>
    expect(
      cardTitles(canvas.getByRole("region", { name: "In progress" }))
    ).toEqual(["Write release notes", "Review invoice export"])
  )
  expect(cardTitles(canvas.getByRole("region", { name: "To do" }))).toEqual([
    "Fix login redirect",
  ])
  // Once the drop commits, the new column renders the card as a new element;
  // focus follows it rather than falling back to the page.
  await waitFor(() =>
    expect(
      canvas.getByRole("button", { name: "Write release notes" })
    ).toHaveFocus()
  )
})

test("a move to another column logs no warning", async () => {
  const warn = vi.spyOn(console, "warn")
  try {
    const { canvas } = await render(<Board />)
    ;(await canvas.findByRole("button", { name: "Fix login redirect" })).focus()
    await userEvent.keyboard(" ")
    await userEvent.keyboard("{ArrowRight}")
    // Mid-drag the card is still rendered in "To do" while the preview has
    // it in "In progress", which is when a false warning would fire.
    await waitFor(() =>
      expect(announcer()).toHaveTextContent(
        "Fix login redirect moved to In progress, position 2 of 2."
      )
    )
    await userEvent.keyboard(" ")
    await waitFor(() =>
      expect(
        canvas.getByRole("status", { name: "Last move" })
      ).toHaveTextContent("t2: todo[1] → doing[1]")
    )
    await waitFor(() =>
      expect(
        cardTitles(canvas.getByRole("region", { name: "In progress" }))
      ).toEqual(["Review invoice export", "Fix login redirect"])
    )
    expect(warn).not.toHaveBeenCalled()
  } finally {
    warn.mockRestore()
  }
})

test("Escape during a keyboard move puts the card back", async () => {
  const { canvas } = await render(<Board />)
  const card = await canvas.findByRole("button", {
    name: "Fix login redirect",
  })
  card.focus()
  await userEvent.keyboard(" ")
  await userEvent.keyboard("{ArrowRight}")
  // The positive control: the move did reach another column before Escape.
  await waitFor(() =>
    expect(announcer()).toHaveTextContent(
      "Fix login redirect moved to In progress, position 2 of 2."
    )
  )
  await userEvent.keyboard("{Escape}")
  await waitFor(() =>
    expect(announcer()).toHaveTextContent(
      "Move cancelled. Fix login redirect returned to To do."
    )
  )
  expect(canvas.getByRole("status", { name: "Last move" })).toHaveTextContent(
    "No moves"
  )
  expect(cardTitles(canvas.getByRole("region", { name: "To do" }))).toEqual([
    "Write release notes",
    "Fix login redirect",
  ])
  await waitFor(() =>
    expect(
      canvas.getByRole("button", { name: "Fix login redirect" })
    ).toHaveFocus()
  )
})

test("dragging a card with the pointer moves it to another column", async () => {
  const { canvas } = await render(<Board />)
  const card = await canvas.findByRole("button", {
    name: "Fix login redirect",
  })
  const done = canvas.getByRole("region", { name: "Done" })
  const from = card.getBoundingClientRect()
  const to = done.getBoundingClientRect()
  const start = { x: from.left + 20, y: from.top + 10 }
  const end = { x: to.left + to.width / 2, y: to.top + 80 }
  await userEvent.pointer({ keys: "[MouseLeft>]", coords: start })
  for (let step = 1; step <= 8; step++) {
    await userEvent.pointer({
      coords: {
        x: start.x + ((end.x - start.x) * step) / 8,
        y: start.y + ((end.y - start.y) * step) / 8,
      },
    })
  }
  await waitFor(() =>
    expect(announcer()).toHaveTextContent(
      "Fix login redirect moved to Done, position 1 of 1."
    )
  )
  await userEvent.pointer({ keys: "[/MouseLeft]" })
  await waitFor(() =>
    expect(canvas.getByRole("status", { name: "Last move" })).toHaveTextContent(
      "t2: todo[1] → done[0]"
    )
  )
  await waitFor(() => expect(cardTitles(done)).toEqual(["Fix login redirect"]))
})

test("a card moves up and down within its column", async () => {
  const { canvas } = await render(<Board />)
  const todo = canvas.getByRole("region", { name: "To do" })
  ;(await canvas.findByRole("button", { name: "Write release notes" })).focus()
  await userEvent.keyboard(" ")
  await userEvent.keyboard("{ArrowDown}")
  await waitFor(() =>
    expect(announcer()).toHaveTextContent(
      "Write release notes moved to To do, position 2 of 2."
    )
  )
  await userEvent.keyboard(" ")
  await waitFor(() =>
    expect(canvas.getByRole("status", { name: "Last move" })).toHaveTextContent(
      "t1: todo[0] → todo[1]"
    )
  )
  expect(cardTitles(todo)).toEqual([
    "Fix login redirect",
    "Write release notes",
  ])
  await waitFor(() =>
    expect(
      canvas.getByRole("button", { name: "Write release notes" })
    ).toHaveFocus()
  )
  // The card keeps focus while it settles into its slot; a new pick-up
  // waits for that.
  await waitFor(() =>
    expect(
      canvas.getByRole("button", { name: "Write release notes" })
    ).not.toHaveAttribute("data-dropping")
  )

  await userEvent.keyboard(" ")
  await userEvent.keyboard("{ArrowUp}")
  await userEvent.keyboard(" ")
  await waitFor(() =>
    expect(canvas.getByRole("status", { name: "Last move" })).toHaveTextContent(
      "t1: todo[1] → todo[0]"
    )
  )
  expect(cardTitles(todo)).toEqual([
    "Write release notes",
    "Fix login redirect",
  ])
})

type Issue = { id: string; title: string; handle: boolean }

const issues: Record<string, Issue[]> = {
  todo: [
    { id: "i1", title: "Payment page times out", handle: true },
    { id: "i2", title: "Rename the export button", handle: false },
  ],
  doing: [],
  done: [],
}

// Cards with a button inside take a handle; the plain card is the control
// for what a handle changes.
function IssueBoard() {
  const [value, setValue] = useState(issues)
  const [opened, setOpened] = useState("")
  return (
    <div className="grid gap-3">
      <Kanban value={value} onValueChange={setValue}>
        {columns.map((column) => (
          <KanbanColumn key={column.id} value={column.id} label={column.label}>
            <KanbanColumnContent>
              {value[column.id]?.map((issue) =>
                issue.handle ? (
                  <KanbanCard
                    key={issue.id}
                    id={issue.id}
                    label={issue.title}
                    className="flex items-center gap-2"
                  >
                    <KanbanCardHandle aria-label={`Move ${issue.title}`} />
                    <p className="min-w-0 flex-1">{issue.title}</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setOpened(issue.title)}
                    >
                      Open
                    </Button>
                  </KanbanCard>
                ) : (
                  <KanbanCard key={issue.id} id={issue.id}>
                    {issue.title}
                  </KanbanCard>
                )
              )}
            </KanbanColumnContent>
          </KanbanColumn>
        ))}
      </Kanban>
      <output aria-label="Opened">{opened}</output>
    </div>
  )
}

test("a card with a handle moves by its handle and focus returns to the handle", async () => {
  const warn = vi.spyOn(console, "warn")
  try {
    const { canvas } = await render(<IssueBoard />)
    const handle = await canvas.findByRole("button", {
      name: "Move Payment page times out",
    })
    expect(handle).toHaveAttribute("aria-roledescription", "draggable card")
    await waitFor(() =>
      expect(handle).toHaveAccessibleDescription(/press Space or Enter/)
    )
    // The handle, not the card, is the button that drags; the plain card
    // shows what the card would be without one.
    const card = handle.closest<HTMLElement>("[data-slot=kanban-card]")!
    const plain = canvas.getByRole("button", {
      name: "Rename the export button",
    })
    expect(plain).toHaveAttribute("data-slot", "kanban-card")
    expect(getComputedStyle(plain).cursor).toBe("grab")
    expect(card).not.toHaveAttribute("role")
    expect(getComputedStyle(card).cursor).toBe("auto")
    expect(getComputedStyle(handle).cursor).toBe("grab")

    // A button in the card works as a button.
    await userEvent.click(canvas.getByRole("button", { name: "Open" }))
    expect(canvas.getByRole("status", { name: "Opened" })).toHaveTextContent(
      "Payment page times out"
    )

    handle.focus()
    await userEvent.keyboard(" ")
    await waitFor(() =>
      expect(announcer()).toHaveTextContent(
        "Picked up Payment page times out. It is in To do, position 1 of 2."
      )
    )
    await userEvent.keyboard("{ArrowRight}")
    await userEvent.keyboard(" ")
    await waitFor(() =>
      expect(announcer()).toHaveTextContent(
        "Dropped Payment page times out in In progress, position 1 of 1."
      )
    )
    await waitFor(() =>
      expect(
        canvas.getByRole("region", { name: "In progress" })
      ).toMatchTextContent("Payment page times out")
    )
    expect(
      canvas.getByRole("region", { name: "To do" })
    ).not.toMatchTextContent("Payment page times out")
    // The card is a new element in its new column; focus goes to its handle.
    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: "Move Payment page times out" })
      ).toHaveFocus()
    )
    expect(warn).not.toHaveBeenCalled()
  } finally {
    warn.mockRestore()
  }
})

// A longer board for moves of more than one step.
const longTasks: Record<string, Task[]> = {
  todo: [
    { id: "a", title: "Alpha" },
    { id: "b", title: "Bravo" },
    { id: "c", title: "Charlie" },
    { id: "d", title: "Delta" },
  ],
  doing: [
    { id: "x", title: "Xray" },
    { id: "y", title: "Yankee" },
    { id: "z", title: "Zulu" },
  ],
}

function LongBoard() {
  const [tasks, setTasks] = useState(longTasks)
  const [last, setLast] = useState<KanbanCardMove | null>(null)
  return (
    <div className="grid gap-3">
      <Kanban
        value={tasks}
        onValueChange={(next, { move }) => {
          setLast(move)
          setTasks(next)
        }}
      >
        {columns.slice(0, 2).map((column) => (
          <KanbanColumn key={column.id} value={column.id} label={column.label}>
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
      <output aria-label="Last move">
        {last
          ? `${last.cardId}: ${last.from.column}[${last.from.index}] → ${last.to.column}[${last.to.index}]`
          : "No moves"}
      </output>
    </div>
  )
}

test("each arrow press moves a card one more place, down and back up", async () => {
  const { canvas } = await render(<LongBoard />)
  ;(await canvas.findByRole("button", { name: "Alpha" })).focus()
  await userEvent.keyboard(" ")
  for (const [key, position] of [
    ["{ArrowDown}", 2],
    ["{ArrowDown}", 3],
    ["{ArrowDown}", 4],
    ["{ArrowUp}", 3],
  ] as const) {
    await userEvent.keyboard(key)
    await waitFor(() =>
      expect(announcer()).toHaveTextContent(
        `Alpha moved to To do, position ${position} of 4.`
      )
    )
  }
  await userEvent.keyboard(" ")
  await waitFor(() =>
    expect(canvas.getByRole("status", { name: "Last move" })).toHaveTextContent(
      "a: todo[0] → todo[2]"
    )
  )
  expect(cardTitles(canvas.getByRole("region", { name: "To do" }))).toEqual([
    "Bravo",
    "Charlie",
    "Alpha",
    "Delta",
  ])
})

test("after an arrow to another column, the next arrow moves the card within that column", async () => {
  const { canvas } = await render(<LongBoard />)
  ;(await canvas.findByRole("button", { name: "Charlie" })).focus()
  await userEvent.keyboard(" ")
  await userEvent.keyboard("{ArrowRight}")
  await waitFor(() =>
    expect(announcer()).toHaveTextContent(
      "Charlie moved to In progress, position 3 of 4."
    )
  )
  await userEvent.keyboard("{ArrowDown}")
  await waitFor(() =>
    expect(announcer()).toHaveTextContent(
      "Charlie moved to In progress, position 4 of 4."
    )
  )
  await userEvent.keyboard(" ")
  await waitFor(() =>
    expect(canvas.getByRole("status", { name: "Last move" })).toHaveTextContent(
      "c: todo[2] → doing[3]"
    )
  )
  await waitFor(() =>
    expect(
      cardTitles(canvas.getByRole("region", { name: "In progress" }))
    ).toEqual(["Xray", "Yankee", "Zulu", "Charlie"])
  )
})

test("a pointer drag that goes past a card and back drops the card over the card it ends on", async () => {
  const { canvas } = await render(<LongBoard />)
  const centre = (name: string) => {
    const box = canvas.getByRole("button", { name }).getBoundingClientRect()
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  }
  const stops = ["Bravo", "Charlie", "Delta", "Charlie"].map(centre)
  let at = centre("Alpha")
  await userEvent.pointer({ keys: "[MouseLeft>]", coords: at })
  for (const [stop, position] of [
    [stops[0]!, 2],
    [stops[1]!, 3],
    [stops[2]!, 4],
    [stops[3]!, 3],
  ] as const) {
    for (let step = 1; step <= 6; step++) {
      await userEvent.pointer({
        coords: {
          x: at.x + ((stop.x - at.x) * step) / 6,
          y: at.y + ((stop.y - at.y) * step) / 6,
        },
      })
    }
    at = stop
    await waitFor(() =>
      expect(announcer()).toHaveTextContent(
        `Alpha moved to To do, position ${position} of 4.`
      )
    )
  }
  await userEvent.pointer({ keys: "[/MouseLeft]" })
  await waitFor(() =>
    expect(canvas.getByRole("status", { name: "Last move" })).toHaveTextContent(
      "a: todo[0] → todo[2]"
    )
  )
})

// A caller that turns the move down: the board's value never changes.
function FixedBoard() {
  return (
    <Kanban value={initialTasks} onValueChange={() => {}}>
      {columns.map((column) => (
        <KanbanColumn key={column.id} value={column.id} label={column.label}>
          <KanbanColumnHeader>
            <KanbanColumnTitle>{column.label}</KanbanColumnTitle>
          </KanbanColumnHeader>
          <KanbanColumnContent>
            {initialTasks[column.id]?.map((task) => (
              <KanbanCard key={task.id} id={task.id}>
                {task.title}
              </KanbanCard>
            ))}
          </KanbanColumnContent>
        </KanbanColumn>
      ))}
    </Kanban>
  )
}

test("a move the caller turns down is announced where the card stayed", async () => {
  const { canvas } = await render(<FixedBoard />)
  const card = await canvas.findByRole("button", {
    name: "Write release notes",
  })
  card.focus()
  await userEvent.keyboard(" ")
  await userEvent.keyboard("{ArrowRight}")
  await userEvent.keyboard(" ")
  await waitFor(
    () =>
      expect(announcer()).toHaveTextContent(
        "Dropped Write release notes in To do, position 1 of 2."
      ),
    { timeout: 3000 }
  )
  expect(announcer()).not.toHaveTextContent("In progress")
})
