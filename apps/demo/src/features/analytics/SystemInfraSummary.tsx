import { SparklineKpiCard } from "@/features/settings/SettingsSummaryVisuals"
import { useUiText } from "@/lib/i18n/use-ui-text"
import {
  clusterNodeRows,
  rangeDaysLabels,
  systemLoadSeries,
} from "./analytics-data"
import "../settings/settings-table.css"

export function SystemInfraSummary() {
  const tl = useUiText()
  const totalPods = clusterNodeRows.reduce((s, r) => s + r.podCount, 0)
  const avgCpu = Math.round(
    clusterNodeRows.reduce((s, r) => s + r.cpuPct, 0) / clusterNodeRows.length
  )
  const avgMem = Math.round(
    clusterNodeRows.reduce((s, r) => s + r.memoryPct, 0) /
      clusterNodeRows.length
  )
  const peakGpu = Math.max(...clusterNodeRows.map((r) => r.gpuPct))
  const healthyClusters = clusterNodeRows.filter(
    (r) => r.status === "healthy"
  ).length

  const warningCount = clusterNodeRows.filter(
    (row) => row.status === "warning"
  ).length
  const busyCount = clusterNodeRows.filter(
    (row) => row.status === "busy"
  ).length
  const peakCpu = Math.max(...clusterNodeRows.map((row) => row.cpuPct))
  const peakMem = Math.max(...clusterNodeRows.map((row) => row.memoryPct))
  const gpuRows = clusterNodeRows.filter((row) => row.gpuPct > 0)
  const avgGpu = gpuRows.length
    ? Math.round(
        gpuRows.reduce((sum, row) => sum + row.gpuPct, 0) / gpuRows.length
      )
    : 0

  const podBars = clusterNodeRows.map((r) => ({
    label: r.cluster,
    value: r.podCount,
  }))
  const cpuTrend = (systemLoadSeries["7d"][0]?.values ?? []).map((v, i) => ({
    label: rangeDaysLabels["7d"][i] ?? `D${i + 1}`,
    value: v,
  }))
  const memTrend = (systemLoadSeries["7d"][1]?.values ?? []).map((v, i) => ({
    label: rangeDaysLabels["7d"][i] ?? `D${i + 1}`,
    value: v,
  }))
  const gpuTrend = (systemLoadSeries["7d"][2]?.values ?? []).map((v, i) => ({
    label: rangeDaysLabels["7d"][i] ?? `D${i + 1}`,
    value: v,
  }))

  return (
    <section
      className="settings-summary-grid overview-kpis"
      data-cols="4"
      aria-label={tl("系统资源概况")}
    >
      <SparklineKpiCard
        featured
        label={tl("运行中 Pod")}
        value={totalPods}
        formatHoverValue={(v) => `${v} Pods`}
        badge={`${tl("健康集群")} ${healthyClusters}/${clusterNodeRows.length}`}
        badgeTone="success"
        note={tl("按集群分布 · 繁忙 {{busy}} · 预警 {{warning}}", {
          busy: busyCount,
          warning: warningCount,
        })}
        data={podBars}
        variant="bar"
        color="var(--chart-1)"
      />

      <SparklineKpiCard
        label={tl("集群平均 CPU 水位")}
        value={`${avgCpu}%`}
        formatHoverValue={(v) => `${v}%`}
        badge={tl("峰值 {{value}}%", { value: peakCpu })}
        badgeTone="info"
        note={tl("近 7 日 CPU 利用率")}
        data={cpuTrend}
        variant="line"
        color="var(--chart-2)"
      />

      <SparklineKpiCard
        label={tl("集群平均内存水位")}
        value={`${avgMem}%`}
        formatHoverValue={(v) => `${v}%`}
        badge={tl("峰值 {{value}}%", { value: peakMem })}
        badgeTone={avgMem >= 80 ? "warning" : "success"}
        note={tl("近 7 日内存利用率")}
        data={memTrend}
        variant="area"
        color="var(--chart-3)"
      />

      <SparklineKpiCard
        label={tl("GPU 推理节点峰值")}
        value={`${peakGpu}%`}
        formatHoverValue={(v) => `${v}%`}
        badge={tl("{{count}} 个推理集群", { count: gpuRows.length })}
        badgeTone="warning"
        note={tl("近 7 日负载 · 当前均值 {{value}}%", { value: avgGpu })}
        data={gpuTrend}
        variant="line"
        color="var(--chart-warning)"
      />
    </section>
  )
}
