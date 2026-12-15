"use client"

import {
  IconArrowRight,
  IconDeviceFloppy,
  IconInfoCircle,
} from "@tabler/icons-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Alert, AlertDescription } from "@athene-x/ui/components/alert"
import { Button } from "@athene-x/ui/components/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import { Checkbox } from "@athene-x/ui/components/checkbox"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { Input } from "@athene-x/ui/components/input"
import { MaskedInput } from "@athene-x/ui/components/masked-input"
import { Progress } from "@athene-x/ui/components/progress"
import {
  Stepper,
  StepperContent,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperPrevious,
  StepperSeparator,
  StepperTrigger,
} from "@athene-x/ui/components/stepper"
import { TagInput } from "@athene-x/ui/components/tag-input"
import { Textarea } from "@athene-x/ui/components/textarea"
import { masks } from "@athene-x/ui/lib/mask"

import { CustomerDocuments } from "@/features/customers/components/customer-documents"

const steps = [
  {
    title: "Contact",
    description: "Who to reach",
    fields: [
      {
        id: "name",
        label: "Name",
        type: "text",
        placeholder: "Jane Cooper",
        required: true,
      },
      {
        id: "email",
        label: "Email",
        type: "email",
        placeholder: "jane@company.com",
      },
    ],
  },
  {
    title: "Company",
    description: "Where they work",
    optional: true,
    fields: [
      {
        id: "company",
        label: "Company",
        type: "text",
        placeholder: "Company Ltd.",
      },
    ],
  },
  { title: "Invite", description: "Send access", fields: [] },
]

const lastStep = steps.length - 1

export function CustomerForm() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [sendInvite, setSendInvite] = useState(true)

  return (
    <form
      className="max-w-xl"
      // Panels of other steps stay in the page while hidden, so a field
      // emptied on an earlier step can block submit where the browser can't
      // show it. Go to that step so its error is visible.
      onInvalidCapture={(event) => {
        const panel = (event.target as HTMLElement).closest<HTMLElement>(
          "[data-slot=stepper-content]"
        )
        const invalidStep = Number(panel?.dataset.step)
        if (panel?.hidden && Number.isInteger(invalidStep)) setStep(invalidStep)
      }}
      onSubmit={(event) => {
        event.preventDefault()
        // The browser has checked every field before submit gets here.
        if (step < lastStep) {
          setStep(step + 1)
          return
        }
        setSaving(true)
        // Simulates the API call; the demo has no backend.
        setTimeout(() => router.push("/customers"), 1500)
      }}
    >
      <Card>
        <CardHeader>
          <CardTitle>New customer</CardTitle>
        </CardHeader>
        <Stepper value={step} onValueChange={setStep} className="contents">
          <CardContent className="flex flex-col gap-6">
            <StepperList aria-label="Add customer">
              {steps.map((item, index) => (
                <StepperItem
                  key={item.title}
                  step={index}
                  optional={item.optional}
                >
                  <StepperIndicator />
                  <StepperTrigger>{item.title}</StepperTrigger>
                  <StepperDescription>{item.description}</StepperDescription>
                  {index < lastStep && <StepperSeparator />}
                </StepperItem>
              ))}
            </StepperList>
            <StepperContent step={0} render={<FieldGroup />}>
              {steps[0]!.fields.map((field) => (
                <TextField key={field.id} field={field} />
              ))}
              <Field name="phone" validationMode="onBlur">
                <FieldLabel>Mobile number</FieldLabel>
                <MaskedInput
                  mask={masks.thaiMobile}
                  type="tel"
                  autoComplete="tel-national"
                  placeholder="081-234-5678"
                />
                <FieldError match="patternMismatch">
                  Enter all 10 digits of the mobile number.
                </FieldError>
              </Field>
            </StepperContent>
            <StepperContent step={1} render={<FieldGroup />}>
              {steps[1]!.fields.map((field) => (
                <TextField key={field.id} field={field} />
              ))}
              <Field>
                <FieldLabel htmlFor="documents">Documents</FieldLabel>
                <CustomerDocuments id="documents" />
              </Field>
              <Field>
                <FieldLabel>Tags</FieldLabel>
                <TagInput name="tags" placeholder="VIP, Wholesale" max={10} />
                <FieldDescription>
                  Press Enter or type a comma after each tag.
                </FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="notes">Customer notes</FieldLabel>
                <Textarea id="notes" name="notes" />
              </Field>
            </StepperContent>
            <StepperContent step={2} render={<FieldGroup />}>
              <Field
                name="sendInvite"
                orientation="horizontal"
                className="min-h-9"
              >
                <Checkbox
                  id="send-invite"
                  checked={sendInvite}
                  onCheckedChange={setSendInvite}
                />
                <FieldLabel>Send an invitation email</FieldLabel>
              </Field>
              {sendInvite && (
                <Alert spacing="sm" variant="brand">
                  <IconInfoCircle aria-hidden="true" />
                  <AlertDescription>
                    They&apos;ll get an invitation email once saved.
                  </AlertDescription>
                </Alert>
              )}
              {saving && <Progress value={null} aria-label="Saving customer" />}
            </StepperContent>
          </CardContent>
          <CardFooter className="justify-end gap-2">
            <StepperPrevious className="me-auto" disabled={saving} />
            <Button variant="outline" render={<Link href="/customers" />}>
              Cancel
            </Button>
            {step < lastStep ? (
              <Button type="submit" endIcon={<IconArrowRight />}>
                Next
              </Button>
            ) : (
              <Button
                type="submit"
                startIcon={<IconDeviceFloppy />}
                loading={saving}
                loadingLabel="Saving"
              >
                Save customer
              </Button>
            )}
          </CardFooter>
        </Stepper>
      </Card>
    </form>
  )
}

type TextFieldConfig = (typeof steps)[number]["fields"][number]

function TextField({ field }: { field: TextFieldConfig }) {
  return (
    <Field
      name={field.id}
      validationMode={field.type === "email" ? "onBlur" : undefined}
    >
      <FieldLabel>{field.label}</FieldLabel>
      <Input
        id={field.id}
        type={field.type}
        placeholder={field.placeholder}
        required={"required" in field ? field.required : undefined}
      />
      {field.type === "email" && (
        <FieldError match="typeMismatch">
          Enter a valid email address.
        </FieldError>
      )}
    </Field>
  )
}
