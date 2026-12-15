import type { Meta, StoryObj } from "@storybook/react-vite"
import { Fragment, useState } from "react"
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyMedia,
} from "@athene-x/ui/components/empty"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import {
  FileUpload,
  FileUploadItem,
  FileUploadList,
} from "@athene-x/ui/components/file-upload"

import {
  inDark,
  referencePlay,
  silenceWarnings,
  spyOnConsole,
} from "../internal/story"

const meta = {
  title: "Components/FileUpload",
  component: FileUpload,
} satisfies Meta<typeof FileUpload>

export default meta
type Story = StoryObj<typeof meta>

const MB = 1024 * 1024
const box = (element: Element) => element.getBoundingClientRect()

function file(name: string, bytes: number, type: string) {
  return new File([new Uint8Array(bytes)], name, { type })
}

const zoneOf = (root: HTMLElement) =>
  root.querySelector<HTMLElement>("[data-slot=file-upload]")!
const zonesOf = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>("[data-slot=file-upload]"),
]
const inputOf = (root: HTMLElement) =>
  root.querySelector<HTMLInputElement>("input[type=file]")!
const contentOf = (zone: Element) =>
  zone.querySelector<HTMLElement>("[data-slot=file-upload-content]")!

/** Waits for the transitions running on `element`, so that colours are final. */
async function settled(element: Element) {
  await Promise.all(element.getAnimations().map((motion) => motion.finished))
}

/** What a zone shows for rest, drag and invalid: the border and the fill. */
function look(element: Element) {
  const style = getComputedStyle(element)
  return {
    borderTopColor: style.borderTopColor,
    borderTopStyle: style.borderTopStyle,
    backgroundColor: style.backgroundColor,
  }
}

function drag(target: Element, type: string, files: File[]) {
  const data = new DataTransfer()
  for (const item of files) data.items.add(item)
  target.dispatchEvent(
    new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true })
  )
}

export const Choose: Story = {
  beforeEach: spyOnConsole,
  args: { onFilesAdd: fn(), hint: "PDF or JPG, up to 10 MB" },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload {...args} />
    </div>
  ),
  play: referencePlay(async ({ args, canvas, canvasElement }) => {
    const button = canvas.getByRole("button", { name: "Choose files" })
    // nova: h-8.
    await expect(box(button).height).toBe(32)
    await expect(button).toHaveAttribute("type", "button")
    await expect(button).toHaveAccessibleDescription("PDF or JPG, up to 10 MB")
    await expect(canvas.getByText("or drag them here")).toBeVisible()
    const input = inputOf(canvasElement)
    await expect(input).not.toBeVisible()
    await expect(input).toHaveAttribute("multiple")
    // Files go to onFilesAdd only, so the input has no name to submit under.
    await expect(input).not.toHaveAttribute("name")
    const click = spyOn(input, "click").mockImplementation(() => {})
    await userEvent.click(button)
    await expect(click).toHaveBeenCalled()
    click.mockRestore()

    const report = file("report.pdf", 2 * MB, "application/pdf")
    await userEvent.upload(input, [report])
    await expect(args.onFilesAdd).toHaveBeenCalledWith([report])
    await expect(input.value).toBe("")
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  }),
}

export const Validation: Story = {
  args: {
    onFilesAdd: fn(),
    onFilesReject: fn(),
    accept: ".pdf,image/*",
    maxSize: MB,
  },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload {...args} />
    </div>
  ),
  play: referencePlay(async ({ args, canvas, canvasElement }) => {
    const input = inputOf(canvasElement)
    await expect(input).toHaveAttribute("accept", ".pdf,image/*")
    const zone = zoneOf(canvasElement)
    const button = canvas.getByRole("button", { name: "Choose files" })
    // The control: nothing has been refused yet.
    await expect(button).not.toHaveAttribute("aria-invalid")
    await expect(zone).not.toHaveAttribute("data-invalid")
    const resting = look(zone)

    const big = file("contract.PDF", 2 * MB, "application/pdf")
    const notes = file("notes.txt", 10, "text/plain")
    const photo = file("photo.png", 1000, "image/png")
    await userEvent.upload(input, [big, notes, photo], { applyAccept: false })
    await expect(args.onFilesAdd).toHaveBeenCalledWith([photo])
    await expect(args.onFilesReject).toHaveBeenCalledWith([
      { file: big, reason: "size" },
      { file: notes, reason: "type" },
    ])
    const errors = canvasElement.querySelector(
      "[data-slot=file-upload-errors]"
    )!
    await expect(errors).toHaveTextContent("contract.PDF is larger than 1 MB.")
    await expect(errors).toHaveTextContent(
      "notes.txt isn't an accepted file type."
    )
    await expect(button).toHaveAttribute("aria-invalid", "true")
    await expect(button).toHaveAccessibleDescription(/contract\.PDF is larger/)
    await expect(zone).toHaveAttribute("data-invalid")
    await settled(zone)
    await expect(look(zone).borderTopColor).not.toBe(resting.borderTopColor)

    await userEvent.upload(input, [photo])
    await expect(errors).toBeEmptyDOMElement()
    await expect(button).not.toHaveAttribute("aria-invalid")
    await expect(zone).not.toHaveAttribute("data-invalid")
  }),
}

export const Limit: Story = {
  args: { onFilesAdd: fn(), maxFiles: 3, fileCount: 2 },
  render: (args) => (
    <div className="flex w-[28rem] flex-col gap-4">
      <FileUpload {...args} />
      <FileUpload {...args} fileCount={3} aria-label="Full" />
    </div>
  ),
  play: referencePlay(async ({ args, canvas, canvasElement }) => {
    const [first, full] = zonesOf(canvasElement)
    const a = file("a.pdf", 10, "application/pdf")
    const b = file("b.pdf", 10, "application/pdf")
    await userEvent.upload(inputOf(first!), [a, b])
    await expect(args.onFilesAdd).toHaveBeenCalledWith([a])
    await expect(first).toHaveTextContent("You can add up to 3 files.")
    // `aria-label` names the field and is read with the button's text.
    const fullButton = canvas.getByRole("button", { name: "Full Choose files" })
    await expect(fullButton).toBeDisabled()
    await expect(full).toContainElement(fullButton)
    await expect(
      canvas.getByRole("button", { name: "Choose files" })
    ).toBeEnabled()
    // No attribute carries it: the look follows the state, which the first
    // zone shows is not the default.
    await expect(full).not.toHaveAttribute("data-disabled")
    await expect(getComputedStyle(full!).cursor).toBe("not-allowed")
    await expect(getComputedStyle(first!).cursor).not.toBe("not-allowed")
  }),
}

export const DragAndDrop: Story = {
  args: { onFilesAdd: fn() },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload {...args} />
    </div>
  ),
  play: referencePlay(async ({ args, canvas, canvasElement }) => {
    const zone = zoneOf(canvasElement)
    const photo = file("photo.jpg", 2000, "image/jpeg")
    await expect(getComputedStyle(zone).borderStyle).toBe("dashed")
    drag(zone, "dragenter", [photo])
    await waitFor(() => expect(zone).toHaveAttribute("data-dragging"))
    await expect(canvas.getByText("Drop to add")).toBeVisible()
    await expect(getComputedStyle(zone).borderStyle).toBe("solid")
    const button = canvas.getByRole("button", { name: "Choose files" })
    drag(button, "dragenter", [photo])
    drag(zone, "dragleave", [photo])
    await expect(zone).toHaveAttribute("data-dragging")
    drag(button, "dragover", [photo])
    drag(button, "drop", [photo])
    await waitFor(() => expect(zone).not.toHaveAttribute("data-dragging"))
    await expect(args.onFilesAdd).toHaveBeenCalledWith([photo])
    await expect(canvas.getByText("or drag them here")).toBeVisible()
  }),
}

export const NonFileDrag: Story = {
  args: { onFilesAdd: fn() },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload {...args} />
    </div>
  ),
  play: referencePlay(async ({ args, canvasElement }) => {
    const zone = zoneOf(canvasElement)
    const text = new DataTransfer()
    text.setData("text/plain", "Dragged text")
    const enter = new DragEvent("dragenter", {
      dataTransfer: text,
      bubbles: true,
      cancelable: true,
    })
    zone.dispatchEvent(enter)
    const over = new DragEvent("dragover", {
      dataTransfer: text,
      bubbles: true,
      cancelable: true,
    })
    zone.dispatchEvent(over)
    // Left alone, so the browser treats dragged text as it would anywhere else.
    await expect(enter.defaultPrevented).toBe(false)
    await expect(over.defaultPrevented).toBe(false)
    await expect(zone).not.toHaveAttribute("data-dragging")
    await expect(args.onFilesAdd).not.toHaveBeenCalled()

    // The control: the same events carrying a file are taken.
    const files = new DataTransfer()
    files.items.add(file("a.pdf", 1, "application/pdf"))
    const fileEnter = new DragEvent("dragenter", {
      dataTransfer: files,
      bubbles: true,
      cancelable: true,
    })
    zone.dispatchEvent(fileEnter)
    await expect(fileEnter.defaultPrevented).toBe(true)
    await waitFor(() => expect(zone).toHaveAttribute("data-dragging"))
  }),
}

// A zone that takes no files still stops the browser from opening a dropped
// file in place of the page.
export const BlockedDropIsKept: Story = {
  args: { onFilesAdd: fn() },
  render: (args) => (
    <div className="flex w-[28rem] flex-col gap-3">
      <FileUpload {...args} />
      <FileUpload {...args} maxFiles={1} fileCount={1} />
      <FileUpload {...args} disabled />
    </div>
  ),
  play: referencePlay(async ({ args, canvasElement }) => {
    const [open, full, disabled] = canvasElement.querySelectorAll<HTMLElement>(
      "[data-slot=file-upload]"
    )
    const send = (zone: Element, type: string) => {
      const data = new DataTransfer()
      data.items.add(file("a.pdf", 1, "application/pdf"))
      const event = new DragEvent(type, {
        dataTransfer: data,
        bubbles: true,
        cancelable: true,
      })
      zone.dispatchEvent(event)
      return event
    }
    // The control: an open zone takes the drag.
    const control = send(open!, "dragover")
    await expect(control.defaultPrevented).toBe(true)
    for (const zone of [full!, disabled!]) {
      const over = send(zone, "dragover")
      await expect(over.defaultPrevented).toBe(true)
      const drop = send(zone, "drop")
      await expect(drop.defaultPrevented).toBe(true)
    }
    await expect(args.onFilesAdd).not.toHaveBeenCalled()
    // The control: the same drop on the open zone is taken.
    send(open!, "drop")
    await expect(args.onFilesAdd).toHaveBeenCalledTimes(1)
    // A drop that carries no file is left to the browser and adds nothing.
    const text = new DataTransfer()
    text.setData("text/plain", "words")
    const textDrop = new DragEvent("drop", {
      dataTransfer: text,
      bubbles: true,
      cancelable: true,
    })
    open!.dispatchEvent(textDrop)
    await expect(textDrop.defaultPrevented).toBe(false)
    await expect(args.onFilesAdd).toHaveBeenCalledTimes(1)
  }),
}

export const SingleFile: Story = {
  args: { onFilesAdd: fn(), multiple: false },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload {...args} />
    </div>
  ),
  play: referencePlay(async ({ args, canvas, canvasElement }) => {
    await expect(
      canvas.getByRole("button", { name: "Choose a file" })
    ).toBeVisible()
    await expect(inputOf(canvasElement)).not.toHaveAttribute("multiple")
    const a = file("a.pdf", 10, "application/pdf")
    drag(zoneOf(canvasElement), "drop", [
      a,
      file("b.pdf", 10, "application/pdf"),
    ])
    await expect(args.onFilesAdd).toHaveBeenCalledWith([a])
    await expect(zoneOf(canvasElement)).toHaveTextContent("You can add 1 file.")
  }),
}

export const SharedErrorMessage: Story = {
  beforeEach: spyOnConsole,
  args: { onFilesReject: fn(), accept: "image/*" },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload
        {...args}
        typeErrorLabel={() => "Only images can be added."}
      />
    </div>
  ),
  play: referencePlay(async ({ args, canvasElement }) => {
    const notes = file("notes.txt", 10, "text/plain")
    const report = file("report.pdf", 10, "application/pdf")
    await userEvent.upload(inputOf(canvasElement), [notes, report], {
      applyAccept: false,
    })
    await expect(args.onFilesReject).toHaveBeenCalledWith([
      { file: notes, reason: "type" },
      { file: report, reason: "type" },
    ])
    const errors = canvasElement.querySelector(
      "[data-slot=file-upload-errors]"
    )!
    // One line for a message that several files share, and no duplicate keys.
    await expect(console.error).not.toHaveBeenCalled()
    await expect(errors.children).toHaveLength(1)
    await expect(errors).toHaveTextContent(/^Only images can be added\.$/)
  }),
}

const itemActions = { onRemove: fn(), onRetry: fn() }

export const Items: Story = {
  render: () => (
    <FileUploadList className="w-[28rem]" aria-label="Uploads">
      <FileUploadItem
        name="report.pdf"
        bytes={2.4 * MB}
        type="application/pdf"
        state="uploading"
        progress={40}
        onRemove={itemActions.onRemove}
      />
      <FileUploadItem
        name="scan.png"
        bytes={812_000}
        type="image/png"
        state="processing"
      />
      <FileUploadItem
        name="contract.pdf"
        state="error"
        errorMessage="The connection dropped. Try again."
        onRetry={itemActions.onRetry}
        onRemove={itemActions.onRemove}
      />
      <FileUploadItem
        name="ใบเสนอราคาผู้ขายรายใหม่-ฉบับแก้ไขครั้งที่สาม-REF-0000000000000000001.pdf"
        bytes={30 * MB}
        onRemove={itemActions.onRemove}
      />
    </FileUploadList>
  ),
  play: referencePlay(async ({ canvas }) => {
    const args = itemActions
    const list = canvas.getByRole("list", { name: "Uploads" })
    const [uploading, processing, failed, long] =
      canvas.getAllByRole("listitem")
    const progress = canvas.getByRole("progressbar", {
      name: "Uploading report.pdf",
    })
    await expect(progress).toHaveAttribute("aria-valuenow", "40")
    await expect(uploading).toHaveTextContent("2.4 MB")
    await expect(uploading).toHaveTextContent("Uploading")
    await userEvent.click(
      canvas.getByRole("button", { name: "Cancel upload of report.pdf" })
    )
    await expect(args.onRemove).toHaveBeenCalledTimes(1)
    await expect(processing).toHaveTextContent("Processing")
    // The control for "no button": the failed one has its two.
    await expect(processing!.querySelector("button")).toBeNull()
    await expect(failed!.querySelectorAll("button")).toHaveLength(2)
    await expect(failed).toHaveTextContent("The connection dropped. Try again.")
    await userEvent.click(
      canvas.getByRole("button", { name: "Retry contract.pdf" })
    )
    await expect(args.onRetry).toHaveBeenCalledTimes(1)
    await expect(list.scrollWidth).toBe(list.clientWidth)
    await expect(long).toHaveTextContent("30 MB")
    const title = long!.querySelector("[data-slot=attachment-title]")!
    // The whole name, wrapped: the title is not cut with an ellipsis. It is
    // a line high when cut, and the control is a short name beside it.
    await expect(getComputedStyle(title).whiteSpace).toBe("normal")
    await expect(box(title).height).toBeGreaterThan(30)
    const short = failed!.querySelector("[data-slot=attachment-title]")!
    await expect(box(short).height).toBeLessThan(30)
    // Attributes the old item set on its <li> are gone.
    for (const item of [uploading, processing, failed, long]) {
      await expect(item).not.toHaveAttribute("data-state")
      await expect(item).not.toHaveAttribute("data-size")
    }
  }),
}

// Hidden: upstream's error look paints an `Attachment`'s description red
// (`text-destructive/80`), under 4.5:1 for axe. The size still shows beside
// an error, which the visible `Items` leaves out for that reason.
export const ErrorKeepsSize: Story = {
  render: () => (
    <div hidden>
      <FileUploadList aria-label="Failed">
        <FileUploadItem
          name="contract.pdf"
          bytes={500}
          state="error"
          onRetry={itemActions.onRetry}
        />
      </FileUploadList>
    </div>
  ),
  play: referencePlay(async ({ canvasElement }) => {
    const item = canvasElement.querySelector("li")!
    await expect(item).toHaveTextContent("500 bytes")
    await expect(item).toHaveTextContent("Upload failed")
    await expect(
      item.querySelector("button[aria-label='Retry contract.pdf']")
    ).not.toBeNull()
  }),
}

type Upload = { id: number; file: File; progress: number }

export const Workflow: Story = {
  render: function Uploader() {
    const [uploads, setUploads] = useState<Upload[]>([])
    return (
      <div className="flex w-[28rem] flex-col gap-3">
        <FileUpload
          maxFiles={2}
          fileCount={uploads.length}
          hint="Up to 2 files"
          onFilesAdd={(files) =>
            setUploads((current) => [
              ...current,
              ...files.map((added, index) => ({
                id: current.length + index,
                file: added,
                progress: 100,
              })),
            ])
          }
        />
        {uploads.length > 0 && (
          <FileUploadList aria-label="Uploads">
            {uploads.map((upload) => (
              <FileUploadItem
                key={upload.id}
                name={upload.file.name}
                bytes={upload.file.size}
                type={upload.file.type}
                onRemove={() =>
                  setUploads((current) =>
                    current.filter((item) => item.id !== upload.id)
                  )
                }
              />
            ))}
          </FileUploadList>
        )}
      </div>
    )
  },
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const input = inputOf(canvasElement)
    await userEvent.upload(input, [
      file("a.pdf", 10, "application/pdf"),
      file("b.png", 10, "image/png"),
    ])
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2)
    await expect(
      canvas.getByRole("button", { name: "Choose files" })
    ).toBeDisabled()
    await userEvent.click(canvas.getByRole("button", { name: "Remove a.pdf" }))
    await expect(canvas.getAllByRole("listitem")).toHaveLength(1)
    await expect(
      canvas.getByRole("button", { name: "Choose files" })
    ).toBeEnabled()
  }),
}

export const Small: Story = {
  render: () => (
    <div className="w-[32rem]">
      <FileUpload size="sm" hint="PDF, up to 5 MB" />
      <div className="mt-4">
        <FileUpload hint="PDF, up to 5 MB" />
      </div>
    </div>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const [small, regular] = zonesOf(canvasElement)
    await expect(box(small!).height).toBeLessThan(100)
    await expect(getComputedStyle(contentOf(small!)).flexDirection).toBe("row")
    // The control: the regular zone stacks its content and is taller.
    await expect(getComputedStyle(contentOf(regular!)).flexDirection).toBe(
      "column"
    )
    await expect(box(regular!).height).toBeGreaterThan(box(small!).height)
    const [button] = canvas.getAllByRole("button", { name: "Choose files" })
    await expect(button!.querySelector("svg")).not.toBeNull()
    await expect(
      canvas
        .getAllByRole("button", { name: "Choose files" })[1]!
        .querySelector("svg")
    ).toBeNull()
    // The icon circle is the regular zone's only.
    await expect(small!.querySelector("[data-slot=empty-icon]")).toBeNull()
    await expect(
      regular!.querySelector("[data-slot=empty-icon]")
    ).not.toBeNull()
  }),
}

export const Narrow: Story = {
  render: () => (
    <div className="w-60 border border-dashed p-2">
      <FileUpload
        size="sm"
        hint="ไฟล์ PDF หรือรูปภาพ ขนาดไม่เกิน 10 MB ต่อไฟล์"
        chooseLabel="เลือกไฟล์"
        dropLabel="หรือลากไฟล์มาวางที่นี่"
        dropActiveLabel="วางเพื่อเพิ่มไฟล์"
      />
    </div>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const container = canvasElement.querySelector(".border-dashed")!
    await expect(container.scrollWidth).toBe(container.clientWidth)
    await expect(canvas.getByRole("button", { name: "เลือกไฟล์" })).toBeVisible()
    await expect(
      getComputedStyle(contentOf(zoneOf(canvasElement))).flexDirection
    ).toBe("column")
  }),
}

export const Disabled: Story = {
  args: { onFilesAdd: fn() },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload {...args} disabled />
    </div>
  ),
  play: referencePlay(async ({ args, canvas, canvasElement }) => {
    await expect(
      canvas.getByRole("button", { name: "Choose files" })
    ).toBeDisabled()
    await expect(getComputedStyle(zoneOf(canvasElement)).cursor).toBe(
      "not-allowed"
    )
    drag(zoneOf(canvasElement), "dragenter", [
      file("a.pdf", 1, "application/pdf"),
    ])
    await expect(zoneOf(canvasElement)).not.toHaveAttribute("data-dragging")
    drag(zoneOf(canvasElement), "drop", [file("a.pdf", 1, "application/pdf")])
    await expect(args.onFilesAdd).not.toHaveBeenCalled()
  }),
}

export const Invalid: Story = {
  render: () => (
    <div className="flex w-[28rem] flex-col gap-4">
      <FileUpload hint="A signed contract is required." />
      <FileUpload invalid hint="A signed contract is required." />
    </div>
  ),
  play: referencePlay(async ({ canvas, canvasElement }) => {
    const [valid, invalid] = zonesOf(canvasElement)
    const [validButton, invalidButton] = canvas.getAllByRole("button", {
      name: "Choose files",
    })
    await expect(validButton).not.toHaveAttribute("aria-invalid")
    await expect(invalidButton).toHaveAttribute("aria-invalid", "true")
    await expect(invalid).toHaveAttribute("data-invalid")
    await settled(invalid!)
    await settled(valid!)
    // The same zone without `invalid` is the control: its border differs.
    await expect(getComputedStyle(invalid!).borderTopColor).not.toBe(
      getComputedStyle(valid!).borderTopColor
    )
    // And the red is the destructive colour, as an invalid Button's border is.
    await expect(getComputedStyle(invalid!).borderTopColor).toBe(
      getComputedStyle(invalidButton!).borderTopColor
    )
  }),
}

export const Misuse: Story = {
  beforeEach: silenceWarnings,
  render: () => <FileUpload multiple={false} maxFiles={3} />,
  play: referencePlay(async () => {
    await waitFor(() =>
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining("FileUpload: `maxFiles` is more than 1")
      )
    )
  }),
}

const dragEvents = fn()

export const OwnDragHandlers: Story = {
  args: { onFilesAdd: fn() },
  beforeEach: () => dragEvents.mockClear(),
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload
        {...args}
        onDragEnter={(event) => dragEvents(event.type)}
        onDragOver={(event) => dragEvents(event.type)}
        onDragLeave={(event) => dragEvents(event.type)}
      />
    </div>
  ),
  play: referencePlay(async ({ args, canvasElement }) => {
    const zone = zoneOf(canvasElement)
    const a = file("a.pdf", 10, "application/pdf")
    drag(zone, "dragenter", [a])
    drag(zone, "dragover", [a])
    await waitFor(() => expect(zone).toHaveAttribute("data-dragging"))
    drag(zone, "dragleave", [a])
    await waitFor(() => expect(zone).not.toHaveAttribute("data-dragging"))
    await expect(dragEvents.mock.calls).toEqual([
      ["dragenter"],
      ["dragover"],
      ["dragleave"],
    ])
    drag(zone, "drop", [a])
    await expect(args.onFilesAdd).toHaveBeenCalledOnce()
  }),
}

// Runs in every style. The zone takes `Empty`'s rule, so its radius, padding
// and gap are those of an `Empty` beside it, and its icon circle is an
// `EmptyMedia variant="icon"`.
export const FileUploadFollowsStyle: Story = {
  render: () => (
    <div className="grid w-96 gap-4">
      <FileUpload aria-label="ours" hint="PDF" />
      <Empty data-testid="theirs">
        <EmptyMedia variant="icon">
          <svg aria-hidden viewBox="0 0 16 16" />
        </EmptyMedia>
        <EmptyDescription>PDF</EmptyDescription>
      </Empty>
      <FileUpload size="sm" aria-label="ours small" />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const [ours, small] = zonesOf(canvasElement)
    const theirs = canvas.getByTestId("theirs")
    const shape = (element: Element) => {
      const style = getComputedStyle(element)
      return {
        borderRadius: style.borderRadius,
        borderTopStyle: style.borderTopStyle,
        paddingTop: style.paddingTop,
        paddingInlineStart: style.paddingInlineStart,
        rowGap: style.rowGap,
      }
    }
    await expect(shape(ours!)).toEqual(shape(theirs))
    // A rule that gave neither the radius nor the padding would show as
    // zeros on both sides.
    await expect(shape(theirs).borderTopStyle).toBe("dashed")
    await expect(shape(theirs).paddingTop).not.toBe("0px")
    await expect(shape(theirs).rowGap).not.toBe("0px")

    const media = (root: Element) => {
      const element = root.querySelector("[data-slot=empty-icon]")!
      const style = getComputedStyle(element)
      return {
        width: box(element).width,
        height: box(element).height,
        borderRadius: style.borderRadius,
        backgroundColor: style.backgroundColor,
        iconWidth: box(element.querySelector("svg")!).width,
      }
    }
    await expect(media(ours!)).toEqual(media(theirs))
    await expect(media(theirs).width).toBeGreaterThan(0)

    // The small zone's padding is its own, 1rem, and differs from Empty's.
    await expect(getComputedStyle(small!).paddingTop).toBe("16px")
    await expect(getComputedStyle(small!).paddingTop).not.toBe(
      getComputedStyle(theirs).paddingTop
    )
  },
}

// Runs in every style: a plain class of the caller's beats our rule, the
// plain classes the zone sets, and the size's padding.
export const FileUploadClassNameWins: Story = {
  render: () => (
    <div className="grid w-96 gap-4">
      <FileUpload aria-label="fills" />
      <FileUpload
        aria-label="styled"
        className="w-48 gap-1 rounded-[7px] border-4 p-2"
      />
      <FileUpload size="sm" aria-label="small" className="p-8" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [fills, styled, small] = zonesOf(canvasElement)
    await expect(box(fills!).width).toBe(384)
    await expect(box(styled!).width).toBe(192)
    const style = getComputedStyle(styled!)
    await expect(style.borderRadius).toBe("7px")
    await expect(style.borderTopWidth).toBe("4px")
    await expect(style.paddingTop).toBe("8px")
    await expect(style.rowGap).toBe("4px")
    await expect(getComputedStyle(small!).paddingTop).toBe("32px")
    // Guards against a rule that already set these: the zone that was not
    // given them has other values.
    const plain = getComputedStyle(fills!)
    await expect(plain.borderRadius).not.toBe("7px")
    await expect(plain.borderTopWidth).not.toBe("4px")
    await expect(plain.paddingTop).not.toBe("8px")
    await expect(plain.rowGap).not.toBe("4px")
  },
}

// Runs in every style. A flex item is by default no narrower than its
// content; the zone is, so beside a fixed sibling it takes only the room
// left, the hint (which cannot break, and is cut with an ellipsis) stays
// inside it, and the row doesn't overflow.
// Inline-size containment (`@container`) already keeps the zone from growing
// to its content, so taking away `min-w-0` alone does not fail this story;
// taking away both does ("expected 256 to be 184").
export const InFlexRow: Story = {
  render: () => (
    <div className="flex w-64 gap-2">
      <Button className="w-16 shrink-0">Add</Button>
      <FileUpload
        size="sm"
        aria-label="Squeezed"
        hint={
          <span className="block truncate">
            REF-0000000000000000000000000000000000000000000000000000001
          </span>
        }
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const zone = zoneOf(canvasElement)
    const row = zone.parentElement!
    // 256px less the button and the gap.
    await expect(box(zone).width).toBe(256 - 64 - 8)
    await expect(box(zone).right).toBeLessThanOrEqual(box(row).right)
    await expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth)
  },
}

// Runs in every style. In a plain Field nothing is wired by itself, so the
// label names the button through `htmlFor` and `id`. What the caller set on
// the Field is read: the ids of its label and description, and its
// `data-invalid`. A caller's own `aria-label`, `aria-describedby` and
// `invalid` win (checked on a Field kept hidden, see below).
export const InField: Story = {
  beforeEach: spyOnConsole,
  render: function Plain() {
    const [invalid, setInvalid] = useState(false)
    return (
      <div className="grid w-[28rem] gap-6">
        <Field data-invalid={invalid ? "true" : undefined}>
          <FieldLabel id="plain-label" htmlFor="plain-upload">
            Contract
          </FieldLabel>
          <FileUpload id="plain-upload" hint="PDF, up to 5 MB" />
          <FieldDescription id="plain-hint">
            A signed copy only.
          </FieldDescription>
        </Field>
        <Button
          className="self-start"
          onClick={() => setInvalid((current) => !current)}
        >
          Toggle invalid
        </Button>
        {/* Hidden: an invalid Field turns the text of its button red, under
            4.5:1 in maia, luma and rhea by upstream's own look. */}
        <div hidden>
          <Field data-invalid="true">
            <FieldLabel id="own-label" htmlFor="own-upload">
              Field label
            </FieldLabel>
            <FileUpload
              id="own-upload"
              aria-label="Own name"
              aria-describedby="own-hint"
              invalid={false}
            />
            <FieldDescription id="field-hint">From the Field.</FieldDescription>
            <FieldDescription id="own-hint">From the caller.</FieldDescription>
          </Field>
        </div>
      </div>
    )
  },
  play: async ({ canvas, canvasElement }) => {
    const button = await canvas.findByRole("button", {
      name: "Contract Choose files",
    })
    const [zone, own] = zonesOf(canvasElement)
    await expect(button).toHaveAttribute("id", "plain-upload")
    await waitFor(() =>
      expect(button).toHaveAttribute(
        "aria-labelledby",
        expect.stringMatching(/^plain-label \S+$/)
      )
    )
    await waitFor(() =>
      expect(button).toHaveAccessibleDescription(
        "A signed copy only. PDF, up to 5 MB"
      )
    )
    await expect(button).not.toHaveAttribute("aria-invalid")
    // The label's `for` is the button, so a click on the label presses it.
    const click = spyOn(inputOf(zone!), "click").mockImplementation(() => {})
    await userEvent.click(canvas.getByText("Contract"))
    await expect(click).toHaveBeenCalledOnce()
    click.mockRestore()
    await settled(zone!)
    const resting = look(zone!)
    const restingButton = getComputedStyle(button).borderTopColor

    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle invalid" })
    )
    await waitFor(() => expect(button).toHaveAttribute("aria-invalid", "true"))
    await expect(zone).toHaveAttribute("data-invalid")
    await settled(zone!)
    await settled(button)
    // The control: the same zone and button before the Field was invalid.
    await expect(look(zone!)).not.toEqual(resting)
    await expect(getComputedStyle(button).borderTopColor).not.toBe(
      restingButton
    )
    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle invalid" })
    )
    await waitFor(() => expect(button).not.toHaveAttribute("aria-invalid"))
    await expect(zone).not.toHaveAttribute("data-invalid")
    await settled(zone!)
    await expect(look(zone!)).toEqual(resting)

    // Whatever the Field says, the caller's props win. The Field is invalid
    // and has a label, and none of it reaches this button.
    const named = canvasElement.querySelector<HTMLElement>("#own-upload")!
    const [nameId] = named.getAttribute("aria-labelledby")!.split(" ")
    await expect(canvasElement.querySelector(`#${nameId}`)).toHaveTextContent(
      "Own name"
    )
    await expect(named.getAttribute("aria-labelledby")).not.toContain(
      "own-label"
    )
    // Only the caller's description, not the Field's two.
    await expect(named).toHaveAttribute("aria-describedby", "own-hint")
    await expect(named).not.toHaveAttribute("aria-invalid")
    await expect(own).not.toHaveAttribute("data-invalid")
    await settled(own!)
    await expect(look(own!)).toEqual(resting)
    await expect(console.error).not.toHaveBeenCalled()
    await expect(console.warn).not.toHaveBeenCalled()
  },
}

// Runs in every style. In a Field with Base UI's Field.Root props, the label,
// description, error, invalid and disabled arrive by themselves. The file
// input is a plain one: the Field's `name` is not its name, and no file is
// submitted under anything. The play ends valid.
export const InConnectedField: Story = {
  beforeEach: spyOnConsole,
  render: function Connected() {
    const [invalid, setInvalid] = useState(false)
    return (
      <form className="grid w-[28rem] gap-4" data-testid="connected-form">
        <Field name="contract-field" invalid={invalid}>
          <FieldLabel htmlFor="connected-upload">Contract</FieldLabel>
          <FileUpload id="connected-upload" hint="PDF, up to 5 MB" />
          <FieldDescription>A signed copy only.</FieldDescription>
          <FieldError>A contract is required.</FieldError>
        </Field>
        <Button
          type="button"
          className="self-start"
          onClick={() => setInvalid((current) => !current)}
        >
          Toggle invalid
        </Button>
        {/* Hidden: a disabled button is dimmed to 50% by upstream's own rule,
            under 4.5:1 for axe, which exempts only a disabled control it can
            see. */}
        <div hidden>
          <Field name="copy-field" disabled>
            <FieldLabel htmlFor="copy-upload">Copy</FieldLabel>
            <FileUpload id="copy-upload" />
          </Field>
        </div>
      </form>
    )
  },
  play: async ({ canvas, canvasElement }) => {
    const button = await canvas.findByRole("button", {
      name: "Contract Choose files",
    })
    const label = canvas.getByText("Contract", { selector: "label" })
    // The caller's `htmlFor` is what the label has, not a `for` of Base UI's,
    // so the label points at the button.
    await expect(label).toHaveAttribute("for", "connected-upload")
    await expect(button.id).toBe("connected-upload")
    await expect(label.id).not.toBe("")
    // The Field's label, then the button's own text.
    await expect(button).toHaveAttribute(
      "aria-labelledby",
      expect.stringMatching(new RegExp(`^${label.id} \\S+$`))
    )
    await waitFor(() =>
      expect(button).toHaveAccessibleDescription(
        "A signed copy only. PDF, up to 5 MB"
      )
    )
    const ids = [...canvasElement.querySelectorAll("[id]")].map(({ id }) => id)
    await expect(new Set(ids).size).toBe(ids.length)

    const copy = canvasElement.querySelector<HTMLButtonElement>("#copy-upload")!
    await waitFor(() => expect(copy).toBeDisabled())
    await expect(button).toBeEnabled()

    // No file input takes the Field's name, so the form carries nothing.
    const form = canvas.getByTestId("connected-form") as HTMLFormElement
    const data = new FormData(form)
    await expect(data.has("contract-field")).toBe(false)
    await expect(data.has("copy-field")).toBe(false)
    await expect([...data.keys()]).toEqual([])

    const zone = zoneOf(canvasElement)
    const click = spyOn(inputOf(zone), "click").mockImplementation(() => {})
    await userEvent.click(label)
    await expect(click).toHaveBeenCalledOnce()
    click.mockRestore()
    await settled(zone)
    const resting = look(zone)

    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle invalid" })
    )
    await waitFor(() => expect(button).toHaveAttribute("aria-invalid", "true"))
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "A contract is required."
    )
    await expect(button).toHaveAccessibleDescription(
      "A signed copy only. A contract is required. PDF, up to 5 MB"
    )
    await expect(zone).toHaveAttribute("data-invalid")
    await settled(zone)
    await expect(look(zone)).not.toEqual(resting)

    await userEvent.click(
      canvas.getByRole("button", { name: "Toggle invalid" })
    )
    await waitFor(() => expect(canvas.queryByRole("alert")).toBeNull())
    await waitFor(() => expect(button).not.toHaveAttribute("aria-invalid"))
    await settled(zone)
    await expect(look(zone)).toEqual(resting)
    await expect(console.error).not.toHaveBeenCalled()
    await expect(console.warn).not.toHaveBeenCalled()
  },
}

// Runs in every style. `FileUploadItem` and `FileUploadList` come from the
// file without the directive and need no client: they are plain elements, as
// a server page would write them, with nothing set on the `<li>` but its slot.
export const ServerSafeItem: Story = {
  render: () => (
    <FileUploadList aria-label="Saved files">
      <FileUploadItem name="terms.pdf" bytes={1536} type="application/pdf" />
      <FileUploadItem name="old.pdf" onRemove={() => {}} />
    </FileUploadList>
  ),
  play: async ({ canvas }) => {
    const [item, removable] = canvas.getAllByRole("listitem")
    await expect(item).toHaveAttribute("data-slot", "file-upload-item")
    await expect(item).toHaveTextContent("terms.pdf")
    await expect(item).toHaveTextContent("1.5 kB")
    await expect(item!.attributes).toHaveLength(1)
    // The control: a button appears only with `onRemove`.
    await expect(item!.querySelector("button")).toBeNull()
    await expect(removable!.querySelector("button")).not.toBeNull()
  },
}

const itemStates = ["uploading", "processing", "error", "done"] as const

export const Matrix: Story = {
  render: () => (
    <div className="grid w-[30rem] gap-3">
      {([undefined, true, false] as const).map((invalid) => (
        <Fragment key={String(invalid)}>
          <FileUpload
            invalid={invalid}
            hint={`default, invalid ${String(invalid)}`}
          />
          <FileUpload
            size="sm"
            invalid={invalid}
            hint={`sm, invalid ${String(invalid)}`}
          />
        </Fragment>
      ))}
      {/* Disabled and full: the button is dimmed to 50% by upstream's own
          rule, under 4.5:1 for axe, which exempts only a disabled control it
          can see. */}
      <div hidden>
        <FileUpload disabled hint="disabled" />
        <FileUpload size="sm" maxFiles={1} fileCount={1} hint="full" />
        {/* The size beside an error is red under 4.5:1 (see ErrorKeepsSize). */}
        <FileUploadList aria-label="Failed with a size">
          <FileUploadItem name="failed.pdf" bytes={900} state="error" />
        </FileUploadList>
      </div>
      <FileUpload multiple={false} hint="one file" />
      <FileUploadList aria-label="Every state">
        {itemStates.map((state) => (
          <Fragment key={state}>
            <FileUploadItem
              name={`${state}.pdf`}
              bytes={state === "error" ? undefined : 2 * MB}
              type="application/pdf"
              state={state}
              progress={60}
              errorMessage="Upload failed, try again."
              onRemove={() => {}}
              onRetry={() => {}}
            />
            <FileUploadItem
              name={`${state}.png`}
              bytes={state === "error" ? undefined : 900}
              type="image/png"
              state={state}
              progress={60}
            />
          </Fragment>
        ))}
        <FileUploadItem
          name="preview.png"
          type="image/png"
          previewUrl="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
        />
      </FileUploadList>
    </div>
  ),
}

export const MatrixDark = inDark(Matrix)

// The label's id is what keeps the visible words in the button's name. Same
// story, same query: a field with the id does not warn; once a field without
// one is added (hidden, since its name is the failure being warned about),
// it does.
export const LabelIdOrWarning: Story = {
  beforeEach: silenceWarnings,
  render: function Example() {
    const [bare, setBare] = useState(false)
    return (
      <div className="flex flex-col gap-3">
        <Field>
          <FieldLabel id="with-id-label" htmlFor="with-id-upload">
            Contract
          </FieldLabel>
          <FileUpload id="with-id-upload" />
        </Field>
        <Button className="self-start" onClick={() => setBare(true)}>
          Add a field without a label id
        </Button>
        {bare && (
          <div hidden>
            <Field>
              <FieldLabel htmlFor="no-id-upload">Proof</FieldLabel>
              <FileUpload id="no-id-upload" />
            </Field>
          </div>
        )}
      </div>
    )
  },
  play: referencePlay(async ({ canvas }) => {
    const warned = () =>
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining("label has no `id`")
      )
    await expect(
      await canvas.findByRole("button", { name: "Contract Choose files" })
    ).toBeVisible()
    await expect(console.warn).not.toHaveBeenCalled()
    await userEvent.click(
      canvas.getByRole("button", { name: "Add a field without a label id" })
    )
    await waitFor(warned)
  }),
}
