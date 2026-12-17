import type { Metadata } from "next"
import Link from "next/link"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@athene-x/ui/components/accordion"
import { Button } from "@athene-x/ui/components/button"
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
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@athene-x/ui/components/input-otp"
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderTitle,
} from "@athene-x/ui/components/page-header"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@athene-x/ui/components/tabs"

import { ChartExample } from "@/features/playground/components/chart-example"
import { DateExample } from "@/features/playground/components/date-example"
import { GalleryExample } from "@/features/playground/components/gallery-example"
import { LayoutExample } from "@/features/playground/components/layout-example"
import { RegionExample } from "@/features/playground/components/region-example"

export const metadata: Metadata = { title: "Playground" }

export default function PlaygroundPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader>
        <PageHeaderTitle>Playground</PageHeaderTitle>
        <PageHeaderActions>
          <Button
            variant="outline"
            render={<Link href="/playground/conversation" />}
          >
            Support conversation
          </Button>
        </PageHeaderActions>
      </PageHeader>
      <Tabs defaultValue="forms">
        <TabsList aria-label="Playground examples">
          <TabsTrigger value="forms">Forms</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="layout">Layout</TabsTrigger>
          <TabsTrigger value="dates">Dates</TabsTrigger>
        </TabsList>
        <TabsContent value="forms" keepMounted>
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle render={<h2>Verification code</h2>} />
                <CardDescription>
                  Type or paste six digits to try the code field.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <InputOTP
                  maxLength={6}
                  // input-otp's REGEXP_ONLY_DIGITS
                  pattern="^\d+$"
                  inputMode="numeric"
                  codeLabel="Verification code"
                >
                  <InputOTPGroup>
                    {[0, 1, 2, 3, 4, 5].map((index) => (
                      <InputOTPSlot key={index} index={index} />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
                <Collapsible appearance="outline">
                  <CollapsibleTrigger showIndicator>
                    Keyboard help
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    Press Tab to focus the code field. Use Backspace to remove
                    the previous digit.
                  </CollapsibleContent>
                </Collapsible>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <RegionExample />
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <CardTitle render={<h2>Appearance</h2>} />
            </CardHeader>
            <CardContent>
              <Accordion>
                <AccordionItem value="theme">
                  <AccordionTrigger>
                    What does the theme change?
                  </AccordionTrigger>
                  <AccordionContent>
                    Use the Theme dropdown to preview colors, type, and control
                    styles.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="dark">
                  <AccordionTrigger>
                    Can I use dark mode with any theme?
                  </AccordionTrigger>
                  <AccordionContent>
                    Use the Dark mode switch in the header with any theme.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="layout">
          <div className="grid gap-6">
            <LayoutExample />
            <GalleryExample />
          </div>
        </TabsContent>
        <TabsContent value="dates">
          <div className="grid gap-6">
            <DateExample />
            <ChartExample />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
