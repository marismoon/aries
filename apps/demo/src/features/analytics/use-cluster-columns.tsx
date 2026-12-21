import { useMemo } from "react"
import { StatusBadge } from "@marismoon/ui/shared/StatusBadge"
import { createDataTableColumns } from "@marismoon/ui/shared/use-data-table"
import { useUiText } from "@/lib/i18n/use-ui-text"
import { MeterPlot } from "@/shared/charts/BusinessPlots"
import type { ClusterNodeRow } from "./analytics-data"

const clusterCol = createDataTableColumns<ClusterNodeRow>()
export const clusterAlign = {
  cluster: "start",
  status: "start",
  cpuPct: "end",
  memoryPct: "end",
  gpuPct: "end",
  podCount: "end",
} as const

function LoadMeter({ value }: { value: number }) {
  const tone = value >= 85 ? "danger" : value >= 75 ? "warning" : undefined
  return (
    <div className="analytics-meter">
      <span className="text-(length:--text-caption) font-semibold financial-number">
        {value}%
      </span>
      <MeterPlot
        value={value}
        label={`${value}%`}
        color={tone ? `var(--${tone})` : "var(--chart-1)"}
      />
    </div>
  )
}

export function useClusterColumns() {
  const tl = useUiText()
  return useMemo(
    () =>
      clusterCol.columns([
        clusterCol.accessor("cluster", {
          header: tl("集群名称 / 区域"),
          cell: ({ row }) => (
            <>
              <span className="bill-row-id financial-number">
                {row.original.cluster}
              </span>
              <span className="bill-row-account">{row.original.region}</span>
            </>
          ),
        }),
        clusterCol.accessor("cpuPct", {
          header: "CPU",
          cell: ({ getValue }) => <LoadMeter value={getValue()} />,
        }),
        clusterCol.accessor("memoryPct", {
          header: tl("内存"),
          cell: ({ getValue }) => <LoadMeter value={getValue()} />,
        }),
        clusterCol.accessor("gpuPct", {
          header: "GPU",
          cell: ({ getValue }) =>
            getValue() > 0 ? (
              <LoadMeter value={getValue()} />
            ) : (
              <span className="text-muted-foreground">—</span>
            ),
        }),
        clusterCol.accessor("podCount", {
          header: tl("Pod 数量"),
          cell: ({ getValue }) => (
            <span className="financial-number">{getValue()}</span>
          ),
        }),
        clusterCol.accessor("status", {
          header: tl("状态"),
          cell: ({ getValue }) => (
            <StatusBadge
              tone={
                getValue() === "healthy"
                  ? "success"
                  : getValue() === "busy"
                    ? "info"
                    : "warning"
              }
            >
              {getValue() === "healthy"
                ? tl("健康")
                : getValue() === "busy"
                  ? tl("繁忙")
                  : tl("水位预警")}
            </StatusBadge>
          ),
        }),
      ]),
    [tl]
  )
}
