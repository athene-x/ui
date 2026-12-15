import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardLink,
  CardTitle,
} from "@athene-x/ui/components/card"
import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"

// `variant="destructive"`: a danger zone card. Upstream's destructive button
// is under 4.5:1 there, so the action is an outline button.
export function Destructive() {
  return (
    <Card variant="destructive" className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Danger zone</CardTitle>
        <CardDescription>
          Deleting the workspace removes all of its data.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline">Delete workspace</Button>
      </CardContent>
    </Card>
  )
}

// `variant="muted"`: a quieter card, here nested in a default one.
export function Muted() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>Where we tell you about new orders.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <Card variant="muted" size="sm">
          <CardHeader>
            <CardTitle>Email</CardTitle>
            <CardDescription>jane@example.com, daily summary</CardDescription>
          </CardHeader>
        </Card>
        <Card variant="muted" size="sm">
          <CardHeader>
            <CardTitle>Push</CardTitle>
            <CardDescription>Every new order, on two devices</CardDescription>
          </CardHeader>
        </Card>
      </CardContent>
    </Card>
  )
}

// `CardLink` in the title makes the whole card a link; the action button
// stays clickable above it.
export function Clickable() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>
          <CardLink href="#customer-42">Jane Cooper</CardLink>
        </CardTitle>
        <CardDescription>jane@example.com · Example Ltd.</CardDescription>
        <CardAction>
          <Button variant="ghost" size="icon-sm" aria-label="More actions">
            <IconPlaceholder
              lucide="MoreHorizontalIcon"
              tabler="IconDots"
              hugeicons="MoreHorizontalCircle01Icon"
              phosphor="DotsThreeIcon"
              remixicon="RiMoreLine"
            />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>Customer since March 2024. 12 open invoices.</CardContent>
    </Card>
  )
}
