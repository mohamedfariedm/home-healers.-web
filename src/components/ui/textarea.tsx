import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "border-line text-ink placeholder:text-ink-subtle hover:border-line-strong focus-visible:border-sky focus-visible:ring-4 focus-visible:ring-sky/15 aria-invalid:ring-danger/15 aria-invalid:border-danger flex field-sizing-content min-h-24 w-full rounded-xl border bg-white px-4 py-3 text-base leading-relaxed shadow-xs transition-[color,box-shadow,border-color] outline-none disabled:cursor-not-allowed disabled:opacity-60 md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
