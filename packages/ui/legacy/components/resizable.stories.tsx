import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@athene-x/ui/components/resizable"
import { ScrollArea } from "@athene-x/ui/components/scroll-area"

const meta = {
  title: "Components/Resizable",
  component: ResizablePanelGroup,
} satisfies Meta<typeof ResizablePanelGroup>

export default meta
type Story = StoryObj<typeof meta>

export const Horizontal: Story = {
  render: () => (
    <ResizablePanelGroup className="h-32 w-80 max-w-full" variant="outline">
      <ResizablePanel id="list" defaultSize="40%" minSize="20%">
        <p className="p-3">Contacts</p>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel id="detail" defaultSize="60%" minSize="20%">
        <p className="p-3">Contact details</p>
      </ResizablePanel>
    </ResizablePanelGroup>
  ),
  play: async ({ canvas }) => {
    const handle = canvas.getByRole("separator", { name: "Resize panels" })
    await expect(handle).toHaveAttribute("aria-orientation", "vertical")
    await expect(handle.parentElement!.getBoundingClientRect().width).toBe(320)
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "40"))
    await expect(handle.getBoundingClientRect().width).toBe(1)
    await userEvent.tab()
    await expect(handle).toHaveFocus()
    await expect(getComputedStyle(handle).boxShadow).not.toBe("none")
    await userEvent.keyboard("{ArrowRight}")
    await waitFor(() =>
      expect(Number(handle.getAttribute("aria-valuenow"))).toBeGreaterThan(40)
    )
  },
}

export const Disabled: Story = {
  render: () => (
    <ResizablePanelGroup className="h-32 w-60">
      <ResizablePanel>Contacts</ResizablePanel>
      <ResizableHandle disabled />
      <ResizablePanel>Activity</ResizablePanel>
    </ResizablePanelGroup>
  ),
  play: async ({ canvas }) => {
    const handle = canvas.getByRole("separator")
    await expect(handle).toHaveAttribute("aria-disabled", "true")
    await expect(handle).not.toHaveAttribute("tabindex")
    await expect(handle.getBoundingClientRect().width).toBe(1)
  },
}

export const Vertical: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="w-32 bg-background p-2 text-foreground"
        >
          <ResizablePanelGroup
            id={`${theme}-layout`}
            orientation="vertical"
            className="h-32"
            variant="outline"
            defaultLayout={{
              [`${theme}-summary`]: 50,
              [`${theme}-details`]: 50,
            }}
          >
            <ResizablePanel id={`${theme}-summary`}>สรุป</ResizablePanel>
            <ResizableHandle resizeLabel={`ปรับขนาด ${theme}`} withHandle />
            <ResizablePanel id={`${theme}-details`}>รายละเอียด</ResizablePanel>
          </ResizablePanelGroup>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const handles = canvas.getAllByRole("separator")
    await expect(
      handles.map((handle) => handle.getBoundingClientRect().height)
    ).toEqual([2, 1, 1])
    await expect(handles[0]).toHaveAttribute("aria-orientation", "horizontal")
    await expect(
      handles[0]!.parentElement!.getBoundingClientRect().height
    ).toBe(128)
    await userEvent.tab()
    await expect(handles[0]).toHaveFocus()
    const start = Number(handles[0]!.getAttribute("aria-valuenow"))
    await userEvent.keyboard("{ArrowDown}")
    await waitFor(() =>
      expect(Number(handles[0]!.getAttribute("aria-valuenow"))).toBeGreaterThan(
        start
      )
    )
  },
}

const valueOf = (handle: HTMLElement) =>
  Number(handle.getAttribute("aria-valuenow"))

export const MinMax: Story = {
  render: () => (
    <ResizablePanelGroup className="h-24 w-80" variant="outline">
      <ResizablePanel id="nav" defaultSize="30%" minSize="20%" maxSize="50%">
        <p className="p-3">Navigation</p>
      </ResizablePanel>
      <ResizableHandle resizeLabel="Resize navigation" />
      <ResizablePanel id="content" minSize="30%">
        <p className="p-3">Content</p>
      </ResizablePanel>
    </ResizablePanelGroup>
  ),
  play: async ({ canvas }) => {
    const handle = canvas.getByRole("separator", { name: "Resize navigation" })
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "30"))
    await expect(handle).toHaveAttribute("aria-valuemin", "20")
    await expect(handle).toHaveAttribute("aria-valuemax", "50")
    await expect(handle).toHaveAttribute(
      "aria-controls",
      canvas.getByText("Navigation").closest("[data-panel]")!.id
    )
    await userEvent.tab()
    await userEvent.keyboard("{End}")
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "50"))
    const navigation = canvas.getByText("Navigation").closest("[data-panel]")!
    await waitFor(() =>
      expect(navigation.getBoundingClientRect().width).toBeCloseTo(
        (handle.parentElement!.clientWidth -
          handle.getBoundingClientRect().width) /
          2,
        0
      )
    )
    await userEvent.keyboard("{ArrowRight}")
    await expect(handle).toHaveAttribute("aria-valuenow", "50")
    await userEvent.keyboard("{Home}")
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "20"))
    await userEvent.keyboard("{ArrowLeft}")
    await expect(handle).toHaveAttribute("aria-valuenow", "20")
    await userEvent.keyboard("{End}")
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "50"))
  },
}

export const Collapsible: Story = {
  render: function CollapsibleExample() {
    const [collapsed, setCollapsed] = useState(false)
    return (
      <div className="flex w-80 flex-col gap-2">
        <output className="text-sm text-muted-foreground">
          {collapsed ? "Sidebar collapsed" : "Sidebar expanded"}
        </output>
        <ResizablePanelGroup className="h-24" variant="outline">
          <ResizablePanel
            id="sidebar"
            collapsible
            collapsedSize="0%"
            defaultSize="35%"
            minSize="25%"
            onResize={(size) => setCollapsed(size.asPercentage === 0)}
          >
            <p className="p-3">Sidebar</p>
          </ResizablePanel>
          <ResizableHandle resizeLabel="Resize sidebar" withHandle />
          <ResizablePanel id="main">
            <p className="p-3">Main</p>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const handle = canvas.getByRole("separator", { name: "Resize sidebar" })
    const sidebar = canvas.getByText("Sidebar").closest("[data-panel]")!
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "35"))
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent("Sidebar expanded")
    )
    await userEvent.tab()
    await expect(handle).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "0"))
    await expect(sidebar.getBoundingClientRect().width).toBe(0)
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent("Sidebar collapsed")
    )
    await expect(canvas.getByText("Main").getBoundingClientRect().left).toBe(
      sidebar.getBoundingClientRect().left +
        handle.getBoundingClientRect().width
    )
    await userEvent.keyboard("{Enter}")
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "35"))
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent("Sidebar expanded")
    )
    await userEvent.keyboard("{Home}")
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "0"))
    await userEvent.keyboard("{Enter}")
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "35"))
  },
}

export const Nested: Story = {
  render: () => (
    <ResizablePanelGroup
      id="workspace"
      className="h-48 w-96 max-w-full"
      variant="outline"
    >
      <ResizablePanel id="files" defaultSize="30%" minSize="15%">
        <p className="p-3">Files</p>
      </ResizablePanel>
      <ResizableHandle resizeLabel="Resize files" withHandle />
      <ResizablePanel id="editor-area" defaultSize="70%">
        <ResizablePanelGroup id="editor-area-group" orientation="vertical">
          <ResizablePanel id="editor" defaultSize="60%" minSize="20%">
            <p className="p-3">Editor</p>
          </ResizablePanel>
          <ResizableHandle resizeLabel="Resize terminal" withHandle />
          <ResizablePanel id="terminal" defaultSize="40%" minSize="20%">
            <p className="p-3">Terminal</p>
          </ResizablePanel>
        </ResizablePanelGroup>
      </ResizablePanel>
    </ResizablePanelGroup>
  ),
  play: async ({ canvas }) => {
    const outer = canvas.getByRole("separator", { name: "Resize files" })
    const inner = canvas.getByRole("separator", { name: "Resize terminal" })
    await expect(outer).toHaveAttribute("aria-orientation", "vertical")
    await expect(inner).toHaveAttribute("aria-orientation", "horizontal")
    await waitFor(() => expect(inner).toHaveAttribute("aria-valuenow", "60"))
    const innerGroup = inner.parentElement!
    await expect(innerGroup.getBoundingClientRect().height).toBe(
      outer.parentElement!.clientHeight
    )
    await expect(inner.getBoundingClientRect().width).toBe(
      innerGroup.getBoundingClientRect().width
    )
    const grips = [outer, inner].map((handle) =>
      handle.firstElementChild!.getBoundingClientRect()
    )
    await expect([grips[0]!.width, grips[0]!.height]).toEqual([6, 28])
    await expect([grips[1]!.width, grips[1]!.height]).toEqual([28, 6])

    await userEvent.tab()
    await expect(outer).toHaveFocus()
    await userEvent.tab()
    await expect(inner).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(inner).toHaveAttribute("aria-valuenow", "60")
    await userEvent.keyboard("{ArrowUp}")
    await waitFor(() => expect(valueOf(inner)).toBeLessThan(60))
    const outerBefore = valueOf(outer)
    await userEvent.keyboard("{ArrowDown}")
    await expect(valueOf(outer)).toBe(outerBefore)
  },
}

export const PersistedLayout: Story = {
  render: function PersistedExample() {
    const [layout, setLayout] = useState<Record<string, number>>({
      list: 25,
      preview: 75,
    })
    return (
      <div className="flex w-80 flex-col gap-2">
        <ResizablePanelGroup
          id="mail"
          className="h-24"
          variant="outline"
          defaultLayout={layout}
          onLayoutChanged={(next, change) => {
            if (change.isUserInteraction) setLayout(next)
          }}
        >
          <ResizablePanel id="list">
            <p className="p-3">List</p>
          </ResizablePanel>
          <ResizableHandle resizeLabel="Resize list" />
          <ResizablePanel id="preview">
            <p className="p-3">Preview</p>
          </ResizablePanel>
        </ResizablePanelGroup>
        <output className="text-sm tabular-nums">
          {Math.round(layout.list!)} / {Math.round(layout.preview!)}
        </output>
      </div>
    )
  },
  play: async ({ canvas }) => {
    const handle = canvas.getByRole("separator", { name: "Resize list" })
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "25"))
    await expect(canvas.getByRole("status")).toHaveTextContent("25 / 75")
    await userEvent.tab()
    await userEvent.keyboard("{ArrowRight}")
    await waitFor(() => expect(valueOf(handle)).toBeGreaterThan(25))
    const list = valueOf(handle)
    await expect(canvas.getByRole("status")).toHaveTextContent(
      `${list} / ${100 - list}`
    )
  },
}

export const Dragging: Story = {
  render: () => (
    <ResizablePanelGroup
      className="h-24 w-80"
      variant="outline"
      onLayoutChanged={fn()}
    >
      <ResizablePanel id="left" defaultSize="50%">
        <p className="p-3">Left</p>
      </ResizablePanel>
      <ResizableHandle resizeLabel="Resize columns" withHandle />
      <ResizablePanel id="right" defaultSize="50%">
        <p className="p-3">Right</p>
      </ResizablePanel>
    </ResizablePanelGroup>
  ),
  play: async ({ canvas }) => {
    const handle = canvas.getByRole("separator", { name: "Resize columns" })
    await waitFor(() => expect(handle).toHaveAttribute("aria-valuenow", "50"))
    const grip = handle.firstElementChild as HTMLElement
    const idle = getComputedStyle(handle).backgroundColor
    const box = handle.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    await userEvent.pointer([
      { keys: "[MouseLeft>]", target: handle, coords: { x, y } },
      { coords: { x: x + 60, y } },
    ])
    await waitFor(() =>
      expect(handle).toHaveAttribute("data-separator", "active")
    )
    await expect(getComputedStyle(handle).backgroundColor).not.toBe(idle)
    await expect(getComputedStyle(grip).backgroundColor).toBe(
      getComputedStyle(handle).backgroundColor
    )
    await userEvent.pointer({
      keys: "[/MouseLeft]",
      target: handle,
      coords: { x: x + 60, y },
    })
    await waitFor(() => expect(valueOf(handle)).toBeGreaterThan(60))
    await userEvent.pointer({ coords: { x: x + 120, y: y + 80 } })
    await waitFor(() =>
      expect(handle).toHaveAttribute("data-separator", "inactive")
    )
    await expect(getComputedStyle(handle).backgroundColor).toBe(idle)
  },
}

export const ScrollingPanels: Story = {
  render: () => (
    <ResizablePanelGroup className="h-32 w-80" variant="outline">
      <ResizablePanel id="menu" defaultSize="40%" minSize="25%">
        <ScrollArea label="เมนู" className="h-full">
          <ul className="p-3">
            {Array.from({ length: 12 }, (_, index) => (
              <li key={index} className="py-1">
                รายการที่ {index + 1}
              </li>
            ))}
          </ul>
        </ScrollArea>
      </ResizablePanel>
      <ResizableHandle resizeLabel="ปรับขนาดเมนู" />
      <ResizablePanel id="body" defaultSize="60%">
        <p className="p-3 wrap-anywhere">
          ข้อความยาวมากที่ต้องตัดคำได้เองเมื่อแผงถูกย่อให้แคบลงจนเหลือพื้นที่น้อย
          และยังมีลิงก์ที่ไม่มีช่องว่างให้ตัดคำ
          https://example.com/a-very-long-path-that-never-breaks-anywhere-at-all
        </p>
        <Button size="sm" variant="outline" className="mx-3 mb-3">
          บันทึก
        </Button>
      </ResizablePanel>
    </ResizablePanelGroup>
  ),
  play: async ({ canvas }) => {
    const handle = canvas.getByRole("separator", { name: "ปรับขนาดเมนู" })
    const group = handle.parentElement!
    const menu = canvas.getByRole("region", { name: "เมนู" })
    await waitFor(() => expect(menu).toHaveAttribute("data-has-overflow-y"))
    await expect(menu.getBoundingClientRect().height).toBe(
      group.getBoundingClientRect().height - 2
    )
    await expect(group.scrollHeight).toBe(group.clientHeight)
    await expect(group.scrollWidth).toBe(group.clientWidth)
    // The panel's inner div is the one that carries className and scrolls.
    const body = canvas
      .getByRole("button", { name: "บันทึก" })
      .closest("[data-panel]")!.firstElementChild!
    await expect(getComputedStyle(body).overflowY).toBe("auto")
    await expect(body.scrollWidth).toBe(body.clientWidth)
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
    await userEvent.tab()
    await expect(menu).toHaveFocus()
    await userEvent.tab()
    await expect(handle).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole("button", { name: "บันทึก" })).toHaveFocus()
  },
}

export const DisabledPanel: Story = {
  render: () => (
    <ResizablePanelGroup className="h-24 w-80" variant="outline">
      <ResizablePanel id="fixed" defaultSize="25%" disabled>
        <p className="p-3">Fixed</p>
      </ResizablePanel>
      <ResizableHandle resizeLabel="Resize fixed" />
      <ResizablePanel id="middle" defaultSize="35%">
        <p className="p-3">Middle</p>
      </ResizablePanel>
      <ResizableHandle resizeLabel="Resize middle" />
      <ResizablePanel id="last" defaultSize="40%">
        <p className="p-3">Last</p>
      </ResizablePanel>
    </ResizablePanelGroup>
  ),
  play: async ({ canvas }) => {
    const fixed = canvas.getByText("Fixed").closest("[data-panel]")!
    const first = canvas.getByRole("separator", { name: "Resize fixed" })
    const second = canvas.getByRole("separator", { name: "Resize middle" })
    await waitFor(() => expect(second).toHaveAttribute("aria-valuenow", "35"))
    await expect(fixed).toHaveAttribute("data-disabled")
    const width = fixed.getBoundingClientRect().width
    await userEvent.tab()
    await expect(first).toHaveFocus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(fixed.getBoundingClientRect().width).toBe(width)
    await userEvent.tab()
    await expect(second).toHaveFocus()
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}")
    await waitFor(() => expect(valueOf(second)).toBeLessThan(35))
    await expect(first).toHaveAttribute("aria-valuenow", "25")
    await expect(fixed.getBoundingClientRect().width).toBe(width)
    const [, middle, last] = within(first.parentElement!)
      .getAllByText(/Fixed|Middle|Last/)
      .map((p) => p.closest("[data-panel]")!.getBoundingClientRect().width)
    // Two 1px handles plus the outline's two 1px borders make up the rest.
    await expect(middle! + last! + width + 4).toBeCloseTo(320, 0)
  },
}
