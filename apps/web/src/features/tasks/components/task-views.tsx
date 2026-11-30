"use client"

import { useState } from "react"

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

import { TaskBoard } from "@/features/tasks/components/task-board"
import { TaskSchedule } from "@/features/tasks/components/task-schedule"
import { initialTasks } from "@/features/tasks/tasks"

export function TaskViews() {
  // Shared so a card moved on the board shows in its new state on the
  // schedule.
  const [tasks, setTasks] = useState(initialTasks)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader>
        <PageHeaderTitle>Tasks</PageHeaderTitle>
        <PageHeaderDescription>
          The same tasks as a board and as a schedule.
        </PageHeaderDescription>
      </PageHeader>
      <Tabs defaultValue="board">
        <TabsList aria-label="Task views">
          <TabsTrigger value="board">Board</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
        </TabsList>
        <TabsContent value="board">
          <TaskBoard tasks={tasks} onTasksChange={setTasks} />
        </TabsContent>
        <TabsContent value="schedule">
          <TaskSchedule tasks={tasks} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
