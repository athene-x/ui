import { IconBuildingCommunity } from "@tabler/icons-react"
import { cookies } from "next/headers"
import { AspectRatio } from "@athene-x/ui/components/aspect-ratio"
import { Separator } from "@athene-x/ui/components/separator"
import { Toaster } from "@athene-x/ui/components/toast"

import { CommandPalette } from "@/components/shell/command-palette"
import { ModeToggle } from "@/components/shell/mode-toggle"
import { MobileSidebarNav, SidebarNav } from "@/components/shell/sidebar-nav"
import { ThemeSelect } from "@/components/shell/theme-select"
import { parseTheme, THEME_COOKIE } from "@/lib/theme"

export default async function DemoLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value)

  return (
    <div className="flex min-h-svh bg-background text-foreground">
      <aside className="hidden w-60 shrink-0 flex-col gap-6 p-4 md:flex">
        <div className="flex items-center gap-2 px-3 font-heading text-lg font-semibold">
          <AspectRatio
            aria-hidden="true"
            className="grid w-8 shrink-0 place-items-center rounded-md bg-muted"
          >
            <IconBuildingCommunity className="size-5" />
          </AspectRatio>
          Acme Admin
        </div>
        <SidebarNav />
      </aside>
      <Separator
        decorative
        orientation="vertical"
        className="hidden md:block"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-end gap-2 px-4 md:px-6">
          <MobileSidebarNav />
          <CommandPalette />
          <ThemeSelect initial={theme} />
          <ModeToggle />
        </header>
        <Separator decorative />
        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
      <Toaster />
    </div>
  )
}
