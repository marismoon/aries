"use client"

import { useEffect, useRef, type PointerEvent } from "react"

// Touch has no persistent hover. Leave the reading visible briefly after a tap
// and cancel the old dismissal when the next pointer enters the plot.
export function useTooltipDismiss(clear: () => void) {
  const timeout = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timeout.current), [])

  return {
    onPointerEnter() {
      window.clearTimeout(timeout.current)
    },
    onPointerLeave(event: PointerEvent) {
      if (event.pointerType === "touch") {
        window.clearTimeout(timeout.current)
        timeout.current = window.setTimeout(clear, 2000)
      } else {
        clear()
      }
    },
    onPointerCancel: clear,
  }
}
