import { IconTruck } from "@tabler/icons-react"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import {
  Stepper,
  StepperContent,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPrevious,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@athene-x/ui/components/stepper"

const checkout = ["Cart", "Shipping", "Payment"]

export function Default() {
  return (
    <Stepper defaultValue={1} className="w-[36rem]">
      <StepperList aria-label="Checkout">
        {checkout.map((name, step) => (
          <StepperItem key={name} step={step}>
            <StepperIndicator />
            <StepperTrigger>{name}</StepperTrigger>
            {step < checkout.length - 1 && <StepperSeparator />}
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  )
}

export function Vertical() {
  return (
    <Stepper orientation="vertical" defaultValue={1} className="w-72">
      <StepperList aria-label="Onboarding">
        {[
          ["Create account", "Email and password"],
          ["Verify identity", "Upload an ID card or passport"],
          ["Choose a plan", "You can change it later"],
        ].map(([name, note], step, all) => (
          <StepperItem key={name} step={step}>
            <StepperIndicator />
            <StepperTrigger>{name}</StepperTrigger>
            <StepperDescription>{note}</StepperDescription>
            {step < all.length - 1 && <StepperSeparator />}
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  )
}

export function Sizes() {
  return (
    <div className="flex w-[36rem] flex-col gap-8">
      {(
        [
          ["default", "Default"],
          ["sm", "Small"],
        ] as const
      ).map(([size, label]) => (
        <Stepper key={size} size={size} defaultValue={1} className="gap-2">
          <p className="text-sm font-medium">{label}</p>
          <StepperList aria-label={`Checkout, ${label.toLowerCase()}`}>
            {checkout.map((name, step) => (
              <StepperItem key={name} step={step}>
                <StepperIndicator />
                <StepperTrigger>{name}</StepperTrigger>
                {step < checkout.length - 1 && <StepperSeparator />}
              </StepperItem>
            ))}
          </StepperList>
        </Stepper>
      ))}
    </div>
  )
}

// A description under a step's title, and a step marked optional.
export function WithDescription() {
  return (
    <Stepper defaultValue={3} className="w-[40rem]">
      <StepperList aria-label="Add customer">
        {[
          ["Contact", "Name and email"],
          ["Company", "Billing details"],
          ["Documents", "ID card or contract"],
          ["Review", "Check and confirm"],
        ].map(([name, note], step, all) => (
          <StepperItem key={name} step={step} optional={step === 2}>
            <StepperIndicator />
            <StepperTrigger>{name}</StepperTrigger>
            <StepperDescription>{note}</StepperDescription>
            {step < all.length - 1 && <StepperSeparator />}
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  )
}

// Each step's panel, with Back and Next to move between them.
export function Wizard() {
  return (
    <Stepper className="w-[36rem]">
      <StepperList aria-label="Checkout">
        {checkout.map((name, step) => (
          <StepperItem key={name} step={step}>
            <StepperIndicator />
            <StepperTrigger>{name}</StepperTrigger>
            {step < checkout.length - 1 && <StepperSeparator />}
          </StepperItem>
        ))}
      </StepperList>
      {[
        "Review the items in your cart.",
        "Choose where to send your order.",
        "Pay by card or bank transfer.",
      ].map((text, step) => (
        <StepperContent
          key={text}
          step={step}
          className="flex flex-col gap-3 pt-6"
        >
          <p className="text-sm">{text}</p>
          <div className="flex gap-2">
            <StepperPrevious />
            {step < checkout.length - 1 && <StepperNext />}
          </div>
        </StepperContent>
      ))}
    </Stepper>
  )
}

// Titles instead of triggers: progress to read, not to click.
export function StatusFlow() {
  return (
    <Card className="w-[36rem]">
      <CardHeader>
        <CardTitle>Purchase request PR-1042</CardTitle>
      </CardHeader>
      <CardContent>
        <Stepper value={2}>
          <StepperList aria-label="Approval">
            {[
              ["Submitted", "12 Nov, 09:14"],
              ["Reviewed", "13 Nov, 15:02"],
              ["Approved", "Waiting for finance"],
              ["Ordered", ""],
            ].map(([name, note], step, all) => (
              <StepperItem key={name} step={step}>
                <StepperIndicator />
                <StepperTitle>{name}</StepperTitle>
                {note && <StepperDescription>{note}</StepperDescription>}
                {step < all.length - 1 && <StepperSeparator />}
              </StepperItem>
            ))}
          </StepperList>
        </Stepper>
      </CardContent>
    </Card>
  )
}

export function WithError() {
  return (
    <Stepper defaultValue={2} className="w-[36rem]">
      <StepperList aria-label="Add customer">
        {["Contact", "Company", "Review"].map((name, step, all) => (
          <StepperItem key={name} step={step} error={step === 1}>
            <StepperIndicator />
            <StepperTrigger>{name}</StepperTrigger>
            {step === 1 && (
              <StepperDescription>Tax ID is missing</StepperDescription>
            )}
            {step < all.length - 1 && <StepperSeparator />}
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  )
}

// Any step can be chosen in any order, except a disabled one.
export function NonLinear() {
  return (
    <Stepper linear={false} className="w-[36rem] gap-2">
      <p className="text-sm">
        Steps can be chosen in any order. Notifications is disabled.
      </p>
      <StepperList aria-label="Profile">
        {["Account", "Notifications", "Privacy"].map((name, step, all) => (
          <StepperItem
            key={name}
            step={step}
            disabled={step === 1}
            completed={step === 2}
          >
            <StepperIndicator />
            <StepperTrigger>{name}</StepperTrigger>
            {step < all.length - 1 && <StepperSeparator />}
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  )
}

export function CustomIcon() {
  return (
    <Stepper defaultValue={1} className="w-[36rem]">
      <StepperList aria-label="Delivery">
        <StepperItem step={0}>
          <StepperIndicator />
          <StepperTitle>Packed</StepperTitle>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={1}>
          <StepperIndicator>
            <IconTruck />
          </StepperIndicator>
          <StepperTitle>Out for delivery</StepperTitle>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={2}>
          <StepperIndicator />
          <StepperTitle>Delivered</StepperTitle>
        </StepperItem>
      </StepperList>
    </Stepper>
  )
}

const longFlow = ["Contact", "Company", "Address", "Documents", "Contract"]

// Too narrow for every step: the current one shows with a count.
export function ManySteps() {
  return (
    <div className="grid w-80 gap-2">
      <p className="text-sm">
        In a narrow container only the current step shows, with a count.
      </p>
      <div className="rounded-md border border-dashed p-3">
        <Stepper defaultValue={2}>
          <StepperList aria-label="Add customer">
            {longFlow.map((name, step) => (
              <StepperItem key={name} step={step}>
                <StepperIndicator />
                <StepperTrigger>{name}</StepperTrigger>
                {step < longFlow.length - 1 && <StepperSeparator />}
              </StepperItem>
            ))}
          </StepperList>
        </Stepper>
      </div>
    </div>
  )
}
