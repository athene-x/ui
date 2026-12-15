"use client"

import { useEffect, useRef, useState } from "react"

import {
  FileUpload,
  FileUploadItem,
  FileUploadList,
} from "@athene-x/ui/components/file-upload"

type Upload = {
  id: string
  file: File
  progress: number
  attempt: number
  state: "uploading" | "error" | "done"
}

const MAX_FILES = 3
const MAX_SIZE = 10 * 1024 * 1024

export function CustomerDocuments({ id }: { id: string }) {
  const [uploads, setUploads] = useState<Upload[]>([])
  const timers = useRef(new Map<string, ReturnType<typeof setInterval>>())

  useEffect(() => {
    const running = timers.current
    return () => running.forEach(clearInterval)
  }, [])

  // Simulates sending the file; the demo has no backend. A first attempt at a
  // file whose name contains "fail" stops partway, to show error and retry.
  const start = (uploadId: string) => {
    clearInterval(timers.current.get(uploadId))
    const timer = setInterval(() => {
      setUploads((current) =>
        current.map((item) => {
          if (item.id !== uploadId) return item
          const progress = Math.min(100, item.progress + 20)
          if (
            item.attempt === 0 &&
            item.file.name.includes("fail") &&
            progress >= 60
          ) {
            clearInterval(timer)
            return { ...item, progress, state: "error" }
          }
          if (progress === 100) clearInterval(timer)
          return {
            ...item,
            progress,
            state: progress === 100 ? "done" : "uploading",
          }
        })
      )
    }, 300)
    timers.current.set(uploadId, timer)
  }

  return (
    <div className="flex flex-col gap-3">
      <FileUpload
        id={id}
        size="sm"
        accept=".pdf,image/*"
        maxSize={MAX_SIZE}
        maxFiles={MAX_FILES}
        fileCount={uploads.length}
        hint="PDF or image, up to 10 MB each. Up to 3 files."
        onFilesAdd={(files) => {
          const added = files.map((file) => ({
            id: crypto.randomUUID(),
            file,
            progress: 0,
            attempt: 0,
            state: "uploading" as const,
          }))
          setUploads((current) => [...current, ...added])
          for (const upload of added) start(upload.id)
        }}
      />
      {uploads.length > 0 && (
        <FileUploadList aria-label="Documents">
          {uploads.map((upload) => (
            <FileUploadItem
              key={upload.id}
              name={upload.file.name}
              bytes={upload.file.size}
              type={upload.file.type}
              state={upload.state}
              progress={upload.progress}
              errorMessage="The upload stopped. Try again."
              onRetry={() => {
                setUploads((current) =>
                  current.map((item) =>
                    item.id === upload.id
                      ? {
                          ...item,
                          progress: 0,
                          attempt: item.attempt + 1,
                          state: "uploading",
                        }
                      : item
                  )
                )
                start(upload.id)
              }}
              onRemove={() => {
                clearInterval(timers.current.get(upload.id))
                setUploads((current) =>
                  current.filter((item) => item.id !== upload.id)
                )
              }}
            />
          ))}
        </FileUploadList>
      )}
    </div>
  )
}
