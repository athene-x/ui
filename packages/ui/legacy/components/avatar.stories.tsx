import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn, waitFor } from "storybook/test"

import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@athene-x/ui/components/avatar"

const meta = {
  title: "Components/Avatar",
  component: Avatar,
} satisfies Meta<typeof Avatar>

export default meta
type Story = StoryObj<typeof meta>

const picture =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20'%3E%3Crect width='20' height='20' fill='teal'/%3E%3C/svg%3E"

export const Image: Story = {
  render: () => (
    <Avatar label="Jane Cooper">
      <AvatarImage src={picture} keepMounted />
      <AvatarFallback>JC</AvatarFallback>
    </Avatar>
  ),
  play: async ({ canvas }) => {
    const avatar = canvas.getByRole("img", { name: "Jane Cooper" })
    const image = avatar.querySelector("img")!
    await waitFor(() => expect(image.naturalWidth).toBe(20))
    await waitFor(() => expect(canvas.queryByText("JC")).toBeNull())
    await expect(getComputedStyle(image).objectFit).toBe("cover")
  },
}

const onStatus = fn()

export const BrokenImage: Story = {
  beforeEach: () => onStatus.mockClear(),
  render: () => (
    <Avatar label="Jane Cooper, pending">
      <AvatarImage
        src="data:image/png,invalid"
        onLoadingStatusChange={onStatus}
      />
      <AvatarFallback>JC</AvatarFallback>
      <AvatarBadge variant="warning" />
    </Avatar>
  ),
  play: async ({ canvas }) => {
    const avatar = canvas.getByRole("img", { name: "Jane Cooper, pending" })
    await waitFor(() => expect(onStatus).toHaveBeenCalledWith("error"))
    await expect(canvas.getByText("JC")).toBeVisible()
    await expect(
      avatar.querySelector("[data-slot=avatar-badge]")
    ).toHaveAttribute("aria-hidden", "true")
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Avatar key={size} size={size} decorative>
          <AvatarFallback>PC</AvatarFallback>
        </Avatar>
      ))}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole("img")).toBeNull()
    const avatars = [...canvasElement.querySelectorAll("[data-slot=avatar]")]
    await expect(
      avatars.map((avatar) => avatar.getBoundingClientRect().width)
    ).toEqual([28, 36, 44])
    for (const avatar of avatars) {
      await expect(avatar).toHaveAttribute("aria-hidden", "true")
    }
  },
}

export const Group: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div data-theme="bold" className="bg-background p-2">
      <AvatarGroup label="ทีมบริการลูกค้า">
        <Avatar label="ปิยะ">
          <AvatarFallback>ป</AvatarFallback>
        </Avatar>
        <Avatar label="ดาว">
          <AvatarFallback>ด</AvatarFallback>
        </Avatar>
        <AvatarGroupCount>
          <span aria-hidden="true">+2</span>
          <span className="sr-only">สมาชิกอีก 2 คน</span>
        </AvatarGroupCount>
      </AvatarGroup>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const group = canvas.getByRole("group", { name: "ทีมบริการลูกค้า" })
    const first = canvas.getByRole("img", { name: "ปิยะ" })
    const second = canvas.getByRole("img", { name: "ดาว" })
    await expect(getComputedStyle(first, "::after").borderTopWidth).toBe("2px")
    await expect(
      first.getBoundingClientRect().right - second.getBoundingClientRect().left
    ).toBe(8)
    await expect(group).toHaveTextContent("สมาชิกอีก 2 คน")
  },
}

export const DecorativeBesideName: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <span className="inline-flex items-center gap-2">
        <Avatar label="Jane Cooper" decorative>
          <AvatarFallback>JC</AvatarFallback>
        </Avatar>
        Jane Cooper
      </span>
      <AvatarGroup>
        <Avatar label="Wade Warren">
          <AvatarFallback>WW</AvatarFallback>
        </Avatar>
        <AvatarGroupCount size="lg">
          <span aria-hidden="true">+3</span>
          <span className="sr-only">3 more members</span>
        </AvatarGroupCount>
      </AvatarGroup>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    // `decorative` wins over `label`, so the name isn't announced twice.
    const decorative = canvasElement.querySelector("[data-slot=avatar]")!
    await expect(decorative).toHaveAttribute("aria-hidden", "true")
    await expect(decorative).not.toHaveAttribute("role")
    await expect(decorative).not.toHaveAttribute("aria-label")
    await expect(canvas.getAllByRole("img")).toHaveLength(1)

    // An unlabelled group is not exposed as a group.
    await expect(canvas.queryByRole("group")).toBeNull()
    const count = canvasElement.querySelector("[data-slot=avatar-group-count]")!
    await expect(count.getBoundingClientRect().width).toBe(44)
    await expect(count).toHaveTextContent("3 more members")
  },
}
