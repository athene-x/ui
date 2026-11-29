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
import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"
import { Textarea } from "@athene-x/ui/components/textarea"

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
        <CardContent className="flex flex-col gap-4">
          <Alert size="sm" tone="info" icon={<IconInfoCircle />}>
            <AlertDescription>
              They&apos;ll get an invitation email once saved.
            </AlertDescription>
          </Alert>
          {fields.map((field) => (
            <div key={field.id} className="flex flex-col gap-2">
              <Label htmlFor={field.id}>{field.label}</Label>
              <Input
                id={field.id}
                name={field.id}
                type={field.type}
                placeholder={field.placeholder}
              />
            </div>
          ))}
          <div className="flex flex-col gap-2">
            <Label htmlFor="notes">Customer notes</Label>
            <Textarea id="notes" name="notes" />
          </div>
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
