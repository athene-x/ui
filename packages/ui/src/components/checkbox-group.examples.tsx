"use client"

import { useState } from "react"

import { Checkbox } from "@athene-x/ui/components/checkbox"
import { CheckboxGroup } from "@athene-x/ui/components/checkbox-group"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@athene-x/ui/components/field"

const channels = [
  { value: "email", label: "Email" },
  { value: "sms", label: "SMS" },
  { value: "line", label: "LINE" },
]

export function InFieldSet() {
  return (
    <Field name="channels" className="w-64">
      <FieldSet render={<CheckboxGroup defaultValue={["email"]} />}>
        <FieldLegend variant="label">Notify by</FieldLegend>
        {channels.map((channel) => (
          <FieldItem key={channel.value}>
            <Checkbox value={channel.value} />
            <FieldLabel>{channel.label}</FieldLabel>
          </FieldItem>
        ))}
      </FieldSet>
      <FieldDescription>Pick every channel to use.</FieldDescription>
    </Field>
  )
}

export function Horizontal() {
  return (
    <Field name="channels" className="w-80">
      <FieldSet>
        <FieldLegend variant="label" id="checkbox-row-legend">
          Notify by
        </FieldLegend>
        <CheckboxGroup
          aria-labelledby="checkbox-row-legend"
          orientation="horizontal"
          defaultValue={["sms"]}
        >
          {channels.map((channel) => (
            <FieldItem key={channel.value}>
              <Checkbox value={channel.value} />
              <FieldLabel>{channel.label}</FieldLabel>
            </FieldItem>
          ))}
        </CheckboxGroup>
      </FieldSet>
    </Field>
  )
}

export function SelectAll() {
  const [value, setValue] = useState<string[]>(["email"])
  return (
    <Field name="channels" className="w-64">
      <CheckboxGroup
        aria-label="Channels"
        allValues={channels.map((channel) => channel.value)}
        value={value}
        onValueChange={setValue}
      >
        <FieldItem>
          <Checkbox parent />
          <FieldLabel>All channels</FieldLabel>
        </FieldItem>
        {channels.map((channel) => (
          <FieldItem key={channel.value}>
            <Checkbox value={channel.value} />
            <FieldLabel>{channel.label}</FieldLabel>
          </FieldItem>
        ))}
      </CheckboxGroup>
    </Field>
  )
}

export function Invalid() {
  return (
    <Field name="channels" className="w-64" invalid>
      <FieldSet render={<CheckboxGroup defaultValue={[]} />}>
        <FieldLegend variant="label">Notify by</FieldLegend>
        {channels.map((channel) => (
          <FieldItem key={channel.value}>
            <Checkbox value={channel.value} />
            <FieldLabel>{channel.label}</FieldLabel>
          </FieldItem>
        ))}
      </FieldSet>
      <FieldError>Pick at least one channel.</FieldError>
    </Field>
  )
}

export function Disabled() {
  return (
    <Field name="channels" className="w-64">
      <FieldSet disabled render={<CheckboxGroup defaultValue={["sms"]} />}>
        <FieldLegend variant="label">Notify by</FieldLegend>
        {channels.map((channel) => (
          <FieldItem key={channel.value}>
            <Checkbox value={channel.value} />
            <FieldLabel>{channel.label}</FieldLabel>
          </FieldItem>
        ))}
      </FieldSet>
    </Field>
  )
}
