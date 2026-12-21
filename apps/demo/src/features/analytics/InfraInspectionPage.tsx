import { useMemo, useRef, useState } from "react"
import { AppIcon, SolarSearch } from "@marismoon/ui/icons"
import { DataTable, DataTableFilters } from "@marismoon/ui/shared/DataTable"
import { EmptyState } from "@marismoon/ui/shared/EmptyState"
import { FrostCard } from "@marismoon/ui/shared/FrostCard"
import { StatusBadge } from "@marismoon/ui/shared/StatusBadge"
import { useDataTable } from "@marismoon/ui/shared/use-data-table"
import { Button } from "@marismoon/ui/ui/button"
import { Input } from "@marismoon/ui/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@marismoon/ui/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@marismoon/ui/ui/toggle-group"
import { useUiText } from "@/lib/i18n/use-ui-text"
import { DistributionPlot } from "@/shared/charts/BusinessPlots"
import { AnalyticsTrendCard } from "./AnalyticsCharts"
import {
  clusterNodeRows,
  rangeDaysLabels,
  systemLoadSeries,
  type AnalyticsRange,
  type ClusterNodeRow,
} from "./analytics-data"
import { clusterAlign, useClusterColumns } from "./use-cluster-columns"
import "../bills/components/bills-controls.css"
import "../bills/components/bills-table.css"
import "../settings/settings-table.css"
import "./analytics.css"

const resources = [
  { key: "cpuPct", label: "CPU" },
  { key: "memoryPct", label: "内存" },
  { key: "gpuPct", label: "GPU" },
] as const
const bands = [
  { label: "<75%", color: "var(--chart-1)" },
  { label: "75–<85%", color: "var(--warning)" },
  { label: "≥85%", color: "var(--danger)" },
] as const
const snapshots = resources.map(({ key, label }) => {
  const counts: [number, number, number] = [0, 0, 0]
  for (const row of clusterNodeRows) {
    const value = row[key]
    if (key === "gpuPct" && value === 0) continue
    const band = value >= 85 ? 2 : value >= 75 ? 1 : 0
    counts[band] += 1
  }
  return { key, label, counts, total: counts.reduce((sum, n) => sum + n, 0) }
})
const statusOrder = { warning: 0, busy: 1, healthy: 2 }
const peak = (row: ClusterNodeRow) =>
  Math.max(row.cpuPct, row.gpuPct, row.memoryPct)
const clusters = [...clusterNodeRows].sort(
  (a, b) => statusOrder[a.status] - statusOrder[b.status] || peak(b) - peak(a)
)
const warnings = clusters.filter((row) => row.status === "warning")
const podCount = clusters.reduce((total, row) => total + row.podCount, 0)

export function InfraInspectionPage() {
  const tl = useUiText()
  const [range, setRange] = useState<AnalyticsRange>("7d")
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("all")
  const search = useRef<HTMLInputElement>(null)
  const columns = useClusterColumns()
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return clusters.filter(
      (row) =>
        (status === "all" || row.status === status) &&
        (row.cluster.includes(needle) || row.region.includes(needle))
    )
  }, [query, status])
  const table = useDataTable({ columns, data: rows, getRowId: (row) => row.id })
  function filter(nextQuery: string, nextStatus: string) {
    table.setPageIndex(0)
    setQuery(nextQuery)
    setStatus(nextStatus)
  }
  const title = tl("集群资源快照")
  return (
    <div className="analytics-page">
      <FrostCard className="inspection-warnings">
        <header className="chart-card-header flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2>{tl("预警集群")}</h2>
            <StatusBadge tone={warnings.length ? "warning" : "neutral"}>
              {tl("{{count}} 个集群", { count: warnings.length })}
            </StatusBadge>
          </div>
          <Button
            variant="ghost"
            onClick={() => {
              filter("", "warning")
              search.current?.focus()
            }}
          >
            {tl("查看全部预警")}
          </Button>
        </header>
        <ul className="inspection-warning-list">
          {warnings.map((row) => (
            <li key={row.id} className="inspection-warning-row">
              <div className="min-w-0">
                <strong className="bill-row-id">{row.cluster}</strong>
                <span className="bill-row-account">{row.region}</span>
              </div>
              <StatusBadge tone="warning">
                {resources
                  .filter(({ key }) => row[key] === peak(row))
                  .map(({ label }) => tl(label))
                  .join(" / ")}{" "}
                {peak(row)}%
              </StatusBadge>
              <Button
                variant="outline"
                aria-label={tl("查看 {{cluster}} 的快照", {
                  cluster: row.cluster,
                })}
                onClick={() => {
                  filter(row.cluster, "all")
                  search.current?.focus()
                }}
              >
                {tl("查看快照")}
              </Button>
            </li>
          ))}
        </ul>
      </FrostCard>
      <div className="inspection-charts">
        <AnalyticsTrendCard
          title={tl("全局资源利用率趋势")}
          description={tl("CPU、内存与 GPU 负载对比（%）")}
          series={systemLoadSeries[range]}
          labels={rangeDaysLabels[range]}
          unit="%"
          action={
            <ToggleGroup
              type="single"
              aria-label={tl("时间范围")}
              value={range}
              onValueChange={(v) => {
                if (v === "7d" || v === "30d" || v === "90d") setRange(v)
              }}
            >
              {(["7d", "30d", "90d"] as const).map((v) => (
                <ToggleGroupItem key={v} value={v}>
                  {tl("{{days}} 天", { days: parseInt(v, 10) })}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          }
        />
        <FrostCard className="chart-card">
          <header className="chart-card-header">
            <h2>{tl("资源水位分布")}</h2>
            <p>
              {tl("{{clusters}} 个集群，{{pods}} 个运行中 Pod", {
                clusters: clusters.length,
                pods: podCount,
              })}
            </p>
          </header>
          <div className="grid content-evenly gap-2">
            {snapshots.map(({ key, label, counts, total }) => (
              <div key={key} className="grid gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <strong className="text-(length:--text-body)">
                    {tl(label)}
                  </strong>
                  <span
                    className="text-(length:--text-caption) text-muted-foreground financial-number"
                    aria-label={bands
                      .map((b, i) => b.label + " " + counts[i])
                      .join(", ")}
                  >
                    {counts.join(" / ")}
                  </span>
                </div>
                <div aria-hidden="true">
                  <DistributionPlot
                    segments={bands.map((band, i) => ({
                      key: band.label,
                      color: band.color,
                      value: total ? (100 * (counts[i] ?? 0)) / total : 0,
                    }))}
                  />
                </div>
              </div>
            ))}
          </div>
          <ul className="chart-legend" aria-label={tl("利用率区间")}>
            {bands.map((band) => (
              <li key={band.label}>
                <i style={{ background: band.color }} />
                {band.label}
              </li>
            ))}
          </ul>
        </FrostCard>
      </div>
      <FrostCard className="settings-register analytics-cluster-table">
        <DataTable
          renderToolbar={(exportButton) => (
            <div className="bills-toolbar inspection-toolbar">
              <h2 className="bills-toolbar-title">{title}</h2>
              <div className="bills-toolbar-fields" role="search">
                <div
                  className="bills-search data-table-search field-surface"
                  data-field-focus="quiet"
                >
                  <AppIcon icon={SolarSearch} size={16} />
                  <Input
                    embedded
                    className="bills-search-input"
                    type="search"
                    ref={search}
                    value={query}
                    aria-label={tl("搜索集群或区域")}
                    placeholder={tl("搜索集群或区域")}
                    onChange={(e) => filter(e.currentTarget.value, status)}
                  />
                </div>
                <DataTableFilters
                  active={query.trim() !== "" || status !== "all"}
                  clearLabel={tl("清除筛选")}
                  onClear={() => filter("", "all")}
                >
                  <Select
                    value={status}
                    onValueChange={(s) => filter(query, s)}
                  >
                    <SelectTrigger
                      className="data-table-filter"
                      aria-label={tl("状态")}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{tl("全部状态")}</SelectItem>
                      <SelectItem value="warning">{tl("水位预警")}</SelectItem>
                      <SelectItem value="busy">{tl("繁忙")}</SelectItem>
                      <SelectItem value="healthy">{tl("健康")}</SelectItem>
                    </SelectContent>
                  </Select>
                </DataTableFilters>
                {exportButton}
              </div>
            </div>
          )}
          exportable
          table={table}
          caption={title}
          columnAlign={clusterAlign}
          rowHeaderColumn="cluster"
          selectAllLabel={tl("选择全部集群")}
          selectRowLabel={(row) => row.cluster}
          paginationLabel={tl("集群分页")}
          empty={
            <EmptyState
              title={tl("没有匹配的集群")}
              description={tl("更换集群名称、区域或状态再试。")}
            />
          }
        />
      </FrostCard>
    </div>
  )
}
