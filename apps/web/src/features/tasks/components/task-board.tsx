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
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"
import { Switch } from "@athene-x/ui/components/switch"
import { toast } from "@athene-x/ui/components/toast"

type Task = {
  id: string
  title: string
  assignee: string
  priority: "high" | "normal"
  comments: number
}

const columns = [
  { id: "backlog", label: "Backlog" },
  { id: "todo", label: "To do" },
  { id: "doing", label: "In progress" },
  { id: "done", label: "Done" },
]

const initialTasks: Record<string, Task[]> = {
  backlog: [
    {
      id: "t-101",
      title: "Import customers from the old CRM",
      assignee: "PN",
      priority: "normal",
      comments: 2,
    },
  ],
  todo: [
    {
      id: "t-102",
      title: "Payment page times out on slow connections",
      assignee: "SK",
      priority: "high",
      comments: 5,
    },
    {
      id: "t-103",
      title: "Update the privacy policy for Thai PDPA",
      assignee: "WT",
      priority: "normal",
      comments: 0,
    },
  ],
  doing: [
    {
      id: "t-104",
      title: "Invoice export to Excel",
      assignee: "SK",
      priority: "normal",
      comments: 1,
    },
  ],
  done: [],
}

export function TaskBoard() {
  const [tasks, setTasks] = useState(initialTasks)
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
    <div className="flex flex-col gap-6">
      <PageHeader>
        <PageHeaderTitle>Tasks</PageHeaderTitle>
        <PageHeaderDescription>
          Drag a card by its handle, or focus the handle and press Space, the
          arrow keys and Space again.
        </PageHeaderDescription>
      </PageHeader>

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
                      <AvatarFallback>{task.assignee}</AvatarFallback>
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
