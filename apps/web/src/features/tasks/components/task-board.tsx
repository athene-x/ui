"use client"

import { IconMessage } from "@tabler/icons-react"
import { useState } from "react"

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

import { columns, type Task } from "@/features/tasks/tasks"

export function TaskBoard({
  tasks,
  onTasksChange: setTasks,
}: {
  tasks: Record<string, Task[]>
  onTasksChange: (next: Record<string, Task[]>) => void
}) {
  const [failSaves, setFailSaves] = useState(false)

  function save(
    next: Record<string, Task[]>,
    { move }: { move: KanbanCardMove }
  ) {
    const previous = tasks
    setTasks(next)
    // Simulates the API call; the demo has no backend.
    setTimeout(() => {
      if (!failSaves) return
      setTasks(previous)
      const task = Object.values(previous)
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
        <Switch checked={failSaves} onCheckedChange={setFailSaves} />
        <FieldLabel>Make saving fail</FieldLabel>
      </Field>

      <Kanban value={tasks} onValueChange={save}>
        {columns.map((column) => (
          <KanbanColumn key={column.id} value={column.id} label={column.label}>
            <KanbanColumnHeader>
              <KanbanColumnTitle>{column.label}</KanbanColumnTitle>
              <Badge size="sm" tone="neutral">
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
                      <Badge size="sm" tone="destructive">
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
