"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

// One real <input> laid over drawn slots, not one input per digit: paste,
// SMS/password-manager autofill, backspace and screen readers then work
// natively, and the form still holds a single string.
function OtpInput({
  className,
  value,
  onChange,
  length = 6,
  onFocus,
  onBlur,
  onSelect,
  disabled,
  ...props
}: Omit<React.ComponentProps<"input">, "value" | "onChange" | "type" | "maxLength"> & {
  value: string
  onChange: (value: string) => void
  length?: number
}) {
  const [focused, setFocused] = React.useState(false)
  const invalid = props["aria-invalid"] === true || props["aria-invalid"] === "true"
  const activeIndex = Math.min(value.length, length - 1)

  return (
    <div
      data-slot="otp-input"
      className={cn("relative w-full max-w-72", disabled && "opacity-50", className)}
    >
      <div aria-hidden className="flex gap-2">
        {Array.from({ length }, (_, index) => {
          const active = focused && index === activeIndex
          return (
            <div
              key={index}
              className={cn(
                "flex h-11 min-w-0 flex-1 items-center justify-center rounded-md border border-input text-lg font-medium tabular-nums transition-colors motion-reduce:transition-none",
                value[index] && "border-foreground/40",
                active && "border-ring ring-[3px] ring-ring/50",
                invalid && "border-destructive",
                invalid && active && "ring-destructive/20 dark:ring-destructive/40"
              )}
            >
              {value[index] ??
                (active && <span className="h-5 w-px bg-foreground motion-safe:animate-caret-blink" />)}
            </div>
          )
        })}
      </div>
      <input
        {...props}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        disabled={disabled}
        // No maxLength: it would cut a pasted "123 456" before the space is removed.
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, length))}
        onFocus={(event) => {
          setFocused(true)
          onFocus?.(event)
        }}
        onBlur={(event) => {
          setFocused(false)
          onBlur?.(event)
        }}
        // The drawn caret is always after the last digit, so keep the real one there too.
        onSelect={(event) => {
          const input = event.currentTarget
          const end = input.value.length
          if (input.selectionStart === input.selectionEnd && input.selectionStart !== end) {
            input.setSelectionRange(end, end)
          }
          onSelect?.(event)
        }}
        className="absolute inset-0 h-full w-full cursor-text bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent disabled:cursor-not-allowed"
      />
    </div>
  )
}

export { OtpInput }
