"use client"

import {
  IconMenu2,
  IconSettings,
  IconShape,
  IconUsers,
} from "@tabler/icons-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"

import { Button } from "@athene-x/ui/components/button"
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@athene-x/ui/components/sheet"
import { cn } from "@athene-x/ui/lib/utils"

const items = [
  { title: "Customers", href: "/customers", icon: IconUsers },
  { title: "Settings", href: "/settings", icon: IconSettings },
  { title: "Playground", href: "/playground", icon: IconShape },
]

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()

  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {items.map(({ title, href, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`)
        return (
          <Link
            key={href}
            href={href}
            onNavigate={onNavigate}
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

export function MobileSidebarNav() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 48rem)")
    function closeAtDesktopWidth() {
      if (desktop.matches) setOpen(false)
    }
    desktop.addEventListener("change", closeAtDesktopWidth)
    return () => desktop.removeEventListener("change", closeAtDesktopWidth)
  }, [])

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon" aria-label="Open navigation" />
        }
        className="me-auto md:hidden"
      >
        <IconMenu2 aria-hidden="true" />
      </SheetTrigger>
      <SheetContent
        side="left"
        size="sm"
        className="w-72"
        closeLabel="Close navigation"
      >
        <SheetHeader>
          <SheetTitle>Acme Admin</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <SidebarNav onNavigate={() => setOpen(false)} />
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}
