import { clusterAlign, useClusterColumns } from "./use-cluster-columns"
import { useMemo, useState } from "react"

import { DataTable } from "@marismoon/ui/shared/DataTable"
import { FrostCard } from "@marismoon/ui/shared/FrostCard"
import { StatusBadge } from "@marismoon/ui/shared/StatusBadge"
import {
  createDataTableColumns,
  useDataTable,
} from "@marismoon/ui/shared/use-data-table"
import {
  RingKpiCard,
  SparklineKpiCard,
} from "@/features/settings/SettingsSummaryVisuals"
import { useUiText } from "@/lib/i18n/use-ui-text"
import { AnalyticsBarCard, AnalyticsTrendCard } from "./AnalyticsCharts"
import {
  clusterNodeRows,
  rangeDaysLabels,
  serviceSlaRows,
  systemLoadSeries,
  type AnalyticsRange,
  type ServiceSlaRow,
} from "./analytics-data"

import "../bills/components/bills-controls.css"
import "../bills/components/bills-table.css"
import "../settings/settings-table.css"
import "./analytics.css"

const slaCol = createDataTableColumns<ServiceSlaRow>()
const slaAlign = {
  availabilityPct: "end",
  errorBudgetLeftPct: "end",
  mttrMin: "end",
  incidents30d: "end",
} as const

export { SystemInfraSummary } from "./SystemInfraSummary"

export function SystemInfraPage() {
  const tl = useUiText()
  const [range, setRange] = useState<AnalyticsRange>("7d")

  const columns = useClusterColumns()

  const table = useDataTable({
    columns,
    data: clusterNodeRows,
    getRowId: (row) => row.id,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  return (
    <div className="analytics-page">
      <div className="analytics-toolbar-row">
        <div
          className="analytics-range-pills"
          role="group"
          aria-label={tl("时间范围")}
        >
          {(
            [
              ["7d", "近 7 天"],
              ["30d", "近 30 天"],
              ["90d", "近 90 天"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="analytics-range-btn"
              aria-pressed={range === key}
              onClick={() => setRange(key)}
            >
              {tl(label)}
            </button>
          ))}
        </div>
      </div>

      <div className="analytics-charts-grid">
        <AnalyticsTrendCard
          title={tl("计算集群资源利用率趋势")}
          description={tl("CPU、内存与 GPU 负载对比（%）")}
          labels={rangeDaysLabels[range]}
          series={systemLoadSeries[range]}
          unit="%"
        />
        <AnalyticsBarCard
          title={tl("各集群工作负载分布")}
          description={tl("运行中 Pod 实例数")}
          items={clusterNodeRows.map((r) => ({
            label: r.cluster,
            value: r.podCount,
          }))}
        />
      </div>

      <FrostCard className="settings-register analytics-cluster-table">
        <DataTable
          renderToolbar={(exportButton) => (
            <div className="bills-toolbar">
              <div className="bills-toolbar-head">
                <span className="bills-toolbar-title">
                  {tl("集群与节点实时负载")}
                </span>
                {exportButton}
              </div>
            </div>
          )}
          exportable
          table={table}
          caption={tl("集群与节点实时负载")}
          columnAlign={clusterAlign}
          rowHeaderColumn="cluster"
          selectAllLabel={tl("选择全部集群")}
          selectRowLabel={(row) => row.cluster}
          paginationLabel={tl("集群分页")}
          empty={null}
        />
      </FrostCard>
    </div>
  )
}

export function SystemSlaSummary() {
  const tl = useUiText()
  const avgAvail = Number(
    (
      serviceSlaRows.reduce((s, r) => s + r.availabilityPct, 0) /
      serviceSlaRows.length
    ).toFixed(2)
  )
  const avgBudget = Math.round(
    serviceSlaRows.reduce((s, r) => s + r.errorBudgetLeftPct, 0) /
      serviceSlaRows.length
  )
  const avgMttr = Math.round(
    serviceSlaRows.reduce((s, r) => s + r.mttrMin, 0) / serviceSlaRows.length
  )
  const healthyCount = serviceSlaRows.filter(
    (r) => r.status === "healthy"
  ).length

  const availTrend = [
    { label: "11/20", value: 99.91 },
    { label: "11/21", value: 99.94 },
    { label: "11/22", value: 99.96 },
    { label: "11/23", value: 99.89 },
    { label: "11/24", value: 99.93 },
    { label: "11/25", value: 99.95 },
    { label: "11/26", value: avgAvail },
  ]
  const mttrBars = serviceSlaRows.map((r) => ({
    label: tl(r.service),
    value: r.mttrMin,
  }))

  return (
    <section
      className="settings-summary-grid"
      data-cols="3"
      aria-label={tl("稳定性与 SLA 概况")}
    >
      <SparklineKpiCard
        featured
        label={tl("综合服务可用性")}
        value={`${avgAvail}%`}
        formatHoverValue={(v) => `${v.toFixed(2)}%`}
        badge={`${tl("达标服务")} ${healthyCount}/${serviceSlaRows.length}`}
        badgeTone="success"
        note={tl("Tier 0 核心账务与认证服务均高于 99.95% SLA")}
        data={availTrend}
        variant="line"
        color="var(--chart-positive)"
      />

      <RingKpiCard
        label={tl("核心服务剩余错误预算")}
        value={`${avgBudget}%`}
        badge={avgBudget >= 50 ? tl("预算健康") : tl("消耗偏快")}
        badgeTone={avgBudget >= 50 ? "success" : "warning"}
        note={tl("多环展示各核心服务当月剩余错误预算")}
        rings={serviceSlaRows.slice(0, 3).map((r, i) => ({
          label: tl(r.service),
          value: r.errorBudgetLeftPct,
          maxValue: 100,
          color: `var(--chart-${i + 1})`,
        }))}
      />

      <SparklineKpiCard
        label={tl("平均恢复耗时 MTTR")}
        value={`${avgMttr} min`}
        formatHoverValue={(v) => `${v} min`}
        badge="-14%"
        badgeTone="info"
        note={tl("悬停柱状查看各核心服务平均故障恢复耗时")}
        data={mttrBars}
        variant="bar"
        color="var(--chart-2)"
      />
    </section>
  )
}

export function SystemSlaPage() {
  const tl = useUiText()

  const columns = useMemo(
    () =>
      slaCol.columns([
        slaCol.accessor("service", {
          header: tl("核心服务 / 等级"),
          cell: ({ row }) => (
            <>
              <span className="bill-row-id">{tl(row.original.service)}</span>
              <span className="bill-row-account">{row.original.tier}</span>
            </>
          ),
        }),
        slaCol.accessor("availabilityPct", {
          header: tl("30 日可用性"),
          cell: ({ row }) => (
            <>
              <span className="font-semibold financial-number">
                {row.original.availabilityPct}%
              </span>
              <span className="bill-row-account financial-number">
                {tl("目标")} {row.original.targetPct}%
              </span>
            </>
          ),
        }),
        slaCol.accessor("errorBudgetLeftPct", {
          header: tl("剩余错误预算"),
          cell: ({ getValue }) => (
            <span className="financial-number">{getValue()}%</span>
          ),
        }),
        slaCol.accessor("mttrMin", {
          header: "MTTR",
          cell: ({ getValue }) => (
            <span className="financial-number">{getValue()} min</span>
          ),
        }),
        slaCol.accessor("incidents30d", {
          header: tl("30 日事件数"),
          cell: ({ getValue }) => (
            <span className="financial-number">{getValue()}</span>
          ),
        }),
        slaCol.accessor("status", {
          header: tl("状态"),
          cell: ({ getValue }) => (
            <StatusBadge
              tone={getValue() === "healthy" ? "success" : "warning"}
            >
              {getValue() === "healthy" ? tl("达标") : tl("预算预警")}
            </StatusBadge>
          ),
        }),
      ]),
    [tl]
  )

  const table = useDataTable({
    columns,
    data: serviceSlaRows,
    getRowId: (row) => row.id,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  return (
    <div className="analytics-page">
      <FrostCard className="settings-register analytics-sla-table">
        <DataTable
          renderToolbar={(exportButton) => (
            <div className="bills-toolbar">
              <div className="bills-toolbar-head">
                <span className="bills-toolbar-title">
                  {tl("核心服务 SLA 与错误预算")}
                </span>
                {exportButton}
              </div>
            </div>
          )}
          exportable
          table={table}
          caption={tl("核心服务 SLA 与错误预算")}
          columnAlign={slaAlign}
          rowHeaderColumn="service"
          selectAllLabel={tl("选择全部服务")}
          selectRowLabel={(row) => tl(row.service)}
          paginationLabel={tl("服务分页")}
          empty={null}
        />
      </FrostCard>
    </div>
  )
}
