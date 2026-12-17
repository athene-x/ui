import {
  IconFileInvoice,
  IconHome,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@athene-x/ui/components/sidebar"

const pages = [
  { title: "Home", icon: IconHome, active: true },
  { title: "Customers", icon: IconUsers },
  { title: "Invoices", icon: IconFileInvoice },
  { title: "Settings", icon: IconSettings },
]

function Pages() {
  return (
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel>Workspace</SidebarGroupLabel>
        <SidebarMenu>
          {pages.map(({ title, icon: Icon, active }) => (
            <SidebarMenuItem key={title}>
              <SidebarMenuButton
                render={<a href={`#${title.toLowerCase()}`} />}
                isActive={active}
                tooltip={title}
              >
                <Icon aria-hidden="true" />
                <span>{title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>
    </SidebarContent>
  )
}

// The panel is `position: fixed`; the frame's transform keeps it inside the
// frame, so the example shows a sidebar beside its page.
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-80 w-full max-w-3xl transform-gpu overflow-hidden rounded-lg border">
      {children}
    </div>
  )
}

// `width` on `SidebarProvider`: a wider panel than upstream's 16rem, here
// 20rem. `sidebarLabel` names it for screen readers.
export function CustomWidth() {
  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted-foreground">Sidebar 20rem wide</p>
      <Frame>
        <SidebarProvider width="20rem" cookieName={false} className="min-h-0">
          <Sidebar collapsible="icon" sidebarLabel="Wide navigation">
            <Pages />
          </Sidebar>
          <SidebarInset
            className="gap-2 p-4"
            render={<section aria-label="Wide page" />}
          >
            <SidebarTrigger />
            <p className="text-sm">Page content</p>
          </SidebarInset>
        </SidebarProvider>
      </Frame>
    </div>
  )
}

// `iconWidth` on `SidebarProvider`: the collapsed icon rail, here 4rem
// instead of upstream's 3rem. Starts collapsed (`defaultOpen={false}`).
export function CustomIconWidth() {
  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted-foreground">Icon rail 4rem wide</p>
      <Frame>
        <SidebarProvider
          iconWidth="4rem"
          defaultOpen={false}
          cookieName={false}
          className="min-h-0"
        >
          <Sidebar collapsible="icon" sidebarLabel="Icon navigation">
            <Pages />
          </Sidebar>
          <SidebarInset
            className="gap-2 p-4"
            render={<section aria-label="Icon page" />}
          >
            <SidebarTrigger />
            <p className="text-sm">Page content</p>
          </SidebarInset>
        </SidebarProvider>
      </Frame>
    </div>
  )
}
