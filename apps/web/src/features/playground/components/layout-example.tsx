"use client"

import { useRef, useState } from "react"

import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarTrigger,
} from "@athene-x/ui/components/menubar"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@athene-x/ui/components/resizable"

const defaultLayout = { contacts: 45, "contact-details": 55 }

export function LayoutExample() {
  const [showHandle, setShowHandle] = useState(true)
  const applyLayout = useRef<
    ((layout: typeof defaultLayout) => void) | undefined
  >(undefined)

  return (
    <div className="grid gap-3">
      <Menubar aria-label="Panel commands" size="sm">
        <MenubarMenu>
          <MenubarTrigger>Layout</MenubarTrigger>
          <MenubarContent>
            <MenubarItem onClick={() => applyLayout.current?.(defaultLayout)}>
              Reset panel widths
            </MenubarItem>
            <MenubarItem
              onClick={() =>
                applyLayout.current?.({ contacts: 65, "contact-details": 35 })
              }
            >
              Widen contacts
            </MenubarItem>
            <MenubarItem
              onClick={() =>
                applyLayout.current?.({ contacts: 30, "contact-details": 70 })
              }
            >
              Widen contact details
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>View</MenubarTrigger>
          <MenubarContent>
            <MenubarCheckboxItem
              checked={showHandle}
              onCheckedChange={setShowHandle}
            >
              Show resize grip
            </MenubarCheckboxItem>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>

      <ResizablePanelGroup
        variant="outline"
        className="h-36"
        defaultLayout={defaultLayout}
        groupRef={(group) => {
          applyLayout.current = group
            ? (layout) => {
                group.setLayout(layout)
              }
            : undefined
        }}
      >
        <ResizablePanel id="contacts" minSize="25%">
          <p className="p-4 font-medium">Contacts</p>
        </ResizablePanel>
        <ResizableHandle
          resizeLabel="Resize contacts panel"
          withHandle={showHandle}
        />
        <ResizablePanel id="contact-details" minSize="25%">
          <p className="p-4 font-medium">Contact details</p>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
