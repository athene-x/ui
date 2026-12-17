"use client"

import { IconMessage } from "@tabler/icons-react"
import { useState } from "react"
import type * as React from "react"

import { Avatar, AvatarFallback } from "@athene-x/ui/components/avatar"
import { Badge } from "@athene-x/ui/components/badge"
import { Field, FieldLabel } from "@athene-x/ui/components/field"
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
import { Switch } from "@athene-x/ui/components/switch"
import { toast } from "@athene-x/ui/components/toast"

import { taskStatuses, type Task } from "@/features/tasks/data"

type Board = Record<string, Task[]>

/** Moves one card back to where a move started, leaving other moves alone. */
function undoMove(board: Board, move: KanbanCardMove): Board {
  const task = Object.values(board)
    .flat()
    .find((item) => item.id === move.cardId)
  if (!task) return board
  const without = Object.fromEntries(
    Object.entries(board).map(([column, items]) => [
      column,
      items.filter((item) => item.id !== move.cardId),
    ])
  )
  const column = [...(without[move.from.column] ?? [])]
  column.splice(move.from.index, 0, task)
  return { ...without, [move.from.column]: column }
}

export function TaskBoard({
  tasks,
  onTasksChange: setTasks,
}: {
  tasks: Board
  onTasksChange: React.Dispatch<React.SetStateAction<Board>>
}) {
  const [failSaves, setFailSaves] = useState(false)

  function save(next: Board, { move }: { move: KanbanCardMove }) {
    setTasks(next)
    // Simulates the API call; the demo has no backend.
    setTimeout(() => {
      if (!failSaves) return
      // Undoes only this card, so a move made meanwhile is kept.
      setTasks((current) => undoMove(current, move))
      const task = Object.values(next)
        .flat()
        .find((item) => item.id === move.cardId)
      toast.add({
        title: "Couldn't move the task",
        description: `${task?.title ?? "The task"} was put back. Try again.`,
        type: "error",
      })
    }, 800)
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Drag a card by its handle, or focus the handle and press Space, the
        arrow keys and Space again.
      </p>
      <Field orientation="horizontal" className="min-h-9">
        {/* A plain Field does not link its label: htmlFor and id do. */}
        <Switch
          id="fail-saves"
          checked={failSaves}
          onCheckedChange={setFailSaves}
        />
        <FieldLabel htmlFor="fail-saves">Make saving fail</FieldLabel>
      </Field>

      <Kanban value={tasks} onValueChange={save}>
        {taskStatuses.map((column) => (
          <KanbanColumn key={column.id} value={column.id} label={column.label}>
            <KanbanColumnHeader>
              <KanbanColumnTitle>{column.label}</KanbanColumnTitle>
              <Badge size="sm" variant="secondary">
                {tasks[column.id]?.length ?? 0}
              </Badge>
            </KanbanColumnHeader>
            <KanbanColumnContent emptyLabel="No tasks">
              {tasks[column.id]?.map((task) => (
                <KanbanCard
                  key={task.id}
                  id={task.id}
                  label={task.title}
                  className="grid gap-3"
                >
                  <div className="flex items-start gap-2">
                    <KanbanCardHandle aria-label={`Move ${task.title}`} />
                    <p className="min-w-0 flex-1 leading-snug font-medium">
                      {task.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <span className="text-xs">{task.id.toUpperCase()}</span>
                    {task.priority === "high" && (
                      <Badge size="sm" variant="destructive">
                        High
                      </Badge>
                    )}
                    {task.comments > 0 && (
                      <span className="ms-auto flex items-center gap-1 text-xs">
                        <IconMessage aria-hidden="true" className="size-3.5" />
                        <span className="sr-only">Comments:</span>
                        {task.comments}
                      </span>
                    )}
                    <Avatar
                      size="sm"
                      decorative
                      className={task.comments > 0 ? undefined : "ms-auto"}
                    >
                      <AvatarFallback>{task.assignee.initials}</AvatarFallback>
                    </Avatar>
                  </div>
                </KanbanCard>
              ))}
            </KanbanColumnContent>
          </KanbanColumn>
        ))}
      </Kanban>
    </div>
  )
}
