import { expect, test } from "./fixtures"

for (const [width, height] of [
  [390, 844],
  [1440, 900],
] as const) {
  test.describe(`${width}px 字号`, () => {
    test.use({ viewport: { width, height }, reducedMotion: "reduce" })

    test("验证码仅允许第三方透明输入层使用 32px", async ({ page }) => {
      await page.goto("/settings/components/form")
      const input = page.locator("input[data-slot=input-otp]").first()
      await input.fill("123")
      // input-otp sizes its transparent input to the slot height. Only the
      // separate, visible digits should use the responsive control scale.
      await expect(input).toHaveCSS("color", "rgba(0, 0, 0, 0)")
      await expect(input).toHaveCSS("font-size", "32px")
      const digit = page.locator("[data-slot=input-otp-slot]").first()
      await expect(digit).toHaveText("1")
      await expect(digit).toHaveCSS(
        "font-size",
        width === 390 ? "16px" : "13px"
      )
    })

    test("图表维度和实时端点使用说明字号", async ({ page }) => {
      await page.goto("/overview")
      const labels = page.locator("svg text").filter({
        hasText: /^(采集完成|解析成功|凭证齐全|按时出账|金额一致)$/,
      })
      await expect(labels).toHaveCount(5)
      for (const label of await labels.all()) {
        await expect(label).toHaveCSS("font-size", "12px")
      }
      await page.goto("/settings/components/charts")
      const reading = page
        .locator("svg text")
        .filter({ hasText: /\d+\.\d ms$/ })
      await expect(reading).toHaveCSS("font-size", "12px")
    })

    test("账单角标与明细表金额分别使用说明和控件字号", async ({ page }) => {
      await page.goto("/bills")
      const pills = page.locator(".bills-totals .settings-kpi-pill")
      await expect(pills).toHaveCount(4)
      for (const pill of await pills.all()) {
        await expect(pill).toHaveCSS("font-size", "12px")
      }
      for (const column of ["issuedAmount", "estimatedAmount"]) {
        await expect(
          page.locator(`tbody [data-column="${column}"]`).first()
        ).toHaveCSS("font-size", "13px")
      }
    })

    test("币种汇总标题与角标保持单行，账期卡保留原间距", async ({ page }) => {
      await page.goto("/bills")
      const rows = page.locator(".bills-totals .settings-kpi-label-row")
      await expect(rows).toHaveCount(4)
      await page.evaluate(() => document.fonts.ready)
      for (const currency of ["CNY", "USD", "EUR"]) {
        const row = rows.filter({ hasText: currency })
        const label = row.locator(".settings-summary-label")
        const badge = row.locator(".settings-kpi-pill")
        await expect(badge).toHaveText(currency)
        const lines = await label.evaluate((el) => {
          const range = document.createRange()
          range.selectNodeContents(el)
          return range.getClientRects().length
        })
        expect(lines, currency).toBe(1)
        await expect(row).toHaveCSS(
          "column-gap",
          width === 1440 ? "4px" : "8px"
        )
      }
      await expect(rows.filter({ hasText: "账单数量" })).toHaveCSS(
        "column-gap",
        "8px"
      )
    })
  })
}
