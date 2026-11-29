"use client"

import { IconSettings, IconShape, IconUsers } from "@tabler/icons-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@athene-x/ui/lib/utils"

const items = [
  { title: "Customers", href: "/customers", icon: IconUsers },
  { title: "Settings", href: "/settings", icon: IconSettings },
  { title: "Playground", href: "/playground", icon: IconShape },
]

export function SidebarNav() {
  const pathname = usePathname()

  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {items.map(({ title, href, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`)
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
              active && "bg-muted font-medium text-foreground"
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {title}
          </Link>
        )
      })}
    </nav>
  )
}
