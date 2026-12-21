import { expect, test } from "./fixtures"

for (const [width, height] of [
  [1440, 900],
  [390, 844],
] as const) {
  test(`${width}px ⌘K 和 Ctrl K 打开与关闭命令面板，并恢复焦点`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height })
    await page.goto("/bills")
    const search = page.getByRole("searchbox", { name: "搜索账单" })
    const dialog = page.getByRole("dialog", { name: "搜索页面" })
    await search.fill("BL-")
    for (const key of ["Meta+k", "Control+k"]) {
      await page.keyboard.press(key)
      await expect(dialog.getByRole("combobox")).toBeFocused()
      await page.keyboard.press(key)
      await expect(dialog).toBeHidden()
      await expect(search).toBeFocused()
      await expect(search).toHaveValue("BL-")
    }
  })

  test(`${width}px 排行图提示含标题、系列及单位，保持在视口内`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/analytics/platform-overview")
    const title = "功能模块使用渗透率"
    const plot = page.getByRole("group", { name: title }).locator(".chart-plot")
    await plot.scrollIntoViewIfNeeded()
    await expect(
      plot.locator("svg > g[style*='crosshair']").first()
    ).toBeVisible()
    const box = await plot.boundingBox()
    await plot.hover({
      position: { x: box!.width * 0.65, y: box!.height * 0.3 },
    })
    const panel = page.locator('[data-slot="chart-tooltip-panel"]')
    await expect(panel).toContainText(title)
    await expect(panel).toContainText("%")
    await expect(panel).toBeInViewport({ ratio: 1 })
  })
}

test.describe("触摸图表", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  })

  for (const title of ["供应商出账趋势", "Top 5 云账号", "采集任务热力"]) {
    test(`${title} 点按后保留读数并自动收起`, async ({ page }) => {
      await page.goto("/overview")
      const plot = page
        .getByRole("group", { name: title, exact: true })
        .locator(".chart-plot")
      await plot.scrollIntoViewIfNeeded()
      if (title === "采集任务热力") {
        await plot.locator("rect[fill-opacity]").nth(10).tap()
      } else {
        await expect(
          plot.locator("svg g[style*='crosshair']").first()
        ).toBeVisible()
        const box = await plot.boundingBox()
        await plot.tap({
          position: { x: box!.width * 0.65, y: box!.height * 0.3 },
        })
      }
      const panel = page.locator('[data-slot="chart-tooltip-panel"]')
      await expect(panel).toBeVisible()
      await expect(panel).toHaveText(/\d/)
      await expect(panel).toBeHidden()
    })
  }
})
