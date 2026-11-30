"use client"

import {
  IconLayoutKanban,
  IconSettings,
  IconShape,
  IconUsers,
} from "@tabler/icons-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@athene-x/ui/components/sidebar"

const items = [
  { title: "Customers", href: "/customers", icon: IconUsers },
  { title: "Tasks", href: "/tasks", icon: IconLayoutKanban },
  { title: "Settings", href: "/settings", icon: IconSettings },
  { title: "Playground", href: "/playground", icon: IconShape },
]

export function SidebarNav() {
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = useSidebar()

  return (
    <nav aria-label="Main">
      <SidebarMenu>
        {items.map(({ title, href, icon: Icon }) => (
          <SidebarMenuItem key={href}>
            <SidebarMenuButton
              isActive={pathname === href || pathname.startsWith(`${href}/`)}
              tooltip={title}
              render={
                <Link
                  href={href}
                  onNavigate={() => {
                    if (isMobile) setOpenMobile(false)
                  }}
                />
              }
            >
              <Icon aria-hidden="true" />
              <span>{title}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </nav>
  )
}
