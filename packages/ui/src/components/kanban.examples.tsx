"use client"

import { useState } from "react"

import { Badge } from "@athene-x/ui/components/badge"
import {
  Kanban,
  KanbanCard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHeader,
  KanbanColumnTitle,
} from "@athene-x/ui/components/kanban"

type Task = { id: string; title: string }

const columns = [
  { id: "todo", label: "To do" },
  { id: "doing", label: "In progress" },
  { id: "done", label: "Done" },
]

const tasks: Record<string, Task[]> = {
  todo: [
    { id: "t1", title: "Write release notes" },
    { id: "t2", title: "Fix login redirect" },
  ],
  doing: [{ id: "t3", title: "Review invoice export" }],
  done: [],
}

function Board({ lockedColumn }: { lockedColumn?: string }) {
  const [value, setValue] = useState(tasks)
  return (
    <Kanban value={value} onValueChange={setValue}>
      {columns.map((column) => (
        <KanbanColumn
          key={column.id}
          value={column.id}
          label={column.label}
          disabled={column.id === lockedColumn}
        >
          <KanbanColumnHeader>
            <KanbanColumnTitle>{column.label}</KanbanColumnTitle>
            <Badge variant="secondary">{value[column.id]?.length ?? 0}</Badge>
          </KanbanColumnHeader>
          <KanbanColumnContent>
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
}

/** Three columns with a card count each; the empty one says so. */
export function Basic() {
  return <Board />
}

/** "In progress" is locked: its cards stay put and none can be dropped in. */
export function DisabledColumn() {
  return <Board lockedColumn="doing" />
}
