import { useCallback, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { FrostCard } from "@marismoon/ui/shared/FrostCard"
import { EmptyState } from "@marismoon/ui/shared/EmptyState"
import { SparklineKpiCard } from "@/features/settings/SettingsSummaryVisuals"
import { SolarCircleAlert } from "@marismoon/ui/icons"
import { Button } from "@marismoon/ui/ui/button"
import { Skeleton } from "@marismoon/ui/ui/skeleton"
import { formatCurrency } from "@marismoon/ui/lib/format"
import { demoPeriod, demoPeriodLabel } from "@/shared/mocks/period"
import { currencySchema, type Bill } from "@/shared/types/billing"
import { BillDrawer } from "./components/BillDrawer"
import { BillsTable } from "./components/BillsTable"
import { sumBillsByCurrency, useBillsDemo } from "./hooks/useBillsDemo"
import "../settings/settings-table.css"
import "./bills.css"
import { useUiText } from "@/lib/i18n/use-ui-text"

export function BillsBreadcrumbDetail() {
  const tl = useUiText()

  return (
    <>
      <span aria-hidden="true">·</span>
      <time className="financial-number" dateTime={demoPeriod}>
        {tl("{{demoPeriodLabel}}账期", {
          demoPeriodLabel: tl(demoPeriodLabel),
        })}
      </time>
    </>
  )
}

export function BillsTotals() {
  const tl = useUiText()

  const { t } = useTranslation()
  const bills = useBillsDemo()
  const byVendor = useMemo(() => {
    const groups = Map.groupBy(bills.rows, (bill) => bill.vendor)
    return bills.vendors.map((vendor) => {
      const rows = groups.get(vendor) ?? []
      return {
        label: tl(vendor),
        count: rows.length,
        totals: sumBillsByCurrency(rows),
      }
    })
  }, [bills.rows, bills.vendors, tl])
  const placeholder = bills.error ? (
    "—"
  ) : bills.loading ? (
    <Skeleton className="h-6 w-24" />
  ) : null

  return (
    <section
      className="bills-totals settings-summary-grid overview-kpis"
      data-cols="4"
      aria-label={t("bills.issuedByCurrency")}
      aria-busy={bills.loading}
    >
      {currencySchema.options.map((currency, index) => (
        <SparklineKpiCard
          key={currency}
          featured={currency === "CNY"}
          label={tl("{{currency}} 合计已出账", { currency })}
          value={
            placeholder ?? formatCurrency(bills.totals[currency], currency)
          }
          formatHoverValue={(value) => formatCurrency(value, currency)}
          badge={currency}
          note={tl("按供应商汇总原币金额")}
          data={byVendor.map(({ label, totals }) => ({
            label,
            value: totals[currency],
          }))}
          variant="bar"
          color={`var(--chart-${index + 1})`}
        />
      ))}
      <SparklineKpiCard
        label={tl("账单数量")}
        value={placeholder ?? bills.count}
        badge={demoPeriod}
        note={tl("按供应商统计全部账单")}
        data={byVendor.map(({ label, count }) => ({ label, value: count }))}
        variant="bar"
        color="var(--chart-4)"
      />
    </section>
  )
}

export function BillsPage() {
  const tl = useUiText()

  const { t } = useTranslation()
  const bills = useBillsDemo()
  const [selected, setSelected] = useState<Bill | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const panelTrigger = useRef<HTMLButtonElement>(null)

  // Stable, so the table's columns (and the row buttons) are not rebuilt.
  const showBill = useCallback((bill: Bill, trigger: HTMLButtonElement) => {
    panelTrigger.current = trigger
    setSelected(bill)
    setDrawerOpen(true)
  }, [])

  function restorePanelFocus(event: Event) {
    if (panelTrigger.current?.isConnected) {
      event.preventDefault()
      panelTrigger.current.focus({ preventScroll: true })
    }
  }

  return (
    <>
      <FrostCard
        className="bills-register"
        role="region"
        aria-labelledby="bills-register-heading"
      >
        <h2 id="bills-register-heading" className="sr-only">
          {t("bills.register")}
        </h2>
        {bills.error ? (
          <div role="alert">
            <EmptyState
              icon={SolarCircleAlert}
              title={tl("账单加载失败")}
              description={tl("请检查网络后重试。")}
              action={
                <Button variant="outline" onClick={bills.retry}>
                  {tl("重试")}
                </Button>
              }
            />
          </div>
        ) : bills.loading ? (
          <div
            className="bills-loading"
            role="status"
            aria-label={tl("正在加载账单")}
          >
            <Skeleton className="h-5 w-24 rounded-md" />
            <div className="bills-loading-filters">
              <Skeleton className="h-8 w-60 rounded-full" />
              <Skeleton className="h-8 w-28 rounded-full" />
              <Skeleton className="h-8 w-24 rounded-full" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
            <div className="bills-loading-rows">
              {Array.from({ length: 8 }, (_, row) => (
                <div key={row} className="bills-loading-row">
                  <Skeleton className="size-4 rounded-md" />
                  <div className="grid gap-1.5">
                    <Skeleton className="h-3.5 w-28 rounded-md" />
                    <Skeleton className="h-3 w-40 rounded-md" />
                  </div>
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-3.5 w-16 rounded-md" />
                  <Skeleton className="h-5 w-12 rounded-full" />
                  <Skeleton className="h-3.5 w-24 rounded-md" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <BillsTable
            rows={bills.rows}
            filters={bills.filters}
            vendors={bills.vendors}
            onFilterChange={bills.setFilters}
            onShowBill={showBill}
            onReset={bills.resetFilters}
          />
        )}
      </FrostCard>

      <BillDrawer
        bill={selected}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onCloseAutoFocus={restorePanelFocus}
      />
    </>
  )
}
