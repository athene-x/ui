"use client"

import { IconArrowRight, IconCheck, IconMessage } from "@tabler/icons-react"
import { useState } from "react"

import { Avatar, AvatarFallback } from "@athene-x/ui/components/avatar"
import { Badge } from "@athene-x/ui/components/badge"
import {
  DescriptionList,
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListTerm,
} from "@athene-x/ui/components/description-list"
import {
  Gantt,
  GanttBar,
  GanttList,
  GanttRow,
  GanttTimeline,
  GanttTodayButton,
  GanttToolbar,
  type GanttBarProps,
} from "@athene-x/ui/components/gantt"
import {
  NativeSelect,
  NativeSelectOption,
} from "@athene-x/ui/components/native-select"
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@athene-x/ui/components/sheet"
import {
  Timeline,
  TimelineIndicator,
  TimelineItem,
  TimelineTime,
  TimelineTitle,
} from "@athene-x/ui/components/timeline"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@athene-x/ui/components/toggle-group"
import type { GanttScale } from "@athene-x/ui/lib/gantt"

import { taskStatuses, type Task } from "@/features/tasks/data"

type View = "task" | "person"

// Zooming out shows a wider window, so each scale has something to show.
const ranges: Record<GanttScale, { label: string; start: Date; end: Date }> = {
  day: {
    label: "Days",
    start: new Date(2026, 10, 23),
    end: new Date(2026, 11, 31),
  },
  week: {
    label: "Weeks",
    start: new Date(2026, 10, 2),
    end: new Date(2027, 0, 31),
  },
  month: {
    label: "Months",
    start: new Date(2026, 8, 1),
    end: new Date(2027, 2, 31),
  },
  quarter: {
    label: "Quarters",
    start: new Date(2026, 0, 1),
    end: new Date(2027, 11, 31),
  },
  year: {
    label: "Years",
    start: new Date(2025, 0, 1),
    end: new Date(2028, 11, 31),
  },
}

function variantOf(task: Task, column: string): GanttBarProps["variant"] {
  if (column === "done") return "success"
  if (task.priority === "high") return "destructive"
  if (column === "doing") return "brand"
  return "neutral"
}

const dateFormat = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  year: "numeric",
})

export function TaskSchedule({ tasks }: { tasks: Record<string, Task[]> }) {
  const [view, setView] = useState<View>("task")
  const [scale, setScale] = useState<GanttScale>("day")
  const [selected, setSelected] = useState<{ task: Task; column: string }>()

  const entries = taskStatuses.flatMap((column) =>
    (tasks[column.id] ?? []).map((task) => ({ task, column: column.id }))
  )
  const people = [
    ...new Map(
      entries.map(({ task }) => [task.assignee.name, task.assignee])
    ).values(),
  ]

  function bar({ task, column }: (typeof entries)[number]) {
    return (
      <GanttBar
        key={task.id}
        id={task.id}
        start={task.start}
        end={task.end}
        label={task.title}
        variant={variantOf(task, column)}
        onClick={() => setSelected({ task, column })}
      >
        {view === "person" ? task.title : task.id.toUpperCase()}
      </GanttBar>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Gantt
        start={ranges[scale].start}
        end={ranges[scale].end}
        scale={scale}
        label="Task schedule"
        locale="en"
      >
        <GanttToolbar className="justify-between">
          <ToggleGroup
            aria-label="Group the schedule"
            variant="outline"
            value={[view]}
            onValueChange={(value) => {
              if (value[0]) setView(value[0] as View)
            }}
          >
            <ToggleGroupItem value="task">By task</ToggleGroupItem>
            <ToggleGroupItem value="person">By person</ToggleGroupItem>
          </ToggleGroup>
          <div className="flex items-center gap-2">
            <NativeSelect
              size="sm"
              aria-label="Scale"
              value={scale}
              onChange={(event) => setScale(event.target.value as GanttScale)}
            >
              {Object.entries(ranges).map(([value, range]) => (
                <NativeSelectOption key={value} value={value}>
                  {range.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <GanttTodayButton />
          </div>
        </GanttToolbar>
        <GanttList title={view === "task" ? "Task" : "Person"} />
        <GanttTimeline>
          {view === "task"
            ? entries.map((entry) => (
                <GanttRow
                  key={entry.task.id}
                  id={entry.task.id}
                  textLabel={`${entry.task.title}, ${entry.task.assignee.name}`}
                  label={
                    <>
                      <Avatar size="sm" decorative>
                        <AvatarFallback>
                          {entry.task.assignee.initials}
                        </AvatarFallback>
                      </Avatar>
                      {entry.task.title}
                    </>
                  }
                >
                  {bar(entry)}
                </GanttRow>
              ))
            : people.map((person) => (
                <GanttRow
                  key={person.name}
                  id={person.name}
                  textLabel={person.name}
                  label={
                    <>
                      <Avatar size="sm" decorative>
                        <AvatarFallback>{person.initials}</AvatarFallback>
                      </Avatar>
                      {person.name}
                    </>
                  }
                >
                  {entries
                    .filter(({ task }) => task.assignee.name === person.name)
                    .map(bar)}
                </GanttRow>
              ))}
        </GanttTimeline>
      </Gantt>

      <Sheet
        open={selected !== undefined}
        onOpenChange={(open) => {
          if (!open) setSelected(undefined)
        }}
      >
        <SheetContent>
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.task.title}</SheetTitle>
                <SheetDescription>
                  {dateFormat.formatRange(
                    selected.task.start,
                    selected.task.end
                  )}
                </SheetDescription>
              </SheetHeader>
              <SheetBody>
                <DescriptionList appearance="divided">
                  <DescriptionListItem>
                    <DescriptionListTerm>Assignee</DescriptionListTerm>
                    <DescriptionListDetails className="flex items-center gap-2">
                      <Avatar size="sm" decorative>
                        <AvatarFallback>
                          {selected.task.assignee.initials}
                        </AvatarFallback>
                      </Avatar>
                      {selected.task.assignee.name}
                    </DescriptionListDetails>
                  </DescriptionListItem>
                  <DescriptionListItem>
                    <DescriptionListTerm>Status</DescriptionListTerm>
                    <DescriptionListDetails>
                      <Badge size="sm" variant="secondary">
                        {
                          taskStatuses.find(
                            (column) => column.id === selected.column
                          )?.label
                        }
                      </Badge>
                    </DescriptionListDetails>
                  </DescriptionListItem>
                  <DescriptionListItem>
                    <DescriptionListTerm>Priority</DescriptionListTerm>
                    <DescriptionListDetails>
                      {selected.task.priority === "high" ? (
                        <Badge size="sm" variant="destructive">
                          High
                        </Badge>
                      ) : (
                        "Normal"
                      )}
                    </DescriptionListDetails>
                  </DescriptionListItem>
                  <DescriptionListItem>
                    <DescriptionListTerm>Comments</DescriptionListTerm>
                    <DescriptionListDetails
                      className="tabular-nums"
                      emptyLabel="No comments"
                    >
                      {selected.task.comments || null}
                    </DescriptionListDetails>
                  </DescriptionListItem>
                </DescriptionList>
                <section className="mt-6 flex flex-col gap-3">
                  <h3 className="font-heading text-base font-semibold">
                    Activity
                  </h3>
                  <Timeline aria-label="Activity" size="sm">
                    <TimelineItem>
                      <TimelineIndicator />
                      <TimelineTitle>
                        {selected.task.assignee.name} started the task
                      </TimelineTitle>
                      <TimelineTime
                        dateTime={selected.task.start.toISOString()}
                      >
                        {dateFormat.format(selected.task.start)}
                      </TimelineTime>
                    </TimelineItem>
                    {selected.task.comments > 0 && (
                      <TimelineItem>
                        <TimelineIndicator variant="brand">
                          <IconMessage />
                        </TimelineIndicator>
                        <TimelineTitle>
                          {selected.task.comments === 1
                            ? "1 comment"
                            : `${selected.task.comments} comments`}
                        </TimelineTitle>
                      </TimelineItem>
                    )}
                    <TimelineItem>
                      <TimelineIndicator
                        variant={
                          selected.column === "done" ? "success" : "default"
                        }
                      >
                        {selected.column === "done" ? (
                          <IconCheck />
                        ) : (
                          <IconArrowRight />
                        )}
                      </TimelineIndicator>
                      <TimelineTitle>
                        Moved to{" "}
                        {
                          taskStatuses.find(
                            (column) => column.id === selected.column
                          )?.label
                        }
                      </TimelineTitle>
                    </TimelineItem>
                  </Timeline>
                </section>
              </SheetBody>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
