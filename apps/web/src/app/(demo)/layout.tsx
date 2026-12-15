import { IconBuildingCommunity } from "@tabler/icons-react"
import { cookies } from "next/headers"
import type * as React from "react"

import { AspectRatio } from "@athene-x/ui/components/aspect-ratio"
import { Separator } from "@athene-x/ui/components/separator"
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@athene-x/ui/components/sidebar"
import { Toaster } from "@athene-x/ui/components/toast"

import { CommandPalette } from "@/components/shell/command-palette"
import { ModeToggle } from "@/components/shell/mode-toggle"
import { SidebarNav } from "@/components/shell/sidebar-nav"
import { ThemeSelect } from "@/components/shell/theme-select"
import { parseStyle, STYLE_COOKIE } from "@/lib/theme"

const sidebarCookie = "sidebar_state"

export default async function DemoLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const preferences = await cookies()
  const style = parseStyle(preferences.get(STYLE_COOKIE)?.value)
  const sidebarOpen = preferences.get(sidebarCookie)?.value !== "false"

  return (
    <SidebarProvider
      defaultOpen={sidebarOpen}
      width="15rem"
      cookieName={sidebarCookie}
    >
      <Sidebar sidebarLabel="Workspace navigation" collapsible="icon">
        <SidebarHeader>
          <div className="flex min-w-0 items-center gap-2 font-heading text-lg font-semibold group-data-[collapsible=icon]/sidebar:justify-center">
            <AspectRatio
              ratio={1}
              aria-hidden="true"
              className="grid w-8 shrink-0 place-items-center rounded-md bg-muted"
            >
              <IconBuildingCommunity className="size-5" />
            </AspectRatio>
            <span className="truncate group-data-[collapsible=icon]/sidebar:sr-only">
              Acme Admin
            </span>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarNav />
        </SidebarContent>
      </Sidebar>
      <SidebarInset render={<div />}>
        <header className="flex h-14 items-center justify-end gap-2 px-4 md:px-6">
          <SidebarTrigger className="me-auto" />
          <CommandPalette />
          <ThemeSelect initial={style} />
          <ModeToggle />
        </header>
        <Separator decorative />
        <main className="flex-1 p-4 md:p-8">{children}</main>
      </SidebarInset>
      <Toaster />
    </SidebarProvider>
  )
}
