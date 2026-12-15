import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@athene-x/ui/components/pagination"

// `showLabel={false}`: Previous and Next as square icon buttons, still named
// for screen readers.
export function IconOnly() {
  return (
    <div className="grid w-fit gap-2">
      <p className="text-sm text-muted-foreground">Icon only</p>
      <Pagination navigationLabel="Customers pages">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href="#page-1" showLabel={false} />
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
            <PaginationLink href="#page-3">3</PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationEllipsis />
          </PaginationItem>
          <PaginationItem>
            <PaginationNext href="#page-3" showLabel={false} />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}

// `disabled`: on the first page, Previous is dimmed, has no `href` and takes
// no click.
export function FirstPage() {
  return (
    <div className="grid w-fit gap-2">
      <p className="text-sm text-muted-foreground">
        First page: Previous disabled
      </p>
      <Pagination navigationLabel="Orders pages">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href="#page-0" disabled />
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#page-1" isActive>
              1
            </PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#page-2">2</PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationNext href="#page-2" />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}

// `loading`: the page being fetched shows a spinner and takes no second
// click.
export function Loading() {
  return (
    <div className="grid w-fit gap-2">
      <p className="text-sm text-muted-foreground">Page 3 loading</p>
      <Pagination navigationLabel="Invoices pages">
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
            <PaginationLink loading loadingLabel="Loading page 3">
              3
            </PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationNext href="#page-3" />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}
