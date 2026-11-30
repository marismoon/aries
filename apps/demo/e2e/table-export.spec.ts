import { readFile } from "node:fs/promises"
import { expect, test } from "./fixtures"

test("月账单按当前页、所选字段和文件名下载", async ({ page }) => {
  await page.goto("/bills")
  const table = page.getByRole("table")
  await expect(table).toBeVisible()
  await page.getByRole("button", { name: "下一页" }).last().click()
  const periods = await table
    .locator('tbody [data-column="period"]')
    .allTextContents()
  expect(periods.length).toBeGreaterThan(0)

  const trigger = page.getByRole("button", { name: "导出", exact: true })
  await trigger.click()
  const dialog = page.getByRole("dialog", { name: "表格导出配置" })
  const fields = dialog.getByLabel("导出字段", { exact: true })
  await fields.click()
  const options = page.getByRole("listbox")
  await expect(options).toHaveAttribute("aria-multiselectable", "true")
  await expect(options.getByRole("option", { name: "操作" })).toHaveCount(0)
  for (const option of await options.getByRole("option").all()) {
    await option.click()
  }
  await page.keyboard.press("Escape")
  const download = dialog.getByRole("button", { name: "下载文件" })
  await expect(download).toBeDisabled()
  await fields.click()
  await options.getByRole("option", { name: "账期", exact: true }).click()
  await page.keyboard.press("Escape")
  await dialog.getByLabel("文件名").fill("billing-periods")
  await dialog.getByLabel("导出格式").click()
  await page.getByRole("option", { name: "TSV" }).click()
  await dialog.getByRole("checkbox", { name: "包含表头" }).uncheck()
  const pending = page.waitForEvent("download")
  await download.click()
  const file = await pending
  expect(file.suggestedFilename()).toBe("billing-periods.tsv")
  expect(await readFile((await file.path())!, "utf8")).toBe(
    "\uFEFF" + periods.map((period) => `"${period}"`).join("\r\n")
  )
  await expect(trigger).toBeFocused()
})

test("英文手机上的预览表格导出独立的编辑值", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => localStorage.setItem("aries-language", "en"))
  await page.goto("/settings/components/data")
  const example = page
    .locator('[data-slot="example"]')
    .filter({
      has: page.getByRole("spinbutton"),
    })
    .filter({ has: page.getByRole("table") })
    .first()
  await example.getByRole("spinbutton").first().fill("7")
  await example.getByRole("button", { name: "Export", exact: true }).click()
  const dialog = page.getByRole("dialog", { name: "Table export settings" })
  await expect(dialog).toBeVisible()
  const bounds = await dialog.boundingBox()
  expect(bounds!.x).toBeGreaterThanOrEqual(0)
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(390)
  const pending = page.waitForEvent("download")
  await dialog.getByRole("button", { name: "Download file" }).click()
  const file = await pending
  expect(await readFile((await file.path())!, "utf8")).toContain(
    '"Wireless Mouse","7","$29.99"'
  )
})

test("权限矩阵及关联成员各自导出当前表的数据", async ({ page }) => {
  await page.goto("/settings/org/roles")
  await page.getByRole("button", { name: "权限矩阵", exact: true }).click()
  const matrix = page.getByRole("table", { name: "权限矩阵" })
  await expect(matrix).toBeVisible()
  const trigger = page.getByRole("button", { name: "导出", exact: true })
  await trigger.click()
  const dialog = page.getByRole("dialog", { name: "表格导出配置" })
  await expect(dialog.getByLabel("文件名")).toHaveValue("权限矩阵")
  const pending = page.waitForEvent("download")
  await dialog.getByRole("button", { name: "下载文件" }).click()
  const file = await pending
  const csv = await readFile((await file.path())!, "utf8")
  expect(csv).toContain('"已授权"')
  expect(csv).toContain('"未授权"')

  await matrix.getByRole("button", { name: /^财务管理员/ }).click()
  await page.getByRole("tab", { name: "关联成员" }).click()
  await expect(page.getByRole("table", { name: "关联成员" })).toBeVisible()
  await trigger.click()
  await expect(dialog.getByLabel("文件名")).toHaveValue("关联成员")
})
