import { Badge } from "@athene-x/ui/components/badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import {
  DescriptionList,
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListTerm,
} from "@athene-x/ui/components/description-list"

const customer = [
  ["Name", "Jane Cooper"],
  ["Email", "jane@company.com"],
  ["Company", "Company Ltd."],
  ["Mobile number", "081-234-5678"],
] as const

export function Default() {
  return (
    <DescriptionList className="w-[32rem]">
      {customer.map(([term, details]) => (
        <DescriptionListItem key={term}>
          <DescriptionListTerm>{term}</DescriptionListTerm>
          <DescriptionListDetails>{details}</DescriptionListDetails>
        </DescriptionListItem>
      ))}
    </DescriptionList>
  )
}

// Each term above its details, in up to three columns as space allows.
export function Vertical() {
  return (
    <DescriptionList orientation="vertical" columns={3} className="w-[48rem]">
      {customer.map(([term, details]) => (
        <DescriptionListItem key={term}>
          <DescriptionListTerm>{term}</DescriptionListTerm>
          <DescriptionListDetails>{details}</DescriptionListDetails>
        </DescriptionListItem>
      ))}
    </DescriptionList>
  )
}

export function Divided() {
  return (
    <DescriptionList appearance="divided" className="w-[32rem]">
      {customer.map(([term, details]) => (
        <DescriptionListItem key={term}>
          <DescriptionListTerm>{term}</DescriptionListTerm>
          <DescriptionListDetails>{details}</DescriptionListDetails>
        </DescriptionListItem>
      ))}
    </DescriptionList>
  )
}

export function Small() {
  return (
    <div className="grid w-[32rem] gap-2">
      <p className="text-sm font-medium">Small spacing</p>
      <DescriptionList appearance="divided" spacing="sm">
        {customer.map(([term, details]) => (
          <DescriptionListItem key={term}>
            <DescriptionListTerm>{term}</DescriptionListTerm>
            <DescriptionListDetails>{details}</DescriptionListDetails>
          </DescriptionListItem>
        ))}
      </DescriptionList>
    </div>
  )
}

// Details with nothing in them show a dash, and "Not provided" to screen
// readers.
export function EmptyValues() {
  return (
    <DescriptionList className="w-[32rem]">
      <DescriptionListItem>
        <DescriptionListTerm>Name</DescriptionListTerm>
        <DescriptionListDetails>Jane Cooper</DescriptionListDetails>
      </DescriptionListItem>
      <DescriptionListItem>
        <DescriptionListTerm>Fax</DescriptionListTerm>
        <DescriptionListDetails>{null}</DescriptionListDetails>
      </DescriptionListItem>
      <DescriptionListItem>
        <DescriptionListTerm>Notes</DescriptionListTerm>
        <DescriptionListDetails />
      </DescriptionListItem>
    </DescriptionList>
  )
}

export function InCard() {
  return (
    <Card size="sm" className="w-[30rem]">
      <CardHeader>
        <CardTitle>Purchase request PR-1042</CardTitle>
      </CardHeader>
      <CardContent>
        <DescriptionList>
          <DescriptionListItem>
            <DescriptionListTerm>Requested by</DescriptionListTerm>
            <DescriptionListDetails>Preeya Srisuk</DescriptionListDetails>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListTerm>Status</DescriptionListTerm>
            <DescriptionListDetails>
              <Badge size="sm" variant="warning">
                Waiting for finance
              </Badge>
            </DescriptionListDetails>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListTerm>Supplier</DescriptionListTerm>
            <DescriptionListDetails>
              <a className="underline" href="#supplier">
                Office Supply Co.
              </a>
            </DescriptionListDetails>
          </DescriptionListItem>
          <DescriptionListItem>
            <DescriptionListTerm>Total</DescriptionListTerm>
            <DescriptionListDetails className="tabular-nums">
              ฿12,450.00
            </DescriptionListDetails>
          </DescriptionListItem>
        </DescriptionList>
      </CardContent>
    </Card>
  )
}
