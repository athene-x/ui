import { waitFor } from "@testing-library/dom"
import { useState } from "react"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import { Button } from "@athene-x/ui/components/button"
import { Input } from "@athene-x/ui/components/input"
import {
  Stepper,
  StepperContent,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPrevious,
  StepperSeparator,
  StepperTrigger,
} from "@athene-x/ui/components/stepper"

import { render, spyOnConsole } from "../internal/test"

// The main behaviour of the stepper: in a linear flow Next and Back move
// between the steps' panels, a finished step can be chosen again by click or
// keyboard while later ones stay disabled, Next's onClick can keep people on
// a step, an error marks a step, a non-linear stepper lets any step be
// chosen, and a narrow one shows only the current step with a count. Edge
// cases the stories had were cut with the owner's scope (recipe section I).

const checkout = ["Cart", "Shipping", "Payment"]

function Steps({ names = checkout }: { names?: string[] }) {
  return (
    <StepperList aria-label="Checkout">
      {names.map((name, step) => (
        <StepperItem key={name} step={step}>
          <StepperIndicator />
          <StepperTrigger>{name}</StepperTrigger>
          {step < names.length - 1 && <StepperSeparator />}
        </StepperItem>
      ))}
    </StepperList>
  )
}

describe("with the console watched", () => {
  beforeEach(spyOnConsole)

  test("Next and Back move between the panels; a finished step is chosen again and later ones stay disabled", async () => {
    const { canvas } = await render(
      <Stepper className="w-[36rem]">
        <Steps />
        {checkout.map((name, step) => (
          <StepperContent key={name} step={step}>
            <p>{name} details</p>
            <Input aria-label={`${name} note`} />
            <StepperPrevious />
            {step < checkout.length - 1 && <StepperNext />}
          </StepperContent>
        ))}
      </Stepper>
    )

    const cart = canvas.getByRole("button", { name: "Cart" })
    const shipping = canvas.getByRole("button", { name: "Shipping" })
    expect(cart).toHaveAttribute("aria-current", "step")
    expect(shipping).toBeDisabled()
    expect(canvas.getAllByRole("group")).toHaveLength(1)
    expect(canvas.getByRole("button", { name: "Back" })).toBeDisabled()

    await userEvent.type(
      canvas.getByRole("textbox", { name: "Cart note" }),
      "Gift"
    )
    await userEvent.click(canvas.getByRole("button", { name: "Next" }))
    const panel = canvas.getByRole("group", { name: "Shipping" })
    await waitFor(() => expect(panel).toHaveFocus())
    expect(panel).toMatchTextContent("Shipping details")
    expect(shipping).toHaveAttribute("aria-current", "step")
    const done = canvas.getByRole("button", { name: "Cart Completed" })
    expect(done).toBeEnabled()
    expect(
      done.closest("li")!.querySelector("[data-slot=stepper-indicator] svg")
    ).not.toBeNull()
    expect(canvas.getByRole("button", { name: "Payment" })).toBeDisabled()

    await userEvent.click(canvas.getByRole("button", { name: "Back" }))
    expect(canvas.getByRole("group", { name: "Cart" })).toBeVisible()
    // The panels stay mounted, so what was typed is still there.
    expect(canvas.getByRole("textbox", { name: "Cart note" })).toHaveValue(
      "Gift"
    )
    // Shipping was reached, so it can be chosen again.
    expect(shipping).toBeEnabled()
    await userEvent.click(shipping)
    expect(canvas.getByRole("group", { name: "Shipping" })).toBeVisible()
    expect(console.warn).not.toHaveBeenCalled()
    expect(console.error).not.toHaveBeenCalled()
  })
})

test("Tab reaches a finished step and Enter makes it the current one", async () => {
  const { canvas } = await render(
    <Stepper defaultValue={2} className="w-[36rem]">
      <Steps />
    </Stepper>
  )

  await userEvent.tab()
  const cart = canvas.getByRole("button", { name: "Cart Completed" })
  expect(cart).toHaveFocus()
  await userEvent.keyboard("{Enter}")
  expect(cart).toHaveAttribute("aria-current", "step")
  expect(cart).toHaveFocus()
})

function Validated({
  onValueChange,
}: {
  onValueChange: (step: number) => void
}) {
  const [name, setName] = useState("")
  return (
    <Stepper className="w-[36rem]" onValueChange={onValueChange}>
      <Steps names={["Details", "Review"]} />
      <StepperContent step={0}>
        <Input
          aria-label="Customer name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <StepperNext
          nextLabel="Continue"
          onClick={(event) => {
            if (!name) event.preventDefault()
          }}
        />
      </StepperContent>
      <StepperContent step={1}>
        <StepperPrevious previousLabel="Edit details" />
      </StepperContent>
    </Stepper>
  )
}

test("preventDefault in Next's onClick keeps people on the step until it is valid", async () => {
  const onValueChange = vi.fn()
  const { canvas } = await render(<Validated onValueChange={onValueChange} />)

  const next = canvas.getByRole("button", { name: "Continue" })
  await userEvent.click(next)
  expect(canvas.getByRole("group", { name: "Details" })).toBeVisible()
  expect(onValueChange).not.toHaveBeenCalled()

  await userEvent.type(
    canvas.getByRole("textbox", { name: "Customer name" }),
    "Acme"
  )
  await userEvent.click(next)
  expect(onValueChange).toHaveBeenLastCalledWith(1)
  await waitFor(() =>
    expect(canvas.getByRole("group", { name: "Review" })).toHaveFocus()
  )
  await userEvent.click(canvas.getByRole("button", { name: "Edit details" }))
  expect(onValueChange).toHaveBeenLastCalledWith(0)
})

function WithError() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState("")
  const [error, setError] = useState(false)
  return (
    <Stepper value={step} onValueChange={setStep} className="w-[36rem]">
      <StepperList aria-label="Add customer">
        <StepperItem step={0} error={error}>
          <StepperIndicator />
          <StepperTrigger>Contact</StepperTrigger>
          <StepperSeparator />
        </StepperItem>
        <StepperItem step={1}>
          <StepperIndicator />
          <StepperTrigger>Company</StepperTrigger>
        </StepperItem>
      </StepperList>
      <StepperContent step={0}>
        <Input
          aria-label="Name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button
          onClick={() => {
            setError(!name)
            if (name) setStep(1)
          }}
        >
          Continue
        </Button>
      </StepperContent>
      <StepperContent step={1}>Company form</StepperContent>
    </Stepper>
  )
}

test("an error marks the step as needing attention until it is fixed", async () => {
  const { canvas } = await render(<WithError />)

  await userEvent.click(canvas.getByRole("button", { name: "Continue" }))
  const contact = canvas.getByRole("button", {
    name: "Contact Needs attention",
  })
  const item = contact.closest("li")!
  expect(item).toHaveAttribute("data-error")
  expect(canvas.getByRole("button", { name: "Company" })).toBeDisabled()

  await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), "Jane")
  await userEvent.click(canvas.getByRole("button", { name: "Continue" }))
  expect(item).not.toHaveAttribute("data-error")
  await waitFor(() =>
    expect(canvas.getByRole("group", { name: "Company" })).toHaveFocus()
  )
  expect(
    canvas.getByRole("button", { name: "Contact Completed" })
  ).toBeInTheDocument()
})

test("a non-linear stepper lets any step be chosen except a disabled one", async () => {
  const { canvas } = await render(
    <Stepper linear={false} className="w-[36rem]">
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
      <StepperContent step={0}>Account settings</StepperContent>
      <StepperContent step={1}>Notification settings</StepperContent>
      <StepperContent step={2}>Privacy settings</StepperContent>
    </Stepper>
  )

  expect(canvas.getByRole("button", { name: "Notifications" })).toBeDisabled()
  const privacy = canvas.getByRole("button", { name: "Privacy Completed" })
  await userEvent.click(privacy)
  expect(canvas.getByRole("group", { name: "Privacy" })).toBeVisible()
  // The current step is not announced as completed.
  expect(privacy).toHaveAccessibleName("Privacy")
  await userEvent.click(canvas.getByRole("button", { name: "Account" }))
  expect(canvas.getByRole("group", { name: "Account" })).toBeVisible()
  expect(privacy).toHaveAccessibleName("Privacy Completed")
})

test("too narrow for every step, only the current one shows, with a count", async () => {
  const names = ["Contact", "Company", "Address", "Documents", "Contract"]
  const { canvas, container } = await render(
    <div className="flex flex-col gap-8">
      <div className="w-80">
        <Stepper defaultValue={2}>
          <Steps names={names} />
        </Stepper>
      </div>
      <div className="w-[48rem]">
        <Stepper defaultValue={2}>
          <Steps names={names} />
        </Stepper>
      </div>
    </div>
  )

  const [narrow, wide] = canvas.getAllByRole("list")
  expect(narrow).toHaveAttribute("data-many")
  const items = narrow!.querySelectorAll("li")
  // Taken out of the page, and so out of the tab order.
  expect(getComputedStyle(items[0]!).display).toBe("none")
  expect(getComputedStyle(items[4]!).display).toBe("none")
  expect(getComputedStyle(items[2]!).display).not.toBe("none")
  const count = items[2]!.querySelector("[data-slot=stepper-count]")!
  expect(count).toBeVisible()
  expect(count).toHaveTextContent("Step 3 of 5")
  expect(container.scrollWidth).toBe(container.clientWidth)

  // The control: wide enough, every step shows and the count does not.
  expect(wide!.querySelector("[data-slot=stepper-count]")).not.toBeVisible()
  for (const item of wide!.querySelectorAll("li")) {
    expect(getComputedStyle(item).display).not.toBe("none")
  }
})
