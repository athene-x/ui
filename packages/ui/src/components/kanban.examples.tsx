"use client"

import { useState } from "react"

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
} from "@athene-x/ui/components/kanban"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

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
      assignee: "Ana Kim",
      priority: "high",
    },
    {
      id: "i2",
      title: "Add a dark logo to the invoice",
      assignee: "Pim Nara",
      priority: "low",
    },
  ],
  doing: [
    {
      id: "i3",
      title: "Export reports as CSV",
      assignee: "Sam Reyes",
      priority: "low",
    },
  ],
  done: [],
}

/** Cards with a button inside are dragged by their handle. */
export function WithHandle() {
  const [value, setValue] = useState(issues)
  return (
    <Kanban value={value} onValueChange={setValue}>
      {columns.map((column) => (
        <KanbanColumn key={column.id} value={column.id} label={column.label}>
          <KanbanColumnHeader>
            <KanbanColumnTitle>{column.label}</KanbanColumnTitle>
            <Badge variant="secondary">{value[column.id]?.length ?? 0}</Badge>
          </KanbanColumnHeader>
          <KanbanColumnContent emptyLabel="Drop an issue here">
            {value[column.id]?.map((issue) => (
              <KanbanCard
                key={issue.id}
                id={issue.id}
                label={issue.title}
                className="grid gap-3"
              >
                <div className="flex items-center gap-2">
                  <KanbanCardHandle aria-label={`Move ${issue.title}`} />
                  <p className="min-w-0 flex-1 font-medium">{issue.title}</p>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`More actions for ${issue.title}`}
                  >
                    <IconPlaceholder
                      lucide="MoreHorizontalIcon"
                      tabler="IconDots"
                      hugeicons="MoreHorizontalCircle01Icon"
                      phosphor="DotsThreeOutlineIcon"
                      remixicon="RiMoreLine"
                    />
                  </Button>
                </div>
                <div className="flex items-center justify-between">
                  <Badge
                    variant={
                      issue.priority === "high" ? "default" : "secondary"
                    }
                  >
                    {issue.priority === "high" ? "High" : "Low"}
                  </Badge>
                  <span className="text-muted-foreground">
                    {issue.assignee}
                  </span>
                </div>
              </KanbanCard>
            ))}
          </KanbanColumnContent>
        </KanbanColumn>
      ))}
    </Kanban>
  )
}

type Step = { id: string; title: string; locked?: boolean }

const steps: Record<string, Step[]> = {
  todo: [
    { id: "s1", title: "Migrate the billing database", locked: true },
    { id: "s2", title: "Update the status page" },
  ],
  doing: [{ id: "s3", title: "Email the customers" }],
}

/** A locked card stays in place and says so; the others move around it. */
export function LockedCard() {
  const [value, setValue] = useState(steps)
  return (
    <Kanban value={value} onValueChange={setValue}>
      {columns.slice(0, 2).map((column) => (
        <KanbanColumn key={column.id} value={column.id} label={column.label}>
          <KanbanColumnHeader>
            <KanbanColumnTitle>{column.label}</KanbanColumnTitle>
          </KanbanColumnHeader>
          <KanbanColumnContent>
            {value[column.id]?.map((step) => (
              <KanbanCard
                key={step.id}
                id={step.id}
                label={step.title}
                disabled={step.locked}
                className="flex items-center gap-2"
              >
                <KanbanCardHandle aria-label={`Move ${step.title}`} />
                <p className="min-w-0 flex-1">{step.title}</p>
                {step.locked && <Badge variant="outline">Locked</Badge>}
              </KanbanCard>
            ))}
          </KanbanColumnContent>
        </KanbanColumn>
      ))}
    </Kanban>
  )
}
