"use client"

import {
  IconDots,
  IconMail,
  IconPlus,
  IconSearch,
  IconTrash,
} from "@tabler/icons-react"
import Link from "next/link"
import { useRef, useState } from "react"

import {
  customers as initialCustomers,
  statusLabels,
  type Customer,
  type CustomerStatus,
} from "@/features/customers/data"
import { Avatar, AvatarFallback } from "@athene-x/ui/components/avatar"
import { Badge } from "@athene-x/ui/components/badge"
import { Button } from "@athene-x/ui/components/button"
import { ButtonGroup } from "@athene-x/ui/components/button-group"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@athene-x/ui/components/context-menu"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@athene-x/ui/components/dialog"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@athene-x/ui/components/drawer"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@athene-x/ui/components/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@athene-x/ui/components/empty"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@athene-x/ui/components/hover-card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@athene-x/ui/components/input-group"
import { Kbd } from "@athene-x/ui/components/kbd"
import { Label } from "@athene-x/ui/components/label"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@athene-x/ui/components/pagination"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@athene-x/ui/components/popover"
import { RadioGroup, RadioGroupItem } from "@athene-x/ui/components/radio-group"
import { ScrollArea } from "@athene-x/ui/components/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@athene-x/ui/components/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@athene-x/ui/components/table"
import { toast } from "@athene-x/ui/components/toast"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@athene-x/ui/components/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@athene-x/ui/components/tooltip"

const PAGE_SIZE = 5
const filters: { value: CustomerStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: statusLabels.active },
  { value: "suspended", label: statusLabels.suspended },
]

export function CustomerList() {
  const [customers, setCustomers] = useState(initialCustomers)
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<CustomerStatus | "all">("all")
  const [page, setPage] = useState(1)
  const [deleting, setDeleting] = useState<Customer | null>(null)
  const [pending, setPending] = useState(false)
  const [compact, setCompact] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  const needle = query.trim().toLowerCase()
  const visible = customers.filter(
    (customer) =>
      (status === "all" || customer.status === status) &&
      [customer.name, customer.email, customer.company].some((field) =>
        field.toLowerCase().includes(needle)
      )
  )
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const rows = visible.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  )

  const densityOptions = (
    <ToggleGroup<"comfortable" | "compact">
      aria-label="Row density"
      value={[compact ? "compact" : "comfortable"]}
      onValueChange={([next]) => {
        if (next) setCompact(next === "compact")
      }}
      variant="outline"
      spacing={0}
      className="self-start"
    >
      <ToggleGroupItem value="comfortable">Comfortable</ToggleGroupItem>
      <ToggleGroupItem value="compact">Compact</ToggleGroupItem>
    </ToggleGroup>
  )

  function confirmDelete() {
    if (!deleting) return
    setPending(true)
    // Simulates the API call.
    setTimeout(() => {
      setCustomers((list) => list.filter((c) => c.id !== deleting.id))
      setPending(false)
      setDeleting(null)
      toast.add({
        title: "Customer removed",
        description: `${deleting.name} was removed from the customer list.`,
        type: "success",
      })
    }, 1500)
  }

  function customerActions(customer: Customer) {
    return (
      <>
        <DropdownMenuItem
          onClick={() => {
            setQuery(customer.company)
            setPage(1)
          }}
        >
          <IconSearch aria-hidden="true" />
          Filter by company
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          tone="destructive"
          onClick={() => setDeleting(customer)}
        >
          <IconTrash aria-hidden="true" />
          Delete customer
        </DropdownMenuItem>
      </>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold">Customers</h1>
          <p className="text-sm text-muted-foreground">
            {customers.length} customers across all workspaces.
          </p>
        </div>
        <HoverCard>
          <HoverCardTrigger
            render={
              <Button
                variant="brand"
                startIcon={<IconPlus />}
                render={<Link href="/customers/new" />}
              />
            }
          >
            Add customer
          </HoverCardTrigger>
          <HoverCardContent align="end" size="sm">
            <p className="font-heading text-base/snug font-semibold">
              New customer
            </p>
            <p className="text-muted-foreground">
              Enter a name, email, and company, then choose whether to send an
              invitation.
            </p>
          </HoverCardContent>
        </HoverCard>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <InputGroup className="max-w-xs">
          <InputGroupAddon htmlFor="customer-search">
            <IconSearch aria-hidden="true" />
            <span className="sr-only">Search customers</span>
          </InputGroupAddon>
          <InputGroupInput
            id="customer-search"
            ref={searchRef}
            type="search"
            placeholder="Search by name, email or company"
            value={query}
            onValueChange={(value) => {
              setQuery(value)
              setPage(1)
            }}
          />
        </InputGroup>
        <div className="sm:hidden">
          <Select
            items={filters}
            value={status}
            onValueChange={(next) => {
              if (next === null) return
              setStatus(next)
              setPage(1)
            }}
          >
            <SelectTrigger aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent listLabel="Customer statuses">
              {filters.map((filter) => (
                <SelectItem key={filter.value} value={filter.value}>
                  {filter.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <RadioGroup
          className="hidden sm:flex"
          aria-label="Filter by status"
          orientation="horizontal"
          value={status}
          onValueChange={(next) => {
            setStatus(next)
            setPage(1)
          }}
        >
          {filters.map((filter) => (
            <div key={filter.value} className="flex min-h-9 items-center gap-2">
              <RadioGroupItem
                id={`customer-status-${filter.value}`}
                size="sm"
                value={filter.value}
              />
              <Label htmlFor={`customer-status-${filter.value}`}>
                {filter.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
        <Drawer showSwipeHandle>
          <DrawerTrigger
            render={<Button variant="outline" />}
            className="ms-auto sm:hidden"
          >
            Table options
          </DrawerTrigger>
          <DrawerContent size="sm">
            <DrawerHeader>
              <DrawerTitle>Table options</DrawerTitle>
              <DrawerDescription>
                Adjust the spacing between customer rows.
              </DrawerDescription>
            </DrawerHeader>
            {densityOptions}
          </DrawerContent>
        </Drawer>
        <Popover>
          <PopoverTrigger
            render={<Button variant="outline" />}
            className="ms-auto hidden sm:inline-flex"
          >
            Table options
          </PopoverTrigger>
          <PopoverContent align="end" size="sm" showCloseButton>
            <PopoverTitle>Table options</PopoverTitle>
            {densityOptions}
          </PopoverContent>
        </Popover>
      </div>

      <ScrollArea
        label="Customer table scroll area"
        orientation="horizontal"
        className="rounded-lg border-(length:--surface-border-width) border-border"
        viewportProps={{ className: "data-has-overflow-x:pb-3" }}
      >
        <Table
          aria-label="Customers"
          size={compact ? "sm" : "default"}
          className="min-w-136"
        >
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((customer) => (
              <TableRow key={customer.id}>
                <ContextMenu>
                  <ContextMenuTrigger render={<TableHead scope="row" />}>
                    <div className="flex items-center gap-2">
                      <Avatar size="sm" decorative>
                        <AvatarFallback>
                          {customer.name
                            .trim()
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((part) => Array.from(part)[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      {customer.name}
                    </div>
                  </ContextMenuTrigger>
                  <ContextMenuContent
                    aria-label={`Actions for ${customer.name}`}
                    size="sm"
                    finalFocus={() =>
                      document.getElementById(`customer-actions-${customer.id}`)
                    }
                  >
                    {customerActions(customer)}
                  </ContextMenuContent>
                </ContextMenu>
                <TableCell className="text-muted-foreground">
                  {customer.email}
                </TableCell>
                <TableCell>{customer.company}</TableCell>
                <TableCell>
                  <Badge
                    size="sm"
                    tone={customer.status === "active" ? "success" : "neutral"}
                  >
                    {statusLabels[customer.status]}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Email ${customer.name}`}
                            // Named by aria-label above; the <a> gets the icon as children.
                            // oxlint-disable-next-line jsx-a11y/control-has-associated-label, jsx-a11y/anchor-has-content
                            render={<a href={`mailto:${customer.email}`} />}
                          />
                        }
                      >
                        <IconMail aria-hidden="true" />
                      </TooltipTrigger>
                      <TooltipContent size="sm">Email</TooltipContent>
                    </Tooltip>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        id={`customer-actions-${customer.id}`}
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Actions for ${customer.name}`}
                          />
                        }
                      >
                        <IconDots aria-hidden="true" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" size="sm">
                        {customerActions(customer)}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={5}>
                  <Empty>
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <IconSearch />
                      </EmptyMedia>
                      <EmptyTitle>
                        {customers.length
                          ? "No customers found"
                          : "No customers yet"}
                      </EmptyTitle>
                    </EmptyHeader>
                    {customers.length > 0 && (
                      <EmptyContent>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setQuery("")
                            setStatus("all")
                            setPage(1)
                            searchRef.current?.focus()
                          }}
                        >
                          Clear filters
                        </Button>
                      </EmptyContent>
                    )}
                  </Empty>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ScrollArea>

      <Pagination navigationLabel="Customer pages" className="justify-end">
        <span className="text-sm text-muted-foreground" aria-live="polite">
          Page {currentPage} of {pageCount}
        </span>
        {pageCount > 1 && (
          <PaginationContent>
            {Array.from({ length: pageCount }, (_, index) => index + 1).map(
              (number) => (
                <PaginationItem key={number}>
                  <PaginationLink
                    isActive={currentPage === number}
                    aria-label={`Page ${number}`}
                    size="icon-sm"
                    onClick={() => setPage(number)}
                  >
                    {number}
                  </PaginationLink>
                </PaginationItem>
              )
            )}
          </PaginationContent>
        )}
        <ButtonGroup aria-label="Adjacent pages">
          <PaginationPrevious
            variant="outline"
            size="sm"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          />
          <PaginationNext
            variant="outline"
            size="sm"
            disabled={currentPage === pageCount}
            onClick={() => setPage(currentPage + 1)}
          />
        </ButtonGroup>
      </Pagination>

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open && !pending) setDeleting(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete customer?</DialogTitle>
            <DialogDescription>
              {deleting?.name} and their history will be removed. This
              can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose
              disabled={pending}
              aria-keyshortcuts={pending ? undefined : "Escape"}
              render={<Button variant="outline" />}
            >
              Cancel
              {!pending && (
                <Kbd aria-hidden="true" size="sm">
                  Esc
                </Kbd>
              )}
            </DialogClose>
            <Button
              variant="destructive"
              loading={pending}
              loadingLabel="Deleting"
              onClick={confirmDelete}
            >
              Delete customer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
