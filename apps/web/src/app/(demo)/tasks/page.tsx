import type { Metadata } from "next"

import { TaskViews } from "@/features/tasks/components/task-views"

export const metadata: Metadata = { title: "Tasks" }

export default function TasksPage() {
  return <TaskViews />
}
