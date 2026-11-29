import type { Metadata } from "next"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@athene-x/ui/components/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@athene-x/ui/components/collapsible"
import { InputOTP } from "@athene-x/ui/components/input-otp"

export const metadata: Metadata = { title: "Playground" }

export default function PlaygroundPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="font-heading text-2xl font-semibold">Playground</h1>
      <Card>
        <CardHeader>
          <CardTitle>Verification code</CardTitle>
          <CardDescription>
            Type or paste six digits to try the code field.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <InputOTP />
          <Collapsible variant="outline">
            <CollapsibleTrigger showIndicator>Keyboard help</CollapsibleTrigger>
            <CollapsibleContent>
              Press Tab to focus the code field. Use Backspace to remove the
              previous digit.
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>
    </div>
  )
}
