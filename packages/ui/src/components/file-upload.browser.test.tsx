import { waitFor } from "@testing-library/dom"
import syntheticUserEvent from "@testing-library/user-event"
import { useState } from "react"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import {
  FileUpload,
  FileUploadItem,
  FileUploadList,
} from "@athene-x/ui/components/file-upload"

import { box, render, settled, spyOnConsole } from "../internal/test"

// The main behaviour of the file upload: the button and a drop add files,
// the files it refuses are listed, and a list of items follows the limit.
// Edge cases the stories had were cut with the owner's scope (recipe
// section I).
//
// The files are set through Testing Library's user-event, whose upload can
// skip the input's `accept` the way a drop does (`applyAccept: false`).

const MB = 1024 * 1024

function file(name: string, bytes: number, type: string) {
  return new File([new Uint8Array(bytes)], name, { type })
}

const zoneOf = (root: HTMLElement) =>
  root.querySelector<HTMLElement>("[data-slot=file-upload]")!
const inputOf = (root: HTMLElement) =>
  root.querySelector<HTMLInputElement>("input[type=file]")!

function drag(target: Element, type: string, files: File[]) {
  const data = new DataTransfer()
  for (const item of files) data.items.add(item)
  target.dispatchEvent(
    new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true })
  )
}

describe("with the console watched", () => {
  beforeEach(spyOnConsole)

  test("the button opens the file chooser and the chosen files go to onFilesAdd", async () => {
    const onFilesAdd = vi.fn()
    const { canvas, container } = await render(
      <div className="w-[28rem]">
        <FileUpload onFilesAdd={onFilesAdd} hint="PDF or JPG, up to 10 MB" />
      </div>
    )

    const button = canvas.getByRole("button", { name: "Choose files" })
    // nova: h-8.
    expect(box(button).height).toBe(32)
    expect(button).toHaveAccessibleDescription("PDF or JPG, up to 10 MB")
    expect(canvas.getByText("or drag them here")).toBeVisible()
    const input = inputOf(container)
    expect(input).not.toBeVisible()
    expect(input).toHaveAttribute("multiple")
    // A real click would open the system's file chooser.
    const click = vi.spyOn(input, "click").mockImplementation(() => {})
    await userEvent.click(button)
    expect(click).toHaveBeenCalled()
    click.mockRestore()

    const report = file("report.pdf", 2 * MB, "application/pdf")
    await syntheticUserEvent.upload(input, [report])
    expect(onFilesAdd).toHaveBeenCalledWith([report])
    // Cleared, so the same file can be chosen again.
    expect(input.value).toBe("")
    expect(console.warn).not.toHaveBeenCalled()
    expect(console.error).not.toHaveBeenCalled()
  })
})

test("files over maxSize or outside accept are refused, listed and mark the zone invalid", async () => {
  const onFilesAdd = vi.fn()
  const onFilesReject = vi.fn()
  const { canvas, container } = await render(
    <div className="w-[28rem]">
      <FileUpload
        onFilesAdd={onFilesAdd}
        onFilesReject={onFilesReject}
        accept=".pdf,image/*"
        maxSize={MB}
      />
    </div>
  )

  const input = inputOf(container)
  const zone = zoneOf(container)
  const button = canvas.getByRole("button", { name: "Choose files" })
  // The control: nothing has been refused yet.
  expect(button).not.toHaveAttribute("aria-invalid")
  expect(zone).not.toHaveAttribute("data-invalid")
  await settled(zone)
  const resting = getComputedStyle(zone).borderTopColor

  const big = file("contract.PDF", 2 * MB, "application/pdf")
  const notes = file("notes.txt", 10, "text/plain")
  const photo = file("photo.png", 1000, "image/png")
  await syntheticUserEvent.upload(input, [big, notes, photo], {
    applyAccept: false,
  })
  expect(onFilesAdd).toHaveBeenCalledWith([photo])
  expect(onFilesReject).toHaveBeenCalledWith([
    { file: big, reason: "size" },
    { file: notes, reason: "type" },
  ])
  const errors = container.querySelector("[data-slot=file-upload-errors]")!
  expect(errors).toHaveTextContent(
    "contract.PDF is larger than 1 MB.notes.txt isn't an accepted file type."
  )
  expect(button).toHaveAttribute("aria-invalid", "true")
  // The errors describe the button. Vitest's toHaveAccessibleDescription
  // leaves an <output> out, so the reference is checked instead.
  expect(button.getAttribute("aria-describedby")?.split(" ")).toContain(
    errors.id
  )
  expect(zone).toHaveAttribute("data-invalid")
  await settled(zone)
  expect(getComputedStyle(zone).borderTopColor).not.toBe(resting)

  // The next files that are all taken clear the errors.
  await syntheticUserEvent.upload(input, [photo])
  expect(errors).toBeEmptyDOMElement()
  expect(button).not.toHaveAttribute("aria-invalid")
  expect(zone).not.toHaveAttribute("data-invalid")
})

test("dragging files over the zone shows where to drop them, and a drop adds them", async () => {
  const onFilesAdd = vi.fn()
  const { canvas, container } = await render(
    <div className="w-[28rem]">
      <FileUpload onFilesAdd={onFilesAdd} />
    </div>
  )

  const zone = zoneOf(container)
  const photo = file("photo.jpg", 2000, "image/jpeg")
  expect(getComputedStyle(zone).borderStyle).toBe("dashed")
  drag(zone, "dragenter", [photo])
  await waitFor(() => expect(zone).toHaveAttribute("data-dragging"))
  expect(canvas.getByText("Drop to add")).toBeVisible()
  expect(getComputedStyle(zone).borderStyle).toBe("solid")
  // Moving onto the button inside is not leaving the zone.
  const button = canvas.getByRole("button", { name: "Choose files" })
  drag(button, "dragenter", [photo])
  drag(zone, "dragleave", [photo])
  expect(zone).toHaveAttribute("data-dragging")
  drag(button, "dragover", [photo])
  drag(button, "drop", [photo])
  await waitFor(() => expect(zone).not.toHaveAttribute("data-dragging"))
  expect(onFilesAdd).toHaveBeenCalledWith([photo])
  expect(canvas.getByText("or drag them here")).toBeVisible()
})

type Upload = { id: number; file: File }

function Uploader() {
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
}

test("with maxFiles reached the button is disabled until an item is removed, and only what fits is added", async () => {
  const { canvas, container } = await render(<Uploader />)

  const input = inputOf(container)
  await syntheticUserEvent.upload(input, [
    file("a.pdf", 10, "application/pdf"),
    file("b.png", 10, "image/png"),
    file("c.pdf", 10, "application/pdf"),
  ])
  expect(canvas.getAllByRole("listitem")).toHaveLength(2)
  expect(zoneOf(container)).toMatchTextContent("You can add up to 2 files.")
  const button = canvas.getByRole("button", { name: "Choose files" })
  expect(button).toBeDisabled()
  await userEvent.click(canvas.getByRole("button", { name: "Remove a.pdf" }))
  expect(canvas.getAllByRole("listitem")).toHaveLength(1)
  expect(button).toBeEnabled()
})
