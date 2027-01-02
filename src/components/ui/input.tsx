import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "file:text-ink placeholder:text-ink-subtle selection:bg-sky selection:text-white border-line text-ink flex h-12 w-full min-w-0 rounded-xl border bg-white px-4 py-2 text-start text-base shadow-xs transition-[color,box-shadow,border-color] outline-none hover:border-line-strong file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 md:text-sm",
        "focus-visible:border-sky focus-visible:ring-4 focus-visible:ring-sky/15",
        "aria-invalid:ring-danger/15 aria-invalid:border-danger",
        className
      )}
      {...props}
    />
  )
}

export { Input }
