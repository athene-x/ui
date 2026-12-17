import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@athene-x/ui/components/breadcrumb"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@athene-x/ui/components/dropdown-menu"

// `render` on `BreadcrumbEllipsis`: the dots become a button that opens the
// pages left out, and stay in the accessibility tree, named "More pages" by
// `moreLabel`.
export function Collapsed() {
  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted-foreground">
        Collapsed: the dots open the pages in between
      </p>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#home">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <BreadcrumbEllipsis
                    moreLabel="More pages"
                    className="size-6 rounded-md"
                    // BreadcrumbEllipsis supplies the dots and the hidden label.
                    // oxlint-disable-next-line jsx-a11y/control-has-associated-label
                    render={<button type="button" />}
                  />
                }
              />
              <DropdownMenuContent align="start">
                <DropdownMenuItem>Customers</DropdownMenuItem>
                <DropdownMenuItem>Jane Cooper</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="#invoices">Invoices</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Invoice 1042</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  )
}
