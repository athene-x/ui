import { IconFolderOpen, IconInfoCircle, IconUser } from "@tabler/icons-react"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@athene-x/ui/components/accordion"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@athene-x/ui/components/alert"
import { AspectRatio } from "@athene-x/ui/components/aspect-ratio"
import { Badge, badgeVariants } from "@athene-x/ui/components/badge"
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@athene-x/ui/components/breadcrumb"
import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardLink,
  CardTitle,
} from "@athene-x/ui/components/card"
import {
  DescriptionList,
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListTerm,
} from "@athene-x/ui/components/description-list"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@athene-x/ui/components/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemHeader,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@athene-x/ui/components/item"
import { Kbd, KbdGroup } from "@athene-x/ui/components/kbd"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPositioner,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@athene-x/ui/components/navigation-menu"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@athene-x/ui/components/pagination"
import { Skeleton } from "@athene-x/ui/components/skeleton"
import { Spinner } from "@athene-x/ui/components/spinner"
import {
  Timeline,
  TimelineDescription,
  TimelineIndicator,
  TimelineItem,
  TimelineTime,
  TimelineTitle,
} from "@athene-x/ui/components/timeline"

/** Content and navigation components, with their main props. */
export function Basics() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <Alert>
          <IconInfoCircle />
          <AlertTitle>Invoices are ready</AlertTitle>
          <AlertDescription>
            The December invoices were sent to every customer.
          </AlertDescription>
          <AlertAction>
            <Button size="sm" variant="outline">
              Review
            </Button>
          </AlertAction>
        </Alert>
        <Alert variant="destructive">
          <AlertTitle>Payment failed</AlertTitle>
          <AlertDescription>The card on file was declined.</AlertDescription>
        </Alert>

        <div className="flex flex-wrap items-center gap-2">
          <Badge>Active</Badge>
          <Badge variant="secondary">Draft</Badge>
          <Badge variant="outline">Archived</Badge>
          <a href="#badges" className={badgeVariants({ variant: "outline" })}>
            Badge link
          </a>
        </div>

        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbEllipsis />
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Server components</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Card>
          <CardHeader>
            <CardTitle>
              <CardLink href="#plan">Team plan</CardLink>
            </CardTitle>
            <CardDescription>Billed every month.</CardDescription>
            <CardAction>
              <Badge variant="secondary">Current</Badge>
            </CardAction>
          </CardHeader>
          <CardContent>
            <DescriptionList>
              <DescriptionListItem>
                <DescriptionListTerm>Seats</DescriptionListTerm>
                <DescriptionListDetails>12 of 20</DescriptionListDetails>
              </DescriptionListItem>
              <DescriptionListItem>
                <DescriptionListTerm>Renews</DescriptionListTerm>
                <DescriptionListDetails>January 1</DescriptionListDetails>
              </DescriptionListItem>
            </DescriptionList>
          </CardContent>
          <CardFooter>
            <p className="text-sm text-muted-foreground">Updated today</p>
          </CardFooter>
        </Card>

        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <IconFolderOpen />
            </EmptyMedia>
            <EmptyTitle>No projects yet</EmptyTitle>
            <EmptyDescription>
              Projects you create show up here.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="sm">New project</Button>
          </EmptyContent>
        </Empty>

        <ItemGroup>
          <Item variant="outline">
            <ItemHeader>
              <span className="text-xs text-muted-foreground">Owner</span>
            </ItemHeader>
            <ItemMedia variant="icon">
              <IconUser />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>Somchai Rakdee</ItemTitle>
              <ItemDescription>somchai@example.com</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button size="sm" variant="outline">
                Message
              </Button>
            </ItemActions>
            <ItemFooter>
              <span className="text-xs text-muted-foreground">
                Joined in 2024
              </span>
            </ItemFooter>
          </Item>
          <ItemSeparator />
          {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- the link's text is the item's children */}
          <Item render={<a href="#billing" />}>
            <ItemContent>
              <ItemTitle>Billing</ItemTitle>
              <ItemDescription>Invoices and payment methods</ItemDescription>
            </ItemContent>
          </Item>
        </ItemGroup>
      </div>

      <div className="flex flex-col gap-6">
        <PageHeader>
          {/* oxlint-disable-next-line jsx-a11y/heading-has-content -- the heading's text is the title's children */}
          <PageHeaderTitle render={<h3 />}>Customers</PageHeaderTitle>
          <PageHeaderDescription>Everyone you bill.</PageHeaderDescription>
          <PageHeaderActions>
            <Button size="sm">Add customer</Button>
          </PageHeaderActions>
        </PageHeader>

        <AspectRatio
          ratio={16 / 9}
          className="grid place-items-center rounded-lg bg-muted text-sm text-muted-foreground"
        >
          16:9
        </AspectRatio>

        <p className="flex items-center gap-2 text-sm">
          Search with
          <KbdGroup>
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
        </p>

        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Spinner className="ms-auto" />
        </div>

        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious href="#page-1" />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#page-1">1</PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#page-2" isActive>
                2
              </PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext href="#page-3" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>

        <Timeline>
          <TimelineItem>
            <TimelineIndicator variant="success" />
            <TimelineTitle>Order placed</TimelineTitle>
            <TimelineTime dateTime="2026-12-01">December 1</TimelineTime>
            <TimelineDescription>Paid by card.</TimelineDescription>
          </TimelineItem>
          <TimelineItem>
            <TimelineIndicator />
            <TimelineTitle>Shipped</TimelineTitle>
            <TimelineTime dateTime="2026-12-03">December 3</TimelineTime>
          </TimelineItem>
        </Timeline>

        <Accordion>
          <AccordionItem value="refunds">
            <AccordionTrigger>Can I get a refund?</AccordionTrigger>
            <AccordionContent>
              Yes, within 30 days of the purchase.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="seats">
            <AccordionTrigger>Can I add seats later?</AccordionTrigger>
            <AccordionContent>Yes, from the billing page.</AccordionContent>
          </AccordionItem>
        </Accordion>

        <NavigationMenu aria-label="Workspace" positioner={false}>
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuTrigger>Customers</NavigationMenuTrigger>
              <NavigationMenuIndicator />
              <NavigationMenuContent>
                <NavigationMenuLink href="#customers">
                  Customer list
                </NavigationMenuLink>
                <NavigationMenuLink href="#new-customer">
                  Add customer
                </NavigationMenuLink>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink
                href="#reports"
                className={navigationMenuTriggerStyle()}
              >
                Reports
              </NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
          <NavigationMenuPositioner popupLabel="Customer pages" />
        </NavigationMenu>
      </div>
    </div>
  )
}
