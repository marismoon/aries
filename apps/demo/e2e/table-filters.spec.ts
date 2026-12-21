import type { Locator } from "@playwright/test"
import { expect, test } from "./fixtures"

function bounds(locator: Locator) {
  return locator.evaluate((el) => {
    const { left, right, top, bottom } = el.getBoundingClientRect()
    return { left, right, top, bottom }
  })
}

test("清除筛选同时重置搜索、全部筛选条件和账单页码", async ({ page }) => {
  await page.goto("/bills")
  const search = page.getByRole("searchbox", { name: "搜索账单" })
  const reset = page.getByRole("button", { name: "清除筛选", exact: true })
  const previous = page.getByRole("button", { name: "上一页", exact: true })
  await expect(search).toBeVisible()
  await expect(reset).toHaveCount(0)
  await search.fill("   ")
  await expect(reset).toHaveCount(0)

  await search.fill("BL-")
  await expect(reset).toBeVisible()
  await page.getByRole("button", { name: "下一页", exact: true }).click()
  await expect(previous).toBeEnabled()
  await reset.click()
  await expect(previous).toBeDisabled()
  await expect(search).toHaveValue("")
  await expect(search).toBeFocused()
  await expect(reset).toHaveCount(0)

  for (const [name, option] of [
    ["供应商", "阿里云"],
    ["状态", "差异待确认"],
    ["币种", "CNY"],
  ] as const) {
    await page.getByRole("combobox", { name, exact: true }).click()
    await page.getByRole("option", { name: option, exact: true }).click()
    await expect(reset).toBeVisible()
  }
  await search.fill("生产账号")
  await reset.click()
  await expect(search).toHaveValue("")
  await expect(
    page.locator("[data-slot=table-filters] [data-slot=select-value]")
  ).toHaveText(["全部", "全部", "全部"])
  await expect(reset).toHaveCount(0)
})

for (const [width, height] of [
  [1440, 900],
  [1024, 768],
  [390, 844],
] as const) {
  test(`${width}px 清除筛选紧跟币种，导出独立靠右`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto("/bills")
    await page.getByRole("searchbox", { name: "搜索账单" }).fill("AWS")
    const fields = page.getByRole("search", { name: "账单搜索与筛选" })
    const group = fields.locator("[data-slot=table-filters]")
    const reset = group.getByRole("button", { name: "清除筛选", exact: true })
    const currency = group.getByRole("combobox", { name: "币种", exact: true })
    const download = fields.getByRole("button", { name: "导出", exact: true })
    await expect(reset).toBeVisible()
    await expect(reset).toHaveCSS("font-size", "13px")
    await expect(reset).toHaveCSS("font-weight", "500")
    await expect(reset).toHaveCSS("box-shadow", "none")
    await expect(reset).toHaveCSS("border-width", "0px")
    await page.evaluate(() => document.fonts.ready)
    const [box, clear, last, action] = await Promise.all([
      bounds(fields),
      bounds(reset),
      bounds(currency),
      bounds(download),
    ])
    const gap = await group.evaluate((el) =>
      parseFloat(getComputedStyle(el).columnGap)
    )
    expect(clear.left - last.right).toBeCloseTo(gap, 0)
    expect(clear.top).toBeCloseTo(last.top, 0)
    expect(action.right).toBeCloseTo(box.right, 0)
    expect(clear.right).toBeLessThan(action.left)
    // Export uses the smaller button size and aligns to the bottom on narrow screens.
    expect(action.top).toBeGreaterThanOrEqual(clear.top)
    expect(action.bottom).toBeLessThanOrEqual(clear.bottom)
  })
}

for (const path of [
  "/settings/org/members",
  "/settings/org/departments",
  "/settings/security/audit-log",
  "/settings/integrations/apps",
  "/settings/integrations/bots",
  "/analytics/system-infra-workbench",
  "/analytics/system-infra-inspection",
  "/analytics/platform-overview",
  "/analytics/platform-tenants",
  "/analytics/cost-overview",
  "/analytics/cost-allocation",
  "/analytics/backend-api",
  "/notifications/center",
  "/notifications/rules",
  "/notifications/logs",
]) {
  test(`${path} 表格搜索可在筛选组内清除`, async ({ page }) => {
    await page.goto(path)
    const fields = page.locator(".bills-toolbar-fields")
    const search = fields.getByRole("searchbox")
    const clear = fields.getByRole("button", { name: "清除筛选", exact: true })
    await search.fill("  ")
    await expect(clear).toHaveCount(0)
    await search.fill("no-matching-record")
    await expect(fields.locator('[data-slot="table-filters"]')).toContainText(
      "清除筛选"
    )
    await expect(clear).toHaveCSS("font-size", "13px")
    await clear.click()
    await expect(search).toHaveValue("")
    await expect(clear).toHaveCount(0)
  })
}

test("告警规则仅选择级别时也可清除", async ({ page }) => {
  await page.goto("/notifications/rules")
  const severity = page.getByRole("combobox", { name: "按级别筛选" })
  await severity.click()
  await page.getByRole("option", { name: "严重", exact: true }).click()
  const clear = page.getByRole("button", { name: "清除筛选", exact: true })
  await clear.click()
  await expect(severity).toContainText("全部")
  await expect(clear).toHaveCount(0)
})

test("窄屏关联成员清除筛选时不挤压添加和导出", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/settings/org/roles")
  await page
    .getByRole("region", { name: "角色目录" })
    .getByRole("button", { name: /^财务管理员/ })
    .click()
  await page.getByRole("tab", { name: "关联成员" }).click()
  const fields = page.locator(".bills-toolbar-fields")
  const search = fields.getByRole("searchbox")
  const actions = fields.locator(".bills-toolbar-actions")
  const initial = await bounds(actions)
  await search.fill("test")
  const clear = fields.getByRole("button", { name: "清除筛选", exact: true })
  await expect(clear).toBeVisible()
  const current = await bounds(actions)
  expect(current.right - current.left).toBeCloseTo(initial.right - initial.left)
  expect(current.right).toBeCloseTo((await bounds(fields)).right)
  expect((await bounds(clear)).right).toBeLessThan(current.left)
  await clear.click()
  await expect(search).toHaveValue("")
  await expect(clear).toHaveCount(0)
})
