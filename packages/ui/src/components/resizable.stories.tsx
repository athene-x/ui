import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, userEvent, waitFor } from "storybook/test"

import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@athene-x/ui/components/resizable"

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
