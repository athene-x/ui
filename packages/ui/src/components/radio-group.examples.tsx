import { Label } from "@athene-x/ui/components/label"
import { RadioGroup, RadioGroupItem } from "@athene-x/ui/components/radio-group"

const plans = ["Starter", "Team", "Enterprise"]

export function Horizontal() {
  return (
    <RadioGroup
      aria-label="Plan"
      orientation="horizontal"
      defaultValue="team"
      className="gap-4"
    >
      {plans.map((plan) => (
        <div key={plan} className="flex items-center gap-2">
          <RadioGroupItem
            value={plan.toLowerCase()}
            id={`radio-horizontal-${plan}`}
          />
          <Label htmlFor={`radio-horizontal-${plan}`}>{plan}</Label>
        </div>
      ))}
    </RadioGroup>
  )
}

export function Large() {
  return (
    <RadioGroup aria-label="Plan, large" defaultValue="team">
      {plans.map((plan) => (
        <div key={plan} className="flex items-center gap-2">
          <RadioGroupItem
            size="lg"
            value={plan.toLowerCase()}
            id={`radio-lg-${plan}`}
          />
          <Label htmlFor={`radio-lg-${plan}`}>{plan}</Label>
        </div>
      ))}
    </RadioGroup>
  )
}
