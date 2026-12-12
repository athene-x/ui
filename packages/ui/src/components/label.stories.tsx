import type { Meta, StoryObj } from "@storybook/react-vite"
import { cn } from "cn"
import * as React from "react"
import { expect, userEvent } from "storybook/test"

import { Input } from "@athene-x/ui/components/input"
import { Label } from "@athene-x/ui/components/label"

import {
  expectSameSnapshot,
  inDark,
  referencePlay,
  snapshot,
} from "../internal/story"

const meta = {
  title: "Components/Label",
  component: Label,
  args: { children: "Workspace name" },
} satisfies Meta<typeof Label>

export default meta
type Story = StoryObj<typeof meta>

export const Associated: Story = {
  render: (args) => (
    <div className="grid max-w-xs gap-2">
      <Label {...args} htmlFor="workspace-name" />
      <Input id="workspace-name" />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const label = canvas.getByText("Workspace name")
    const input = canvas.getByRole("textbox", { name: "Workspace name" })
    await userEvent.click(label)
    await expect(input).toHaveFocus()
    // nova's cn-label is text-sm.
    await expect(getComputedStyle(label).fontSize).toBe("14px")
  }),
}

export const Wrapping: Story = {
  args: { children: "ชื่อพื้นที่ทำงาน", render: <label className="grid" /> },
  render: (args) => (
    <Label {...args}>
      <span>{args.children}</span>
      <Input />
    </Label>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "ชื่อพื้นที่ทำงาน" })
    const label = input.closest("label")!
    await userEvent.click(canvas.getByText("ชื่อพื้นที่ทำงาน"))
    await expect(input).toHaveFocus()
    await expect(label).toHaveAttribute("data-slot", "label")
    // The render element's class merges with upstream's and wins over its
    // `flex`.
    await expect(label).toHaveClass("grid")
    await expect(label).not.toHaveClass("flex")
    await expect(getComputedStyle(label).display).toBe("grid")
  }),
}

export const Disabled: Story = {
  render: (args) => (
    <div className="grid max-w-xs gap-2">
      <Label {...args} disabled htmlFor="disabled-workspace-name" />
      <Input id="disabled-workspace-name" disabled />
    </div>
  ),
  play: referencePlay<Story["play"]>(async ({ canvas }) => {
    const label = canvas.getByText("Workspace name")
    const input = canvas.getByRole("textbox", { name: "Workspace name" })
    await userEvent.click(label)
    await expect(input).toBeDisabled()
    await expect(input).not.toHaveFocus()
    await expect(getComputedStyle(label).cursor).toBe("not-allowed")
    // Dimmed as upstream dims a label beside a disabled peer, and without an
    // attribute of ours.
    await expect(getComputedStyle(label).opacity).toBe("0.5")
    await expect(label).not.toHaveAttribute("data-disabled")
    await expect(label).not.toHaveAttribute("disabled")
  }),
}

// Upstream's label, copied from its label.tsx (scripts/replicas.test.ts keeps
// the copy equal), to compare with.
// upstream-replica: label Label
function UpstreamLabel({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "cn-label flex items-center select-none group-data-[disabled=true]:pointer-events-none peer-disabled:cursor-not-allowed",
        className
      )}
      {...props}
    />
  )
}
// end upstream-replica

type Case = {
  name: string
  render: (
    Part: typeof Label | typeof UpstreamLabel,
    id: string
  ) => React.ReactNode
}

// The ways upstream's own examples use a label: beside a control, after a
// disabled peer (`peer-disabled:`), inside a disabled field group
// (`group-data-[disabled=true]:`) and wrapping its control.
const upstreamCases: Case[] = [
  {
    name: "beside",
    render: (Part, id) => (
      <>
        <Part htmlFor={id}>Workspace name</Part>
        <Input id={id} />
      </>
    ),
  },
  {
    name: "disabled peer",
    render: (Part, id) => (
      <div className="flex items-center gap-2">
        <input type="checkbox" id={id} disabled className="peer" />
        <Part htmlFor={id}>Send weekly digest</Part>
      </div>
    ),
  },
  {
    name: "disabled group",
    render: (Part, id) => (
      <div className="group" data-disabled="true">
        <Part htmlFor={id}>Archived name</Part>
        <Input id={id} disabled />
      </div>
    ),
  },
  {
    name: "wrapping",
    render: (Part) => (
      <Part className="flex-col items-start">
        <span>Billing email</span>
        <Input />
      </Part>
    ),
  },
]

/**
 * Runs in every style. With upstream's props only, Label renders as
 * upstream's: the same element with the same class and attributes, and the
 * same computed style and box for it and what sits around it.
 */
export const LabelMatchesUpstream: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {upstreamCases.map(({ name, render }, index) => (
        <div
          key={name}
          className="grid grid-cols-[12rem_12rem] items-start gap-2"
        >
          <div data-testid={`ours-${index}`} className="grid gap-2">
            {render(Label, `ours-${index}-control`)}
          </div>
          <div data-testid={`upstream-${index}`} className="grid gap-2">
            {render(UpstreamLabel, `upstream-${index}-control`)}
          </div>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, { name }] of upstreamCases.entries()) {
      const ours = canvas.getByTestId(`ours-${index}`)
      const theirs = canvas.getByTestId(`upstream-${index}`)
      const label = ours.querySelector("label")!
      const upstream = theirs.querySelector("label")!
      await expect(label.className, name).toBe(upstream.className)
      await expect(new Set(label.getAttributeNames()), name).toEqual(
        new Set(upstream.getAttributeNames())
      )
      await expect(label.getAttribute("for") ?? "", name).toBe(
        (upstream.getAttribute("for") ?? "").replace("upstream", "ours")
      )
      await expectSameSnapshot(snapshot(ours), snapshot(theirs))
    }
  },
}

// Every label pairs with a control of the same state: a dimmed label is only
// right next to a disabled control.
export const Matrix: Story = {
  render: () => (
    <div className="grid max-w-xs gap-4">
      <div className="grid gap-2">
        <Label htmlFor="matrix-name">Workspace name</Label>
        <Input id="matrix-name" />
      </div>
      <div className="grid gap-2">
        <Label disabled htmlFor="matrix-archived">
          Archived workspace
        </Label>
        <Input id="matrix-archived" disabled defaultValue="Acme" />
      </div>
      <Label render={<label className="grid gap-2" />}>
        <span>Billing email</span>
        <Input />
      </Label>
      <Label disabled render={<label className="grid gap-2" />}>
        <span>Archived billing email</span>
        <Input disabled />
      </Label>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)
