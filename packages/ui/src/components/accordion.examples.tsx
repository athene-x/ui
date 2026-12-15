import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@athene-x/ui/components/accordion"
import { Badge } from "@athene-x/ui/components/badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"

// `appearance="outline"`: the accordion in a bordered box padded as a card.
export function Outline() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-2">
      <p className="text-sm text-muted-foreground">Outline</p>
      <Accordion
        appearance="outline"
        defaultValue={["shipping"]}
        className="w-full"
      >
        <AccordionItem value="shipping">
          <AccordionTrigger>How long does shipping take?</AccordionTrigger>
          <AccordionContent>
            Orders ship within two working days and arrive in three to five.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="returns">
          <AccordionTrigger>Can I return an item?</AccordionTrigger>
          <AccordionContent>
            Yes, within 14 days of delivery, in its original packaging.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="support">
          <AccordionTrigger>How do I reach support?</AccordionTrigger>
          <AccordionContent>
            Write to support@example.com; we answer within a day.
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  )
}

// An accordion in a card, a badge in a trigger and `headingLevel` on the
// second trigger. Known look bug, carried and not fixed here: the badge's
// `ms-auto` leaves it mid-row instead of at the end.
export function InCard() {
  return (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Billing</CardTitle>
      </CardHeader>
      <CardContent>
        <Accordion defaultValue={["invoices"]}>
          <AccordionItem value="invoices">
            <AccordionTrigger>
              Invoices
              <Badge className="ms-auto">3</Badge>
            </AccordionTrigger>
            <AccordionContent>
              Three invoices are waiting for approval.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="receipts">
            <AccordionTrigger headingLevel={4}>Receipts</AccordionTrigger>
            <AccordionContent>No receipts yet.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  )
}
