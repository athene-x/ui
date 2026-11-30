import type { Metadata } from "next"

import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@athene-x/ui/components/navigation-menu"
import {
  PageHeader,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"

import { DangerZone } from "@/features/settings/components/danger-zone"
import { SessionTimeout } from "@/features/settings/components/session-timeout"

export const metadata: Metadata = { title: "Settings" }

export default function SettingsPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader>
        <PageHeaderTitle>Settings</PageHeaderTitle>
      </PageHeader>

      <NavigationMenu
        aria-label="Settings sections"
        positioner={{ popupLabel: "Workspace settings" }}
      >
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Workspace</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="#workspace">
                Workspace details
              </NavigationMenuLink>
              <NavigationMenuLink href="#timeout-label">
                Session timeout
              </NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink href="#danger-zone">
              Danger zone
            </NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>

      <Card id="workspace">
        <CardHeader>
          <CardTitle render={<h2>Workspace</h2>} />
          <CardDescription>Shown to your team and customers.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="workspace-name">Workspace name</Label>
            <Input id="workspace-name" defaultValue="Acme" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="support-email">Support email</Label>
            <Input
              id="support-email"
              type="email"
              defaultValue="support@acme.example"
            />
          </div>
          <SessionTimeout />
        </CardContent>
        <CardFooter className="justify-end">
          <Button>Save changes</Button>
        </CardFooter>
      </Card>

      <Card id="danger-zone" variant="destructive">
        <CardHeader>
          <CardTitle render={<h2>Danger zone</h2>} />
          <CardDescription>
            Deleting the workspace removes all of its data.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <DangerZone />
        </CardFooter>
      </Card>
    </div>
  )
}
