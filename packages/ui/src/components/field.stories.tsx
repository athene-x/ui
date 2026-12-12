import type { Meta, StoryObj } from "@storybook/react-vite"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import * as React from "react"
import { useMemo, useState } from "react"
import { expect, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import { Checkbox } from "@athene-x/ui/components/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldItem,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldText,
  FieldTitle,
} from "@athene-x/ui/components/field"
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"
import { RadioGroup, RadioGroupItem } from "@athene-x/ui/components/radio-group"
import { Switch } from "@athene-x/ui/components/switch"
import { Textarea } from "@athene-x/ui/components/textarea"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
  spyOnConsole,
} from "../internal/story"

const meta = {
  title: "Components/Field",
  component: Field,
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

async function expectNoConsoleOutput() {
  await expect(console.error).not.toHaveBeenCalled()
  await expect(console.warn).not.toHaveBeenCalled()
}

export const Validation: Story = {
  render: () => (
    <FieldGroup className="w-72">
      <Field name="email" validationMode="onBlur">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" />
        <FieldDescription>Used to send account updates.</FieldDescription>
        <FieldError match="typeMismatch">
          Enter a valid email address.
        </FieldError>
      </Field>
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input />
      </Field>
    </FieldGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const email = canvas.getByRole("textbox", { name: "Email" })
    await userEvent.click(canvas.getByText("Email"))
    await expect(email).toHaveFocus()
    await expect(email).toHaveAccessibleDescription(
      "Used to send account updates."
    )
    // nova: upstream's cn-input is h-8, in a Field or not.
    await expect(getComputedStyle(email).height).toBe("32px")
    await userEvent.type(email, "invalid")
    await userEvent.tab()
    await expect(canvas.getByRole("textbox", { name: "Name" })).toHaveFocus()
    const error = await canvas.findByRole("alert")
    await expect(email).toHaveAttribute("aria-invalid", "true")
    await expect(email).toHaveAccessibleDescription(
      /Enter a valid email address/
    )
    await userEvent.clear(email)
    await userEvent.type(email, "name@example.com")
    await userEvent.tab()
    await waitFor(() => expect(error).not.toBeInTheDocument())
    await expect(email).not.toHaveAttribute("aria-invalid", "true")
  }),
}

// No value in an invalid Field's input: in maia, luma and rhea upstream's
// cn-field colours it text-destructive, below 4.5:1 on the input's tint, and
// upstream's examples show only a placeholder there.
export const ExternalErrors: Story = {
  render: () => (
    <form aria-label="Profile" className="w-72">
      <Field name="username" invalid>
        <FieldLabel>Username</FieldLabel>
        <Input placeholder="Taken" />
        <FieldError
          errors={[
            { message: "Already taken" },
            { message: "Already taken" },
            undefined,
            { message: "Use lowercase letters" },
          ]}
        />
      </Field>
      <Field name="displayName">
        <FieldLabel>Display name</FieldLabel>
        <Input defaultValue="Ada" />
        <FieldError errors={[{ message: "Shown once the field is invalid" }]} />
      </Field>
    </form>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const username = canvas.getByRole("textbox", { name: "Username" })
    const alert = canvas.getByRole("alert")
    // Upstream's errors: the same message once, an empty entry skipped.
    await expect(within(alert).getAllByRole("listitem")).toHaveLength(2)
    await expect(username).toHaveAccessibleDescription(
      /Already taken.*Use lowercase letters/
    )
    // nova: cn-field-error is text-sm.
    await expect(getComputedStyle(alert).fontSize).toBe("14px")
    // The Field's name reaches its control.
    const form = canvas.getByRole<HTMLFormElement>("form")
    await expect(new FormData(form).get("displayName")).toBe("Ada")
    await expect(new FormData(form).get("username")).toBe("")
    // In a connected Field the error shows only while the field is invalid.
    await expect(canvas.getAllByRole("alert")).toHaveLength(1)
    await expect(
      canvas.getByRole("textbox", { name: "Display name" })
    ).not.toHaveAttribute("aria-describedby")
  }),
}

export const Responsive: Story = {
  render: function Example() {
    const [wide, setWide] = useState(false)
    return (
      <div className="grid gap-3">
        <Button
          variant="outline"
          className="justify-self-start"
          onClick={() => setWide((value) => !value)}
        >
          Toggle width
        </Button>
        <FieldGroup className={wide ? "w-lg" : "w-40"}>
          <Field name="invite" orientation="responsive">
            <Checkbox />
            <FieldContent render={<section />}>
              <FieldLabel>ส่งคำเชิญ</FieldLabel>
              <FieldDescription>ส่งอีเมลเชิญเมื่อเพิ่มสมาชิกใหม่</FieldDescription>
            </FieldContent>
          </Field>
        </FieldGroup>
      </div>
    )
  },
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const box = canvas.getByRole("checkbox", { name: "ส่งคำเชิญ" })
    const field = box.closest<HTMLElement>('[data-slot="field"]')!
    await expect(getComputedStyle(field).flexDirection).toBe("column")
    await userEvent.click(canvas.getByRole("button", { name: "Toggle width" }))
    await expect(getComputedStyle(field).flexDirection).toBe("row")
    await userEvent.click(canvas.getByText("ส่งคำเชิญ"))
    await expect(box).toBeChecked()
  }),
}

export const ErrorMessages: Story = {
  render: () => (
    <FieldGroup className="w-72">
      <Field name="code" invalid>
        <FieldLabel>Code</FieldLabel>
        <Input />
        <FieldError errors={[{ message: "Required" }]} />
      </Field>
      <Field name="alias" invalid>
        <FieldLabel>Alias</FieldLabel>
        <Input />
        <FieldError errors={[{ message: "From the server" }]}>
          Shown instead
        </FieldError>
      </Field>
      <Field name="note">
        <FieldLabel>Note</FieldLabel>
        <Input />
        <FieldError errors={[]} />
      </Field>
    </FieldGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const [single, custom, ...rest] = canvas.getAllByRole("alert")
    await expect(rest).toHaveLength(0)
    // One message is plain text, not a one-item list.
    await expect(single!.textContent).toBe("Required")
    await expect(within(single!).queryByRole("list")).toBeNull()
    await expect(single).toHaveAttribute("data-slot", "field-error")
    const code = canvas.getByRole("textbox", { name: "Code" })
    await expect(code).toHaveAttribute("aria-invalid", "true")
    await expect(code).toHaveAccessibleDescription("Required")
    await expect(custom!.textContent).toBe("Shown instead")
    const note = canvas.getByRole("textbox", { name: "Note" })
    await expect(note).not.toHaveAttribute("aria-invalid")
    await expect(note).not.toHaveAttribute("aria-describedby")
  }),
}

export const DisabledFieldSet: Story = {
  beforeEach: spyOnConsole,
  render: () => (
    <FieldSet disabled render={<fieldset />} className="w-72">
      <FieldLegend>Billing</FieldLegend>
      <Field name="plan">
        <FieldLabel nativeLabel={false}>Plan</FieldLabel>
        <Input defaultValue="Team" />
      </Field>
      <FieldSeparator />
      <Field name="invoices" orientation="horizontal">
        <Checkbox />
        <FieldContent render={<section className="italic" />}>
          <FieldLabel>Send invoices</FieldLabel>
        </FieldContent>
      </Field>
    </FieldSet>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas, canvasElement }) => {
    const group = canvas.getByRole("group", { name: "Billing" })
    await expect(group.tagName).toBe("FIELDSET")
    await expect(group).toBeDisabled()
    await expect(group).toHaveAttribute("data-disabled")
    const legend = canvas.getByText("Billing")
    await expect(legend.tagName).toBe("LEGEND")
    await expect(legend).toHaveAttribute("data-variant", "legend")
    await expect(group).toHaveAttribute("aria-labelledby", legend.id)
    const plan = canvas.getByRole("textbox", { name: "Plan" })
    await expect(plan).toBeDisabled()
    await expect(canvas.getByText("Plan").tagName).toBe("SPAN")
    await expect(canvas.getByText("Plan")).toHaveAttribute(
      "data-slot",
      "field-label"
    )
    // The fieldset's disabled state reaches the Field: upstream's rules dim it.
    const field = plan.closest('[data-slot="field"]')!
    await expect(field).toHaveAttribute("data-disabled", "true")
    await expect(getComputedStyle(canvas.getByText("Plan")).opacity).toBe("0.5")
    const checkbox = canvas.getByRole("checkbox", { name: "Send invoices" })
    await expect(checkbox).toHaveAttribute("aria-disabled", "true")
    await userEvent.click(canvas.getByText("Send invoices"))
    await expect(checkbox).not.toBeChecked()
    await userEvent.tab()
    await expect(document.body).toHaveFocus()
    const separator = canvasElement.querySelector(
      "[data-slot=field-separator]"
    )!
    // Upstream's separator: without text there is one line and no label box.
    await expect(separator.childElementCount).toBe(1)
    const content = canvasElement.querySelector("[data-slot=field-content]")!
    await expect(content.tagName).toBe("SECTION")
    await expect(getComputedStyle(content).fontStyle).toBe("italic")
    await expect(getComputedStyle(content).flexDirection).toBe("column")
    await expectNoConsoleOutput()
  }),
}

export const RadioGroupItems: Story = {
  beforeEach: spyOnConsole,
  render: () => (
    <Field invalid className="w-64">
      <FieldSet render={<RadioGroup defaultValue="" />}>
        <FieldLegend variant="label">Priority</FieldLegend>
        <FieldItem>
          <RadioGroupItem value="low" />
          <FieldLabel>Low</FieldLabel>
        </FieldItem>
        <FieldItem>
          <RadioGroupItem value="high" />
          <FieldLabel>High</FieldLabel>
        </FieldItem>
      </FieldSet>
      <FieldError errors={[{ message: "Pick a priority." }]} />
    </Field>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const group = canvas.getByRole("radiogroup", { name: "Priority" })
    await expect(group).toHaveAttribute("data-slot", "field-set")
    // A <legend> belongs in a <fieldset> only: here the legend is a <div>.
    const legend = canvas.getByText("Priority")
    await expect(legend.tagName).toBe("DIV")
    await expect(legend).toHaveAttribute("data-slot", "field-legend")
    const item = canvas.getByText("Low").parentElement!
    await expect(item).toHaveAttribute("data-slot", "field-item")
    // nova: cn-field-item has cn-field's gap-2, and the row is centred.
    await expect(getComputedStyle(item).flexDirection).toBe("row")
    await expect(getComputedStyle(item).columnGap).toBe("8px")
    await expect(getComputedStyle(item).alignItems).toBe("center")
    const low = canvas.getByRole("radio", { name: "Low" })
    await expect(low).toHaveAttribute("aria-invalid", "true")
    await expect(low).toHaveAccessibleDescription("Pick a priority.")
    await userEvent.click(canvas.getByText("High"))
    await expect(canvas.getByRole("radio", { name: "High" })).toBeChecked()
    await expectNoConsoleOutput()
  }),
}

/**
 * Upstream's choice cards (a FieldLabel around a plain Field) in a connected
 * Field: each card is a FieldItem, so each label names its own radio. Labels
 * straight in the connected Field would share its one label id.
 */
export const ChoiceCards: Story = {
  render: () => (
    <Field name="plan" className="w-80">
      <FieldSet render={<RadioGroup defaultValue="starter" />}>
        <FieldLegend variant="label">Plan</FieldLegend>
        {["Starter", "Team"].map((plan) => (
          <FieldItem key={plan}>
            <FieldLabel htmlFor={`plan-${plan}`}>
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldTitle>{plan}</FieldTitle>
                </FieldContent>
                <RadioGroupItem
                  value={plan.toLowerCase()}
                  id={`plan-${plan}`}
                />
              </Field>
            </FieldLabel>
          </FieldItem>
        ))}
      </FieldSet>
    </Field>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const starter = canvas.getByRole("radio", { name: "Starter" })
    const team = canvas.getByRole("radio", { name: "Team" })
    await expect(starter.getAttribute("aria-labelledby")).not.toBe(
      team.getAttribute("aria-labelledby")
    )
    await expect(starter).toBeChecked()
    await userEvent.click(canvas.getByText("Team"))
    await expect(team).toBeChecked()
    // The card is upstream's: a bordered label as wide as the set.
    const card = canvas.getByText("Team").closest("label")!
    await expect(getComputedStyle(card).borderTopWidth).toBe("1px")
    await expect(card.getBoundingClientRect().width).toBe(320)
  }),
}

export const SectionText: Story = {
  render: () => (
    <FieldGroup className="w-80">
      <FieldSet aria-describedby="owner-text">
        <FieldLegend>Owner</FieldLegend>
        <FieldText id="owner-text">
          The first member, who can manage the workspace.
        </FieldText>
        <Field name="ownerEmail">
          <FieldLabel>Owner email</FieldLabel>
          <Input type="email" />
        </Field>
      </FieldSet>
      <div className="flex flex-col gap-1">
        <FieldTitle>Storage</FieldTitle>
        <FieldText>Space for uploaded files.</FieldText>
      </div>
    </FieldGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(
      canvas.getByRole("group", { name: "Owner" })
    ).toHaveAccessibleDescription(
      "The first member, who can manage the workspace."
    )
    await expect(
      canvas.getByRole("textbox", { name: "Owner email" })
    ).not.toHaveAttribute("aria-describedby")
    const text = canvas.getByText("Space for uploaded files.")
    await expect(text.tagName).toBe("P")
    await expect(text).toHaveAttribute("data-slot", "field-text")
    // nova: cn-field-text looks like cn-field-description.
    const style = getComputedStyle(text)
    await expect(style.fontSize).toBe("14px")
    const description = document.createElement("p")
    description.className = "text-muted-foreground"
    text.after(description)
    await expect(style.color).toBe(getComputedStyle(description).color)
    description.remove()
  }),
}

/**
 * A connected Field turns Base UI's invalid and disabled states into the
 * `data-invalid="true"` and `data-disabled="true"` that upstream's rules
 * read, from any source: a prop, `validate`, or a FieldSet. A value the
 * caller sets wins.
 */
export const ConnectedState: Story = {
  render: () => (
    <FieldGroup className="w-72">
      <Field invalid>
        <FieldLabel>Invalid</FieldLabel>
        <Input />
      </Field>
      <Field disabled>
        <FieldLabel>Disabled</FieldLabel>
        <Input />
      </Field>
      <Field
        validationMode="onBlur"
        validate={(value) => (value === "ok" ? null : "Type ok.")}
      >
        <FieldLabel>Validated</FieldLabel>
        <Input />
        <FieldError />
      </Field>
      <Field name="kept" data-invalid data-disabled>
        <FieldLabel>Kept</FieldLabel>
        <Input disabled />
      </Field>
      <Field invalid data-invalid={false}>
        <FieldLabel>Caller wins</FieldLabel>
        <Input />
      </Field>
      <Field
        invalid
        disabled
        data-invalid={undefined}
        data-disabled={undefined}
      >
        <FieldLabel>Undefined</FieldLabel>
        <Input />
      </Field>
      <Field invalid={false}>
        <FieldLabel>Valid</FieldLabel>
        <Input />
      </Field>
    </FieldGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const field = (name: string) =>
      canvas
        .getByRole("textbox", { name })
        .closest<HTMLElement>('[data-slot="field"]')!
    const color = (name: string) => getComputedStyle(field(name)).color
    const opacity = (name: string) =>
      getComputedStyle(canvas.getByText(name)).opacity

    await expect(field("Invalid")).toHaveAttribute("data-invalid", "true")
    await expect(field("Invalid")).toHaveAttribute("role", "group")
    await expect(canvas.getByRole("textbox", { name: "Invalid" })).toBeInvalid()
    await expect(color("Invalid")).not.toBe(color("Valid"))
    await expect(field("Disabled")).toHaveAttribute("data-disabled", "true")
    await expect(
      canvas.getByRole("textbox", { name: "Disabled" })
    ).toBeDisabled()
    await expect(opacity("Disabled")).toBe("0.5")
    await expect(opacity("Valid")).toBe("1")
    await expect(field("Valid")).not.toHaveAttribute("data-invalid")
    await expect(field("Valid")).not.toHaveAttribute("data-disabled")

    const validated = canvas.getByRole("textbox", { name: "Validated" })
    await userEvent.type(validated, "no")
    await userEvent.tab()
    await expect(field("Validated")).toHaveAttribute("data-invalid", "true")
    await expect(color("Validated")).toBe(color("Invalid"))
    await expect(validated).toHaveAccessibleDescription("Type ok.")
    await userEvent.clear(validated)
    await userEvent.type(validated, "ok")
    await userEvent.tab()
    await waitFor(() =>
      expect(field("Validated")).not.toHaveAttribute("data-invalid")
    )

    await expect(field("Kept")).toHaveAttribute("data-invalid", "true")
    await expect(field("Kept")).toHaveAttribute("data-disabled", "true")
    await expect(color("Kept")).toBe(color("Invalid"))
    await expect(field("Caller wins")).toHaveAttribute("data-invalid", "false")
    await expect(color("Caller wins")).toBe(color("Valid"))
    // A caller's undefined (such as `serverError || undefined`) does not
    // erase the state's value.
    await expect(field("Undefined")).toHaveAttribute("data-invalid", "true")
    await expect(field("Undefined")).toHaveAttribute("data-disabled", "true")
    await expect(color("Undefined")).toBe(color("Invalid"))
  }),
}

/**
 * FieldItem outside a connected Field (here in upstream's plain Field) is a
 * plain <div> with the same slot and classes, as the other parts fall back to
 * upstream's markup; Base UI's Field.Item would throw there.
 */
export const PlainFieldItem: Story = {
  render: () => (
    <Field className="w-64">
      <FieldItem>
        <Checkbox id="plain-item" />
        <FieldLabel htmlFor="plain-item">Remember me</FieldLabel>
      </FieldItem>
    </Field>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const checkbox = canvas.getByRole("checkbox", { name: "Remember me" })
    const item = checkbox.parentElement!
    await expect(item.tagName).toBe("DIV")
    await expect(item).toHaveAttribute("data-slot", "field-item")
    await expect(new Set(item.getAttributeNames())).toEqual(
      new Set(["data-slot", "class"])
    )
    // nova: cn-field-item has cn-field's gap-2, and the row is centred.
    await expect(getComputedStyle(item).flexDirection).toBe("row")
    await expect(getComputedStyle(item).columnGap).toBe("8px")
    await expect(getComputedStyle(item).alignItems).toBe("center")
  }),
}

/**
 * In a connected Field, FieldError shows only while the field is invalid,
 * unless `match` says otherwise; with no children or errors it shows Base
 * UI's message for the control's validity.
 */
export const ConnectedErrors: Story = {
  render: () => (
    <FieldGroup className="w-72">
      <Field name="hidden">
        <FieldLabel>Hidden</FieldLabel>
        <Input />
        <FieldError>Not shown while valid.</FieldError>
      </Field>
      <Field name="always">
        <FieldLabel>Always</FieldLabel>
        <Input />
        <FieldError match>Shown by match.</FieldError>
      </Field>
      <Field name="required" validationMode="onBlur">
        <FieldLabel>Required</FieldLabel>
        <Input required defaultValue="x" />
        <FieldError />
      </Field>
    </FieldGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    await expect(canvas.queryByText("Not shown while valid.")).toBeNull()
    await expect(
      canvas.getByRole("textbox", { name: "Always" })
    ).toHaveAccessibleDescription("Shown by match.")
    const required = canvas.getByRole<HTMLInputElement>("textbox", {
      name: "Required",
    })
    await expect(canvas.getAllByRole("alert")).toHaveLength(1)
    await userEvent.clear(required)
    await userEvent.tab()
    const alerts = await waitFor(() => {
      const found = canvas.getAllByRole("alert")
      expect(found).toHaveLength(2)
      return found
    })
    await expect(alerts[1]!.textContent).toBe(required.validationMessage)
    await expect(alerts[1]!.textContent).not.toBe("")
    await expect(required).toHaveAccessibleDescription(
      required.validationMessage
    )
  }),
}

/**
 * The caller's `id` on a connected part is the one Base UI links. A control
 * that is not a Base UI control (Textarea, NativeSelect) is not connected:
 * pass `htmlFor` and `id` as upstream's examples do.
 */
export const ConnectedIds: Story = {
  render: () => (
    <FieldGroup className="w-72">
      <Field name="email">
        <FieldLabel id="email-label">Email</FieldLabel>
        <Input />
        <FieldDescription id="email-help">Where we write.</FieldDescription>
      </Field>
      <Field name="note">
        <FieldLabel htmlFor="note">Note</FieldLabel>
        <Textarea id="note" />
      </Field>
    </FieldGroup>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const email = canvas.getByRole("textbox", { name: "Email" })
    await expect(email).toHaveAttribute("aria-describedby", "email-help")
    await expect(email).toHaveAttribute("aria-labelledby", "email-label")
    await expect(email).toHaveAccessibleDescription("Where we write.")
    const note = canvas.getByRole("textbox", { name: "Note" })
    await expect(note.tagName).toBe("TEXTAREA")
    await expect(note).not.toHaveAttribute("aria-describedby")
  }),
}

/**
 * Runs in every style. A Field given none of Base UI's props is upstream's:
 * Base UI adds no attribute to it, its parts or its controls, at rest or in
 * use, and upstream's own `data-invalid` and `data-disabled` stay as written.
 */
export const PlainFieldAddsNothing: Story = {
  render: () => (
    <FieldGroup className="w-72">
      <Field>
        <FieldLabel htmlFor="plain-name">Name</FieldLabel>
        <Input id="plain-name" defaultValue="Ada" />
        <FieldDescription>Help text.</FieldDescription>
        <FieldError>Error text.</FieldError>
      </Field>
      <Field orientation="horizontal">
        <Checkbox id="plain-terms" defaultChecked />
        <FieldLabel htmlFor="plain-terms">Accept terms</FieldLabel>
      </Field>
      <Field data-invalid data-disabled>
        <FieldLabel htmlFor="plain-shape">Upstream shape</FieldLabel>
        <Input id="plain-shape" aria-invalid disabled />
      </Field>
    </FieldGroup>
  ),
  play: async ({ canvas, canvasElement }) => {
    const baseUi = /^data-(?:filled|focused|dirty|touched|valid|invalid)$/
    const check = async () => {
      const [name, terms, shape] = canvasElement.querySelectorAll<HTMLElement>(
        '[data-slot="field"]'
      )
      for (const field of [name!, terms!]) {
        await expect(new Set(field.getAttributeNames())).toEqual(
          new Set(["role", "data-slot", "data-orientation", "class"])
        )
      }
      await expect(shape).toHaveAttribute("data-invalid", "true")
      await expect(shape).toHaveAttribute("data-disabled", "true")
      for (const part of canvasElement.querySelectorAll(
        '[data-slot="field"] *'
      )) {
        const added = part
          .getAttributeNames()
          .filter((attribute) => baseUi.test(attribute))
        // Upstream's own aria-invalid control keeps none of Base UI's either.
        await expect(added, part.outerHTML).toEqual([])
        await expect(part).not.toHaveAttribute("aria-describedby")
      }
      // Field.Label would give the label an id and the input a pointer to it.
      // (Upstream's Checkbox points at "<id>-label" by itself.)
      for (const input of canvas.getAllByRole("textbox")) {
        await expect(input).not.toHaveAttribute("aria-labelledby")
      }
      await expect(canvas.getByText("Name")).not.toHaveAttribute("id")
      await expect(canvas.getByRole("alert")).toHaveTextContent("Error text.")
    }
    await check()
    const input = canvas.getByRole("textbox", { name: "Name" })
    await userEvent.click(input)
    await userEvent.type(input, " Lovelace")
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Accept terms" })
    )
    await userEvent.tab()
    await check()
  },
}

// Upstream's parts, copied from its field.tsx (scripts/replicas.test.ts keeps
// the copy equal), to compare with.
// upstream-replica: field FieldSet FieldLegend fieldVariants Field FieldContent FieldLabel FieldDescription FieldError
function UpstreamFieldSet({
  className,
  ...props
}: React.ComponentProps<"fieldset">) {
  return (
    <fieldset
      data-slot="field-set"
      className={cn("cn-field-set flex flex-col", className)}
      {...props}
    />
  )
}

function UpstreamFieldLegend({
  className,
  variant = "legend",
  ...props
}: React.ComponentProps<"legend"> & { variant?: "legend" | "label" }) {
  return (
    <legend
      data-slot="field-legend"
      data-variant={variant}
      className={cn("cn-field-legend", className)}
      {...props}
    />
  )
}

const upstreamFieldVariants = cva("cn-field group/field flex w-full", {
  variants: {
    orientation: {
      vertical:
        "cn-field-orientation-vertical flex-col *:w-full [&>.sr-only]:w-auto",
      horizontal:
        "cn-field-orientation-horizontal flex-row items-center has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
      responsive:
        "cn-field-orientation-responsive flex-col *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
    },
  },
  defaultVariants: {
    orientation: "vertical",
  },
})

function UpstreamField({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof upstreamFieldVariants>) {
  return (
    <div
      role="group"
      data-slot="field"
      data-orientation={orientation}
      className={cn(upstreamFieldVariants({ orientation }), className)}
      {...props}
    />
  )
}

function UpstreamFieldContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-content"
      className={cn(
        "cn-field-content group/field-content flex flex-1 flex-col leading-snug",
        className
      )}
      {...props}
    />
  )
}

function UpstreamFieldLabel({
  className,
  ...props
}: React.ComponentProps<typeof Label>) {
  return (
    <Label
      data-slot="field-label"
      className={cn(
        "cn-field-label group/field-label peer/field-label flex w-fit",
        "has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col",
        className
      )}
      {...props}
    />
  )
}

function UpstreamFieldDescription({
  className,
  ...props
}: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="field-description"
      className={cn(
        "cn-field-description leading-normal font-normal group-has-data-horizontal/field:text-balance",
        "last:mt-0 nth-last-2:-mt-1",
        "[&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className
      )}
      {...props}
    />
  )
}

function UpstreamFieldError({
  className,
  children,
  errors,
  ...props
}: React.ComponentProps<"div"> & {
  errors?: Array<{ message?: string } | undefined>
}) {
  const content = useMemo(() => {
    if (children) {
      return children
    }

    if (!errors?.length) {
      return null
    }

    const uniqueErrors = [
      ...new Map(errors.map((error) => [error?.message, error])).values(),
    ]

    if (uniqueErrors?.length == 1) {
      return uniqueErrors[0]?.message
    }

    return (
      <ul className="ml-4 flex list-disc flex-col gap-1">
        {uniqueErrors.map(
          (error, index) =>
            error?.message && <li key={index}>{error.message}</li>
        )}
      </ul>
    )
  }, [children, errors])

  if (!content) {
    return null
  }

  return (
    <div
      role="alert"
      data-slot="field-error"
      className={cn("cn-field-error font-normal", className)}
      {...props}
    >
      {content}
    </div>
  )
}
// end upstream-replica

type Parts = {
  FieldSet: typeof UpstreamFieldSet
  FieldLegend: typeof UpstreamFieldLegend
  Field: typeof UpstreamField
  FieldContent: typeof UpstreamFieldContent
  FieldLabel: typeof UpstreamFieldLabel
  FieldDescription: typeof UpstreamFieldDescription
  FieldError: typeof UpstreamFieldError
}

const ourParts: Parts = {
  FieldSet,
  FieldLegend,
  Field,
  FieldContent,
  FieldLabel,
  FieldDescription,
  FieldError,
}

const upstreamParts: Parts = {
  FieldSet: UpstreamFieldSet,
  FieldLegend: UpstreamFieldLegend,
  Field: UpstreamField,
  FieldContent: UpstreamFieldContent,
  FieldLabel: UpstreamFieldLabel,
  FieldDescription: UpstreamFieldDescription,
  FieldError: UpstreamFieldError,
}

// Real controls in each orientation, with label, description and error, in
// the shapes of upstream's field-example.tsx.
const upstreamCases: {
  name: string
  render: (parts: Parts, id: (name: string) => string) => React.ReactNode
}[] = [
  {
    name: "input",
    render: (p, id) => (
      <p.Field>
        <p.FieldLabel htmlFor={id("input")}>Name</p.FieldLabel>
        <Input id={id("input")} placeholder="Ada" />
        <p.FieldDescription>Your full name.</p.FieldDescription>
        <p.FieldError>Enter your name.</p.FieldError>
      </p.Field>
    ),
  },
  {
    name: "invalid and disabled",
    render: (p, id) => (
      <p.Field data-invalid data-disabled>
        <p.FieldLabel htmlFor={id("shape")}>Invalid</p.FieldLabel>
        <Input id={id("shape")} aria-invalid disabled defaultValue="wrong" />
        <p.FieldDescription>This field contains errors.</p.FieldDescription>
        <p.FieldError
          errors={[{ message: "Too short" }, { message: "Use letters" }]}
        />
      </p.Field>
    ),
  },
  {
    name: "textarea",
    render: (p, id) => (
      <p.Field>
        <p.FieldLabel htmlFor={id("textarea")}>Message</p.FieldLabel>
        <p.FieldDescription>Tell us more.</p.FieldDescription>
        <Textarea id={id("textarea")} placeholder="I am a..." />
        <p.FieldError errors={[{ message: "Required" }]} />
      </p.Field>
    ),
  },
  {
    name: "checkbox",
    render: (p, id) => (
      <p.Field orientation="horizontal">
        <Checkbox id={id("checkbox")} defaultChecked />
        <p.FieldContent>
          <p.FieldLabel htmlFor={id("checkbox")}>Accept terms</p.FieldLabel>
          <p.FieldDescription>You agree to our terms.</p.FieldDescription>
        </p.FieldContent>
      </p.Field>
    ),
  },
  {
    name: "switch",
    render: (p, id) => (
      <p.Field orientation="horizontal">
        <p.FieldContent>
          <p.FieldLabel htmlFor={id("switch")}>Airplane mode</p.FieldLabel>
          <p.FieldDescription>Turn off the radios.</p.FieldDescription>
        </p.FieldContent>
        <Switch id={id("switch")} />
      </p.Field>
    ),
  },
  {
    name: "fieldset",
    render: (p, id) => (
      <p.FieldSet>
        <p.FieldLegend variant="label">Notifications</p.FieldLegend>
        <p.FieldDescription>Pick what we send.</p.FieldDescription>
        <p.Field orientation="horizontal" data-disabled>
          <Checkbox id={id("email")} disabled />
          <p.FieldLabel htmlFor={id("email")}>Email</p.FieldLabel>
        </p.Field>
        <p.Field orientation="responsive">
          <p.FieldLabel htmlFor={id("phone")}>Phone</p.FieldLabel>
          <Input id={id("phone")} />
        </p.Field>
      </p.FieldSet>
    ),
  },
]

/** The element's HTML with its side's id prefix and Base UI's ids taken out. */
function comparableHtml(element: Element, prefix: string) {
  return element.innerHTML
    .replaceAll(prefix, "")
    .replace(/base-ui-[\w-]+/g, "base-ui-id")
}

/**
 * Runs in every style. With upstream's props only, Field and its parts render
 * upstream's, real controls included: the same elements, classes and
 * attributes, and the same computed style and boxes.
 */
export const FieldMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {upstreamCases.map(({ name, render }, index) => (
        <div key={name} className="grid grid-cols-[16rem_16rem] gap-4">
          {/* Base UI's hidden inputs are position: fixed; transform-gpu makes
              each column their containing block, so their boxes compare. */}
          <FieldGroup data-testid={`ours-${index}`} className="transform-gpu">
            {render(ourParts, (part) => `ours-${index}-${part}`)}
          </FieldGroup>
          <FieldGroup
            data-testid={`upstream-${index}`}
            className="transform-gpu"
          >
            {render(upstreamParts, (part) => `upstream-${index}-${part}`)}
          </FieldGroup>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, { name }] of upstreamCases.entries()) {
      const ours = canvas.getByTestId(`ours-${index}`)
      const theirs = canvas.getByTestId(`upstream-${index}`)
      await expect(comparableHtml(ours, `ours-${index}-`), name).toBe(
        comparableHtml(theirs, `upstream-${index}-`)
      )
      const ourParts = [...ours.querySelectorAll("*")]
      const theirParts = [...theirs.querySelectorAll("*")]
      await expect(ourParts.length, name).toBe(theirParts.length)
      for (const [at, part] of ourParts.entries()) {
        const upstream = theirParts[at]!
        await expect(part.getAttribute("class"), name).toBe(
          upstream.getAttribute("class")
        )
        await expect(new Set(part.getAttributeNames()), name).toEqual(
          new Set(upstream.getAttributeNames())
        )
      }
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

// No value in an invalid Field's input (see ExternalErrors).
export const Matrix: Story = {
  render: () => (
    <div className="grid w-xl grid-cols-2 gap-6">
      <FieldGroup>
        <Field name="connected">
          <FieldLabel>Connected</FieldLabel>
          <Input defaultValue="Ada" />
          <FieldDescription>Linked to the input.</FieldDescription>
        </Field>
        <Field invalid>
          <FieldLabel>Invalid</FieldLabel>
          <Input placeholder="Wrong" />
          <FieldError>Shown while invalid.</FieldError>
        </Field>
        <Field disabled>
          <FieldLabel nativeLabel={false}>Disabled</FieldLabel>
          <Input defaultValue="Locked" />
        </Field>
        <Field name="always">
          <FieldLabel>With match</FieldLabel>
          <Input />
          <FieldError match>Shown by match.</FieldError>
        </Field>
      </FieldGroup>
      <FieldGroup>
        <FieldSet render={<fieldset />}>
          <FieldLegend>Connected fieldset</FieldLegend>
          <FieldText>Describes the whole set.</FieldText>
          <Field name="terms" orientation="horizontal">
            <Checkbox />
            <FieldContent render={<section />}>
              <FieldLabel>Accept terms</FieldLabel>
              <FieldDescription>Content through render.</FieldDescription>
            </FieldContent>
          </Field>
        </FieldSet>
        <Field invalid>
          <FieldSet render={<RadioGroup defaultValue="low" />}>
            <FieldLegend variant="label">Priority</FieldLegend>
            <FieldItem>
              <RadioGroupItem value="low" />
              <FieldLabel>Low</FieldLabel>
            </FieldItem>
            <FieldItem>
              <RadioGroupItem value="high" />
              <FieldLabel>High</FieldLabel>
            </FieldItem>
          </FieldSet>
          <FieldError>Pick another.</FieldError>
        </Field>
      </FieldGroup>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
