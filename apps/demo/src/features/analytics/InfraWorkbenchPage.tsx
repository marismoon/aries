import { useId, useMemo, useState } from "react"
import { toast } from "sonner"

import { useIsMobile } from "@marismoon/ui/hooks/use-mobile"
import {
  AppIcon,
  SolarCheck,
  SolarCloud,
  SolarEye,
  SolarSearch,
  SolarShieldAlert,
} from "@marismoon/ui/icons"
import { DataTable } from "@marismoon/ui/shared/DataTable"
import { EmptyState } from "@marismoon/ui/shared/EmptyState"
import { FrostCard } from "@marismoon/ui/shared/FrostCard"
import { StatusBadge } from "@marismoon/ui/shared/StatusBadge"
import {
  createDataTableColumns,
  useDataTable,
} from "@marismoon/ui/shared/use-data-table"
import { Button } from "@marismoon/ui/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@marismoon/ui/ui/drawer"
import { Input } from "@marismoon/ui/ui/input"
import { Progress } from "@marismoon/ui/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@marismoon/ui/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@marismoon/ui/ui/toggle-group"
import { RingKpiCard } from "@/features/settings/SettingsSummaryVisuals"
import { useUiText } from "@/lib/i18n/use-ui-text"
import { MeterPlot } from "@/shared/charts/BusinessPlots"
import { AnalyticsTrendCard } from "./AnalyticsCharts"
import {
  clusterNodeRows,
  rangeDaysLabels,
  systemLoadSeries,
  type AnalyticsRange,
  type ClusterNodeRow,
} from "./analytics-data"

import "../bills/components/bill-drawer.css"
import "../bills/components/bills-controls.css"
import "../bills/components/bills-table.css"
import "../settings/settings-table.css"
import "./analytics.css"
import "./infra-workbench.css"

const wbCol = createDataTableColumns<ClusterNodeRow>()
const wbAlign = {
  cluster: "start",
  cpuPct: "end",
  memoryPct: "end",
  gpuPct: "end",
  podCount: "end",
  status: "start",
  actions: "end",
} as const

function meterColor(value: number) {
  if (value >= 85) return "var(--chart-negative)"
  if (value >= 75) return "var(--chart-warning)"
  return "var(--chart-1)"
}

function WorkbenchMeter({ value }: { value: number }) {
  return (
    <div className="analytics-meter">
      <span className="text-xs font-semibold financial-number">{value}%</span>
      <MeterPlot value={value} label={`${value}%`} color={meterColor(value)} />
    </div>
  )
}

function clusterPeak(row: ClusterNodeRow) {
  return Math.max(row.cpuPct, row.memoryPct, row.gpuPct)
}

function bottleneckResource(row: ClusterNodeRow): "CPU" | "内存" | "GPU" {
  const max = clusterPeak(row)
  if (row.gpuPct === max && row.gpuPct > 0) return "GPU"
  if (row.memoryPct === max) return "内存"
  return "CPU"
}

export function InfraWorkbenchSummary() {
  const tl = useUiText()
  const totalPods = clusterNodeRows.reduce((s, r) => s + r.podCount, 0)
  const healthyCount = clusterNodeRows.filter(
    (r) => r.status === "healthy"
  ).length
  const busyCount = clusterNodeRows.filter((r) => r.status === "busy").length
  const warningCount = clusterNodeRows.filter(
    (r) => r.status === "warning"
  ).length

  const avgCpu = Math.round(
    clusterNodeRows.reduce((s, r) => s + r.cpuPct, 0) / clusterNodeRows.length
  )
  const avgMem = Math.round(
    clusterNodeRows.reduce((s, r) => s + r.memoryPct, 0) /
      clusterNodeRows.length
  )
  const gpuRows = clusterNodeRows.filter((r) => r.gpuPct > 0)
  const peakGpu = Math.max(...clusterNodeRows.map((r) => r.gpuPct))
  const avgGpu =
    gpuRows.length > 0
      ? Math.round(gpuRows.reduce((s, r) => s + r.gpuPct, 0) / gpuRows.length)
      : 0

  const healthRate = Math.round((healthyCount / clusterNodeRows.length) * 100)

  return (
    <section className="infra-wb-summary" aria-label={tl("集群算力与水位概览")}>
      <FrostCard className="infra-wb-hero hero-surface">
        <div className="infra-wb-hero-top">
          <div className="grid gap-1">
            <span className="settings-summary-label">
              {tl("运行中工作负载（Pod）")}
            </span>
            <div className="infra-wb-hero-figure">
              <span className="infra-wb-hero-number financial-number">
                {totalPods.toLocaleString("en-US")}
              </span>
              <span className="infra-wb-hero-unit financial-number">
                {tl("{{count}} 个计算集群", { count: clusterNodeRows.length })}
              </span>
            </div>
          </div>

          <div className="infra-wb-hero-badges">
            <StatusBadge tone="success">
              {tl("健康")} {healthyCount}
            </StatusBadge>
            <StatusBadge tone="info">
              {tl("繁忙")} {busyCount}
            </StatusBadge>
            <StatusBadge tone="warning" pulse={warningCount > 0}>
              {tl("水位预警")} {warningCount}
            </StatusBadge>
          </div>
        </div>

        <div className="infra-wb-telemetry-row">
          <div className="infra-wb-telemetry-cell">
            <div className="infra-wb-telemetry-label">
              <span>CPU</span>
              <strong className="infra-wb-telemetry-val financial-number">
                {avgCpu}%
              </strong>
            </div>
            <MeterPlot
              value={avgCpu}
              label={`CPU ${avgCpu}%`}
              color="var(--chart-1)"
            />
            <span className="infra-wb-telemetry-sub financial-number">
              {tl("峰值 {{value}}%", {
                value: Math.max(...clusterNodeRows.map((r) => r.cpuPct)),
              })}
            </span>
          </div>

          <div className="infra-wb-telemetry-cell">
            <div className="infra-wb-telemetry-label">
              <span>{tl("内存")}</span>
              <strong className="infra-wb-telemetry-val financial-number">
                {avgMem}%
              </strong>
            </div>
            <MeterPlot
              value={avgMem}
              label={`${tl("内存")} ${avgMem}%`}
              color="var(--chart-2)"
            />
            <span className="infra-wb-telemetry-sub financial-number">
              {tl("峰值 {{value}}%", {
                value: Math.max(...clusterNodeRows.map((r) => r.memoryPct)),
              })}
            </span>
          </div>

          <div className="infra-wb-telemetry-cell">
            <div className="infra-wb-telemetry-label">
              <span>GPU</span>
              <strong className="infra-wb-telemetry-val financial-number">
                {peakGpu}%
              </strong>
            </div>
            <MeterPlot
              value={peakGpu}
              label={`GPU ${peakGpu}%`}
              color={meterColor(peakGpu)}
            />
            <span className="infra-wb-telemetry-sub financial-number">
              {tl("均值 {{avg}}% · {{count}} 个推理集群", {
                avg: avgGpu,
                count: gpuRows.length,
              })}
            </span>
          </div>
        </div>
      </FrostCard>

      <RingKpiCard
        label={tl("资源水位三环评估")}
        value={`${healthRate}%`}
        badge={
          warningCount > 0
            ? tl("{{count}} 个预警", { count: warningCount })
            : tl("全部正常")
        }
        badgeTone={warningCount > 0 ? "warning" : "success"}
        note={tl("悬停各环查看 CPU 均值、内存均值与 GPU 峰值")}
        rings={[
          {
            label: tl("GPU 峰值"),
            value: peakGpu,
            maxValue: 100,
            color: meterColor(peakGpu),
          },
          {
            label: tl("内存均值"),
            value: avgMem,
            maxValue: 100,
            color: "var(--chart-2)",
          },
          {
            label: tl("CPU 均值"),
            value: avgCpu,
            maxValue: 100,
            color: "var(--chart-1)",
          },
        ]}
      />
    </section>
  )
}

export function InfraWorkbenchPage() {
  const tl = useUiText()
  const mobile = useIsMobile()
  const searchId = useId()

  const [range, setRange] = useState<AnalyticsRange>("7d")
  const [query, setQuery] = useState("")
  const [regionFilter, setRegionFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(
    null
  )
  const [scaledIds, setScaledIds] = useState<ReadonlySet<string>>(
    () => new Set()
  )

  const regionSummary = useMemo(() => {
    const map = new Map<
      string,
      { region: string; clusters: number; pods: number; peak: number }
    >()
    for (const row of clusterNodeRows) {
      const current = map.get(row.region) ?? {
        region: row.region,
        clusters: 0,
        pods: 0,
        peak: 0,
      }
      current.clusters += 1
      current.pods += row.podCount
      current.peak = Math.max(current.peak, clusterPeak(row))
      map.set(row.region, current)
    }
    return [...map.values()].sort((a, b) => b.peak - a.peak)
  }, [])

  const regions = useMemo(
    () => regionSummary.map((r) => r.region),
    [regionSummary]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const statusOrder = { warning: 0, busy: 1, healthy: 2 } as const
    return [...clusterNodeRows]
      .filter((row) => {
        if (regionFilter !== "all" && row.region !== regionFilter) return false
        if (statusFilter !== "all" && row.status !== statusFilter) return false
        if (!q) return true
        return (
          row.cluster.toLowerCase().includes(q) ||
          row.region.toLowerCase().includes(q) ||
          row.id.toLowerCase().includes(q)
        )
      })
      .sort(
        (a, b) =>
          statusOrder[a.status] - statusOrder[b.status] ||
          clusterPeak(b) - clusterPeak(a)
      )
  }, [query, regionFilter, statusFilter])

  const hasFilters =
    query.trim() !== "" || regionFilter !== "all" || statusFilter !== "all"

  const selectedCluster =
    clusterNodeRows.find((r) => r.id === selectedClusterId) ?? null

  const columns = useMemo(
    () =>
      wbCol.columns([
        wbCol.accessor("cluster", {
          header: tl("集群名称 / 区域"),
          cell: ({ row }) => (
            <>
              <button
                type="button"
                className="bill-row-id text-left financial-number hover:underline"
                onClick={() => setSelectedClusterId(row.original.id)}
              >
                {row.original.cluster}
              </button>
              <span className="bill-row-account">{row.original.region}</span>
            </>
          ),
        }),
        wbCol.accessor("cpuPct", {
          header: "CPU",
          cell: ({ getValue }) => <WorkbenchMeter value={getValue()} />,
        }),
        wbCol.accessor("memoryPct", {
          header: tl("内存"),
          cell: ({ getValue }) => <WorkbenchMeter value={getValue()} />,
        }),
        wbCol.accessor("gpuPct", {
          header: "GPU",
          cell: ({ getValue }) =>
            getValue() > 0 ? (
              <WorkbenchMeter value={getValue()} />
            ) : (
              <span className="text-muted-foreground">—</span>
            ),
        }),
        wbCol.accessor("podCount", {
          header: tl("Pod 数量"),
          cell: ({ getValue }) => (
            <span className="financial-number">{getValue()}</span>
          ),
        }),
        wbCol.accessor("status", {
          header: tl("状态"),
          cell: ({ row, getValue }) => {
            const val = getValue()
            const scaled = scaledIds.has(row.original.id)
            return (
              <StatusBadge
                tone={
                  scaled
                    ? "success"
                    : val === "healthy"
                      ? "success"
                      : val === "busy"
                        ? "info"
                        : "warning"
                }
                pulse={!scaled && val === "warning"}
              >
                {scaled
                  ? tl("已启用扩容")
                  : val === "healthy"
                    ? tl("健康")
                    : val === "busy"
                      ? tl("繁忙")
                      : tl("水位预警")}
              </StatusBadge>
            )
          },
        }),
        wbCol.display({
          id: "actions",
          header: tl("操作"),
          cell: ({ row }) => (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="bill-detail-action"
              aria-label={tl("查看 {{cluster}} 详情", {
                cluster: row.original.cluster,
              })}
              title={tl("查看详情")}
              onClick={() => setSelectedClusterId(row.original.id)}
            >
              <AppIcon icon={SolarEye} size={18} />
            </Button>
          ),
        }),
      ]),
    [scaledIds, tl]
  )

  const table = useDataTable({
    columns,
    data: filtered,
    getRowId: (row) => row.id,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  function resetFilters() {
    setQuery("")
    setRegionFilter("all")
    setStatusFilter("all")
    table.firstPage()
  }

  return (
    <div className="analytics-page">
      <div className="infra-wb-analytics">
        <AnalyticsTrendCard
          title={tl("计算集群资源利用率趋势")}
          description={tl("CPU、内存与 GPU 负载对比（%）")}
          labels={rangeDaysLabels[range]}
          series={systemLoadSeries[range]}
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

        <FrostCard
          className="chart-card"
          role="region"
          aria-label={tl("区域容量与峰值水位")}
        >
          <header className="chart-card-header">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2>{tl("区域容量与峰值水位")}</h2>
              {regionFilter !== "all" && (
                <Button
                  type="button"
                  size="small"
                  variant="ghost"
                  onClick={() => {
                    setRegionFilter("all")
                    table.firstPage()
                  }}
                >
                  {tl("显示全部区域")}
                </Button>
              )}
            </div>
            <p>{tl("点击区域条目可联动筛选下方集群明细")}</p>
          </header>

          <ul className="infra-wb-region-list">
            {regionSummary.map((item) => {
              const active = regionFilter === item.region
              return (
                <li key={item.region}>
                  <button
                    type="button"
                    className="infra-wb-region-btn"
                    aria-pressed={active}
                    onClick={() => {
                      table.firstPage()
                      setRegionFilter(active ? "all" : item.region)
                    }}
                  >
                    <div className="infra-wb-region-meta">
                      <span className="infra-wb-region-name financial-number">
                        {item.region}
                      </span>
                      <span className="infra-wb-region-sub financial-number">
                        {tl("{{clusters}} 集群 · {{pods}} Pods", {
                          clusters: item.clusters,
                          pods: item.pods,
                        })}
                      </span>
                    </div>
                    <MeterPlot
                      value={item.peak}
                      label={`${item.region} ${item.peak}%`}
                      color={meterColor(item.peak)}
                    />
                    <span className="infra-wb-region-peak financial-number">
                      {item.peak}%
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </FrostCard>
      </div>

      <FrostCard className="settings-register infra-wb-table">
        <div className="bills-toolbar">
          <div className="bills-toolbar-head">
            <span className="bills-toolbar-title">
              {tl("集群与节点实时负载")}
            </span>
          </div>
          <div className="bills-toolbar-fields" role="search">
            <div
              className="bills-search data-table-search field-surface"
              data-field-focus="quiet"
            >
              <label className="sr-only" htmlFor={searchId}>
                {tl("搜索集群名称或区域")}
              </label>
              <AppIcon icon={SolarSearch} size={16} />
              <Input
                embedded
                id={searchId}
                type="search"
                controlSize="dense"
                className="bills-search-input"
                value={query}
                onChange={(e) => {
                  table.firstPage()
                  setQuery(e.target.value)
                }}
                placeholder={tl("搜索集群名称或区域")}
              />
            </div>

            <div className="bills-selects">
              <Select
                value={regionFilter}
                onValueChange={(value) => {
                  table.firstPage()
                  setRegionFilter(value)
                }}
              >
                <SelectTrigger
                  size="dense"
                  aria-label={tl("按区域筛选")}
                  className="data-table-filter"
                  data-active={regionFilter !== "all" || undefined}
                >
                  <span className="bill-filter-label" aria-hidden="true">
                    {tl("区域")}：
                  </span>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" align="start">
                  <SelectItem value="all">{tl("全部")}</SelectItem>
                  {regions.map((region) => (
                    <SelectItem key={region} value={region}>
                      {region}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  table.firstPage()
                  setStatusFilter(value)
                }}
              >
                <SelectTrigger
                  size="dense"
                  aria-label={tl("按状态筛选")}
                  className="data-table-filter"
                  data-active={statusFilter !== "all" || undefined}
                >
                  <span className="bill-filter-label" aria-hidden="true">
                    {tl("状态：")}
                  </span>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper" align="start">
                  <SelectItem value="all">{tl("全部")}</SelectItem>
                  <SelectItem value="warning">{tl("水位预警")}</SelectItem>
                  <SelectItem value="busy">{tl("繁忙")}</SelectItem>
                  <SelectItem value="healthy">{tl("健康")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {hasFilters && (
              <Button
                className="bills-reset"
                type="button"
                variant="outline"
                size="dense"
                shape="workspace"
                onClick={resetFilters}
              >
                {tl("清除筛选")}
              </Button>
            )}
          </div>
        </div>

        <DataTable
          table={table}
          caption={tl("集群与节点实时负载")}
          columnAlign={wbAlign}
          rowHeaderColumn="cluster"
          selectAllLabel={tl("选择全部集群")}
          selectRowLabel={(row) => row.cluster}
          paginationLabel={tl("集群分页")}
          scrollHint={tl("横向滚动查看 CPU、内存、GPU 与 Pod 负载")}
          empty={
            <EmptyState
              icon={SolarCloud}
              title={tl("没有匹配的集群")}
              description={tl("更换集群名称、区域或状态再试。")}
              action={
                hasFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetFilters}
                  >
                    {tl("清除筛选")}
                  </Button>
                ) : null
              }
            />
          }
        />
      </FrostCard>

      <Drawer
        open={selectedCluster !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedClusterId(null)
        }}
        direction={mobile ? "bottom" : "right"}
        noBodyStyles
      >
        <DrawerContent>
          {selectedCluster && (
            <>
              <DrawerHeader>
                <div className="mb-1 flex items-center gap-2">
                  <StatusBadge
                    tone={
                      scaledIds.has(selectedCluster.id)
                        ? "success"
                        : selectedCluster.status === "healthy"
                          ? "success"
                          : selectedCluster.status === "busy"
                            ? "info"
                            : "warning"
                    }
                  >
                    {scaledIds.has(selectedCluster.id)
                      ? tl("已启用扩容")
                      : selectedCluster.status === "healthy"
                        ? tl("健康")
                        : selectedCluster.status === "busy"
                          ? tl("繁忙")
                          : tl("水位预警")}
                  </StatusBadge>
                  <span className="text-xs text-muted-foreground financial-number">
                    {selectedCluster.id}
                  </span>
                </div>
                <DrawerTitle className="financial-number">
                  {selectedCluster.cluster}
                </DrawerTitle>
                <DrawerDescription>
                  {selectedCluster.region} ·{" "}
                  {tl("{{count}} 个运行中 Pod", {
                    count: selectedCluster.podCount,
                  })}
                </DrawerDescription>
              </DrawerHeader>

              <div
                className="bill-drawer-body grid min-h-0 flex-1 content-start gap-4 overflow-y-auto px-4"
                data-vaul-no-drag=""
              >
                <div className="infra-wb-drawer-gauges">
                  <div className="infra-wb-drawer-gauge-row">
                    <div className="infra-wb-drawer-gauge-head">
                      <strong>CPU</strong>
                      <span className="financial-number">
                        {selectedCluster.cpuPct}% ·{" "}
                        {tl("余量 {{pct}}%", {
                          pct: 100 - selectedCluster.cpuPct,
                        })}
                      </span>
                    </div>
                    <Progress value={selectedCluster.cpuPct} />
                  </div>

                  <div className="infra-wb-drawer-gauge-row">
                    <div className="infra-wb-drawer-gauge-head">
                      <strong>{tl("内存")}</strong>
                      <span className="financial-number">
                        {selectedCluster.memoryPct}% ·{" "}
                        {tl("余量 {{pct}}%", {
                          pct: 100 - selectedCluster.memoryPct,
                        })}
                      </span>
                    </div>
                    <Progress value={selectedCluster.memoryPct} />
                  </div>

                  {selectedCluster.gpuPct > 0 && (
                    <div className="infra-wb-drawer-gauge-row">
                      <div className="infra-wb-drawer-gauge-head">
                        <strong>GPU</strong>
                        <span className="financial-number">
                          {selectedCluster.gpuPct}% ·{" "}
                          {tl("余量 {{pct}}%", {
                            pct: 100 - selectedCluster.gpuPct,
                          })}
                        </span>
                      </div>
                      <Progress value={selectedCluster.gpuPct} />
                    </div>
                  )}
                </div>

                <section className="bill-drawer-section">
                  <h3>{tl("节点与容量参数")}</h3>
                  <dl className="bill-drawer-rows">
                    <div>
                      <dt>{tl("集群编号")}</dt>
                      <dd className="financial-number">{selectedCluster.id}</dd>
                    </div>
                    <div>
                      <dt>{tl("部署区域")}</dt>
                      <dd className="financial-number">
                        {selectedCluster.region}
                      </dd>
                    </div>
                    <div>
                      <dt>{tl("运行中 Pod")}</dt>
                      <dd className="financial-number">
                        {selectedCluster.podCount}
                      </dd>
                    </div>
                    <div>
                      <dt>{tl("主要瓶颈维度")}</dt>
                      <dd className="financial-number">
                        {tl(bottleneckResource(selectedCluster))}{" "}
                        {clusterPeak(selectedCluster)}%
                      </dd>
                    </div>
                    <div>
                      <dt>{tl("弹性伸缩策略")}</dt>
                      <dd>
                        {scaledIds.has(selectedCluster.id)
                          ? tl("已开启自动扩容（演示）")
                          : selectedCluster.status === "warning"
                            ? tl("建议开启 HPA 扩容")
                            : tl("策略正常")}
                      </dd>
                    </div>
                  </dl>
                </section>

                {selectedCluster.status !== "healthy" && (
                  <div className="infra-wb-drawer-advice">
                    <div className="infra-wb-drawer-advice-head">
                      <AppIcon
                        icon={SolarShieldAlert}
                        size={15}
                        aria-hidden="true"
                      />
                      <span>{tl("容量调度建议")}</span>
                    </div>
                    <p>
                      {selectedCluster.gpuPct >= 85
                        ? tl(
                            "GPU 推理节点已接近饱和，建议开启弹性 HPA 扩容并将低优先级批处理任务错峰调度。"
                          )
                        : tl(
                            "当前计算节点处于高水位区间，建议预留 20% 冗余节点以应对高峰突发流量。"
                          )}
                    </p>
                  </div>
                )}
              </div>

              <DrawerFooter>
                {selectedCluster.status !== "healthy" &&
                  !scaledIds.has(selectedCluster.id) && (
                    <Button
                      type="button"
                      onClick={() => {
                        setScaledIds(
                          (prev) => new Set([...prev, selectedCluster.id])
                        )
                        toast.success(
                          tl("已为 {{cluster}} 启用弹性扩容策略（演示）", {
                            cluster: selectedCluster.cluster,
                          })
                        )
                      }}
                    >
                      <AppIcon
                        icon={SolarCheck}
                        data-icon="inline-start"
                        aria-hidden
                      />
                      {tl("启用弹性扩容")}
                    </Button>
                  )}
                <DrawerClose asChild>
                  <Button type="button" variant="outline">
                    {tl("关闭")}
                  </Button>
                </DrawerClose>
              </DrawerFooter>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  )
}
