"use client"

import { IconDeviceFloppy, IconInfoCircle } from "@tabler/icons-react"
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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@athene-x/ui/components/field"
import { Input } from "@athene-x/ui/components/input"
import { MaskedInput } from "@athene-x/ui/components/masked-input"
import { Progress } from "@athene-x/ui/components/progress"
import { Textarea } from "@athene-x/ui/components/textarea"
import { masks } from "@athene-x/ui/lib/mask"

const fields = [
  { id: "name", label: "Name", type: "text", placeholder: "Jane Cooper" },
  {
    id: "email",
    label: "Email",
    type: "email",
    placeholder: "jane@company.com",
  },
  {
    id: "company",
    label: "Company",
    type: "text",
    placeholder: "Company Ltd.",
  },
]

export function CustomerForm() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [sendInvite, setSendInvite] = useState(true)

  return (
    <form
      className="max-w-xl"
      onSubmit={(event) => {
        event.preventDefault()
        setSaving(true)
        // Simulates the API call; the demo has no backend.
        setTimeout(() => router.push("/customers"), 1500)
      }}
    >
      <Card>
        <CardHeader>
          <CardTitle>New customer</CardTitle>
        </CardHeader>
        <CardContent render={<FieldGroup />}>
          {fields.map((field) => (
            <Field
              key={field.id}
              name={field.id}
              validationMode={field.type === "email" ? "onBlur" : undefined}
            >
              <FieldLabel>{field.label}</FieldLabel>
              <Input
                id={field.id}
                type={field.type}
                placeholder={field.placeholder}
              />
              {field.type === "email" && (
                <FieldError match="typeMismatch">
                  Enter a valid email address.
                </FieldError>
              )}
            </Field>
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
          <Field>
            <FieldLabel htmlFor="notes">Customer notes</FieldLabel>
            <Textarea id="notes" name="notes" />
          </Field>
          <Field name="sendInvite" orientation="horizontal" className="min-h-9">
            <Checkbox
              id="send-invite"
              checked={sendInvite}
              onCheckedChange={setSendInvite}
            />
            <FieldLabel>Send an invitation email</FieldLabel>
          </Field>
          {sendInvite && (
            <Alert size="sm" tone="info" icon={<IconInfoCircle />}>
              <AlertDescription>
                They&apos;ll get an invitation email once saved.
              </AlertDescription>
            </Alert>
          )}
          {saving && <Progress value={null} aria-label="Saving customer" />}
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button variant="outline" render={<Link href="/customers" />}>
            Cancel
          </Button>
          <Button
            type="submit"
            startIcon={<IconDeviceFloppy />}
            loading={saving}
            loadingLabel="Saving"
          >
            Save customer
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}
