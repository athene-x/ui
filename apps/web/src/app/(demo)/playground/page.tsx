import type { Metadata } from "next"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@athene-x/ui/components/accordion"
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
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@athene-x/ui/components/resizable"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@athene-x/ui/components/tabs"

export const metadata: Metadata = { title: "Playground" }

export default function PlaygroundPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="font-heading text-2xl font-semibold">Playground</h1>
      <Tabs defaultValue="forms">
        <TabsList aria-label="Playground examples">
          <TabsTrigger value="forms">Forms</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="layout">Layout</TabsTrigger>
        </TabsList>
        <TabsContent value="forms" keepMounted>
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
                <CollapsibleTrigger showIndicator>
                  Keyboard help
                </CollapsibleTrigger>
                <CollapsibleContent>
                  Press Tab to focus the code field. Use Backspace to remove the
                  previous digit.
                </CollapsibleContent>
              </Collapsible>
            </CardContent>
          </Card>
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
          <ResizablePanelGroup
            variant="outline"
            className="h-36"
            defaultLayout={{ contacts: 45, "contact-details": 55 }}
          >
            <ResizablePanel id="contacts" minSize="25%">
              <p className="p-4 font-medium">Contacts</p>
            </ResizablePanel>
            <ResizableHandle resizeLabel="Resize contacts panel" withHandle />
            <ResizablePanel id="contact-details" minSize="25%">
              <p className="p-4 font-medium">Contact details</p>
            </ResizablePanel>
          </ResizablePanelGroup>
        </TabsContent>
      </Tabs>
    </div>
  )
}
