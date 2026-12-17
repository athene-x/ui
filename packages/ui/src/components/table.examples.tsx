import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@athene-x/ui/components/table"

const customers = [
  { name: "Acme Corp", plan: "Enterprise", seats: 1200 },
  { name: "Globex", plan: "Team", seats: 48 },
  { name: "Initech", plan: "Starter", seats: 5 },
  { name: "Umbrella", plan: "Team", seats: 310 },
] as const

function Customers({
  label,
  ...props
}: { label: string } & Pick<
  React.ComponentProps<typeof Table>,
  "appearance" | "spacing"
>) {
  return (
    <Table aria-label={label} {...props}>
      <TableHeader>
        <TableRow>
          <TableHead>Customer</TableHead>
          <TableHead>Plan</TableHead>
          <TableHead className="text-end">Seats</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {customers.map((customer) => (
          <TableRow key={customer.name}>
            <TableCell className="font-medium">{customer.name}</TableCell>
            <TableCell>{customer.plan}</TableCell>
            <TableCell className="text-end tabular-nums">
              {customer.seats.toLocaleString("en")}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

// `appearance="striped"`: every other body row shaded.
export function Striped() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-2">
      <p className="text-sm text-muted-foreground">Striped</p>
      <Customers label="Customers" appearance="striped" />
    </div>
  )
}

// `spacing="sm"`: tighter cells for dense data, beside the default.
export function Compact() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Default</p>
        <Customers label="Customers, default spacing" />
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Compact</p>
        <Customers label="Customers, compact spacing" spacing="sm" />
      </div>
    </div>
  )
}
