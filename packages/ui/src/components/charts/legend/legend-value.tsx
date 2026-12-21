"use client"

import { cn } from "cn"
import { intFmt } from "../chart-formatters"
import { useLegendItem } from "./legend-context"

export interface LegendValueProps {
  /** Value class name. Default: "text-(length:--text-micro) tabular-nums" */
  className?: string
  /** Show percentage alongside value. Default: false */
  showPercentage?: boolean
  /** Percentage class name. Default: "text-(length:--text-micro) tabular-nums" */
  percentageClassName?: string
  /** Format function for the value. Default: toLocaleString() */
  formatValue?: (value: number) => string
  /** Format function for percentage. Default: (p) => `${p.toFixed(0)}%` */
  formatPercentage?: (percentage: number) => string
}

export function LegendValue({
  className = "text-(length:--text-micro) tabular-nums",
  showPercentage = false,
  percentageClassName = "text-(length:--text-micro) tabular-nums",
  formatValue = intFmt,
  formatPercentage = (p) => `${p.toFixed(0)}%`,
}: LegendValueProps) {
  const { item, percentage } = useLegendItem()

  return (
    <span
      className={cn(
        "text-legend-muted-foreground flex items-center gap-2",
        className
      )}
    >
      <span>{formatValue(item.value)}</span>
      {showPercentage && item.maxValue && (
        <span className={percentageClassName}>
          {formatPercentage(percentage)}
        </span>
      )}
    </span>
  )
}

LegendValue.displayName = "LegendValue"
