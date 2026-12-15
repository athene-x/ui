"use client"

import { IconCalendarEvent, IconLayoutKanban } from "@tabler/icons-react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@athene-x/ui/components/empty"
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@athene-x/ui/components/tabs"

// The board and the schedule need kanban and gantt, which are not rebuilt on
// shadcn yet. They return (with the shared task state in data.ts) once those
// components are back.
export function TaskViews() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader>
        <PageHeaderTitle>Tasks</PageHeaderTitle>
        <PageHeaderDescription>
          The task board and schedule return when kanban and gantt are rebuilt.
        </PageHeaderDescription>
      </PageHeader>
      <Tabs defaultValue="board">
        <TabsList aria-label="Task views">
          <TabsTrigger value="board">Board</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
        </TabsList>
        <TabsContent value="board">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <IconLayoutKanban />
              </EmptyMedia>
              <EmptyTitle>The board is coming back</EmptyTitle>
              <EmptyDescription>
                It returns when the kanban component is rebuilt.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </TabsContent>
        <TabsContent value="schedule">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <IconCalendarEvent />
              </EmptyMedia>
              <EmptyTitle>The schedule is coming back</EmptyTitle>
              <EmptyDescription>
                It returns when the gantt component is rebuilt.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </TabsContent>
      </Tabs>
    </div>
  )
}
