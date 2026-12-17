import {
  IconComponents,
  IconLayoutKanban,
  IconSettings,
  IconShape,
  IconUsers,
} from "@tabler/icons-react"

/** The app's top-level pages, for the sidebar and the command palette. */
export const pages = [
  {
    title: "Customers",
    href: "/customers",
    icon: IconUsers,
    keywords: ["people", "contacts"],
  },
  {
    title: "Tasks",
    href: "/tasks",
    icon: IconLayoutKanban,
    keywords: ["board", "schedule", "kanban"],
  },
  {
    title: "Settings",
    href: "/settings",
    icon: IconSettings,
    keywords: ["preferences"],
  },
  {
    title: "Components",
    href: "/components",
    icon: IconComponents,
    keywords: ["examples", "gallery"],
  },
  {
    title: "Playground",
    href: "/playground",
    icon: IconShape,
    keywords: ["examples", "components"],
  },
]
