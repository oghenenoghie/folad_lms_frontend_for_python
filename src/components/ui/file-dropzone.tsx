"use client"

import * as React from "react"
import { FileText, Loader2, Upload, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { formatFileSize, getFileError, MAX_UPLOAD_BYTES } from "@/lib/upload-limits"
import { cn } from "@/lib/utils"

// The native file input covers the whole box, so click, keyboard and drop all
// go through the same change event. There is no percentage while uploading:
// Server Actions don't report progress, and a made-up bar would mislead.
function FileDropzone({
  id,
  file,
  onFileChange,
  extensions,
  uploading = false,
  className,
}: {
  id: string
  file: File | null
  onFileChange: (file: File | null) => void
  extensions: string[]
  uploading?: boolean
  className?: string
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0]
    // Cleared so that choosing the same file again still fires a change.
    event.target.value = ""
    setDragging(false)
    if (!next) return
    const nextError = getFileError(next, extensions)
    setError(nextError)
    onFileChange(nextError ? null : next)
  }

  return (
    <div data-slot="file-dropzone" className={cn("min-w-0 space-y-2", className)}>
      <div
        onDragEnter={() => setDragging(true)}
        onDragLeave={() => setDragging(false)}
        onDrop={() => setDragging(false)}
        className={cn(
          "relative flex min-h-20 items-center gap-3 rounded-md border border-dashed border-muted-foreground/40 p-4 transition-colors motion-reduce:transition-none",
          "has-[input:hover]:bg-muted/50 has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/50",
          file && "border-solid border-input",
          dragging && "border-solid border-primary bg-secondary",
          error && "border-destructive",
          uploading && "opacity-70"
        )}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
          {uploading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : file ? (
            <FileText className="size-4" />
          ) : (
            <Upload className="size-4" />
          )}
        </span>
        <div className="min-w-0 flex-1 text-sm" aria-live="polite">
          <p className="truncate font-medium">{file ? file.name : "Choose a file or drop it here"}</p>
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            {uploading
              ? "Uploading…"
              : file
                ? formatFileSize(file.size)
                : `${extensions.map((extension) => extension.slice(1).toUpperCase()).join(", ")}, up to ${formatFileSize(MAX_UPLOAD_BYTES)}`}
          </p>
        </div>
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={extensions.join(",")}
          disabled={uploading}
          onChange={handleChange}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
        {file && !uploading && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="relative"
            aria-label={`Remove ${file.name}`}
            onClick={() => {
              onFileChange(null)
              inputRef.current?.focus()
            }}
          >
            <X />
          </Button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm break-words text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

export { FileDropzone }
