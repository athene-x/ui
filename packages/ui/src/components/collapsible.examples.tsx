import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@athene-x/ui/components/collapsible"

// `appearance="outline"` with `showIndicator`: a bordered disclosure whose
// chevron turns when it opens.
export function Outline() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      <p className="text-sm text-muted-foreground">Outline</p>
      <Collapsible appearance="outline" defaultOpen>
        <CollapsibleTrigger showIndicator>Order #4021</CollapsibleTrigger>
        <CollapsibleContent>
          <p className="pt-2 text-sm">
            Two items, shipped on 12 December to 123 Example Road, Bangkok.
          </p>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}

// `showIndicator` alone: a closed row with a chevron, inside a card.
export function WithIndicator() {
  return (
    <Card className="w-full max-w-xs" size="sm">
      <CardHeader>
        <CardTitle>Shipping address</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p className="text-sm">123 Example Road, Bangkok 10110</p>
        <Collapsible>
          <CollapsibleTrigger showIndicator>
            Delivery instructions
          </CollapsibleTrigger>
          <CollapsibleContent>
            Leave the parcel with the building reception.
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  )
}
