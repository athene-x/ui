"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@athene-x/ui/components/sidebar"

import { pages } from "@/components/shell/pages"

export function SidebarNav() {
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = useSidebar()

  return (
    <nav aria-label="Main">
      <SidebarMenu>
        {pages.map(({ title, href, icon: Icon }) => (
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
