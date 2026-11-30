export type Task = {
  id: string
  title: string
  assignee: { initials: string; name: string }
  priority: "high" | "normal"
  comments: number
  start: Date
  end: Date
}

export const taskStatuses = [
  { id: "backlog", label: "Backlog" },
  { id: "todo", label: "To do" },
  { id: "doing", label: "In progress" },
  { id: "done", label: "Done" },
]

const somchai = { initials: "SK", name: "Somchai Kittisak" }
const preeya = { initials: "PN", name: "Preeya Naree" }
const wanida = { initials: "WT", name: "Wanida Thongdee" }
const dec = (day: number) => new Date(2026, 11, day)

export const initialTasks: Record<string, Task[]> = {
  backlog: [
    {
      id: "t-101",
      title: "Import customers from the old CRM",
      assignee: preeya,
      priority: "normal",
      comments: 2,
      start: dec(14),
      end: dec(22),
    },
  ],
  todo: [
    {
      id: "t-102",
      title: "Payment page times out on slow connections",
      assignee: somchai,
      priority: "high",
      comments: 5,
      start: dec(7),
      end: dec(10),
    },
    {
      id: "t-103",
      title: "Update the privacy policy for Thai PDPA",
      assignee: wanida,
      priority: "normal",
      comments: 0,
      start: dec(8),
      end: dec(15),
    },
  ],
  doing: [
    {
      id: "t-104",
      title: "Invoice export to Excel",
      assignee: somchai,
      priority: "normal",
      comments: 1,
      start: dec(1),
      end: dec(9),
    },
  ],
  done: [
    {
      id: "t-105",
      title: "Set up the staging server",
      assignee: preeya,
      priority: "normal",
      comments: 3,
      start: new Date(2026, 10, 24),
      end: dec(2),
    },
  ],
}
