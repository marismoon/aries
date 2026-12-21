import { expect, test } from "./fixtures"

test("锁屏拒绝空密码与错误密码，接受登录页的演示密码", async ({ page }) => {
  await page.goto("/login")
  const password = await page.getByLabel("密码", { exact: true }).inputValue()
  await page.goto("/overview")
  await page.getByRole("button", { name: "当前账号菜单", exact: true }).click()
  await page.getByRole("button", { name: "锁屏", exact: true }).click()
  const lock = page.getByRole("dialog", { name: "屏幕已锁定" })
  await expect(lock).toBeVisible()
  await page.reload()
  await expect(lock).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(lock).toBeVisible()
  await lock.getByRole("button", { name: "退出登录" }).focus()
  await page.keyboard.press("Tab")
  await expect(lock.getByLabel("输入密码解锁当前工作台")).toBeFocused()
  await page.goto("/login")
  await expect(lock).toBeVisible()
  const submit = lock.getByRole("button", { name: "解锁", exact: true })
  await submit.click()
  await expect(page.getByText("请输入解锁密码", { exact: true })).toBeVisible()
  const input = lock.getByLabel("输入密码解锁当前工作台")
  await input.fill("incorrect")
  await submit.click()
  await expect(page.getByText("演示密码不正确", { exact: true })).toBeVisible()
  await input.fill(password)
  await submit.click()
  await expect(lock).toBeHidden()
})

test("重复邀请保留原成员，登录记录及预置详情随语言切换", async ({ page }) => {
  await page.goto("/settings/org/members")
  await page.getByRole("button", { name: "邀请新成员" }).click()
  const invite = page.getByRole("dialog", { name: "邀请新成员" })
  await invite.getByLabel("姓名", { exact: true }).fill("Duplicate")
  await invite.getByLabel("工作邮箱").fill(" ZHANGMIN@aries.example ")
  await invite.getByRole("button", { name: "保存邀请" }).click()
  await expect(
    page.getByText("该邮箱已属于工作区成员", { exact: true })
  ).toBeVisible()
  await expect(invite).toBeVisible()

  await page.goto("/login?redirect=/settings/security/audit-log")
  await page.getByRole("switch").click()
  await page.getByRole("button", { name: "登录", exact: true }).click()
  const latest = page
    .getByRole("row")
    .filter({ hasText: "zhangmin@aries.example" })
    .first()
  await expect(latest).toContainText("张敏")
  await latest.getByRole("button", { name: "查看审计详情" }).click()
  const drawer = page.getByRole("dialog")
  await expect(drawer).toContainText(
    "账号 zhangmin@aries.example 通过 password 完成登录"
  )
  await drawer.getByRole("button", { name: "关闭", exact: true }).last().click()
  await page.getByRole("button", { name: "语言", exact: true }).click()
  await page.reload()
  await latest.getByRole("button", { name: "View audit details" }).click()
  await expect(drawer).toContainText(
    "zhangmin@aries.example signed in using password"
  )
  await drawer
    .getByRole("button", { name: "Close", exact: true })
    .last()
    .click()
  await page
    .getByRole("row")
    .filter({ hasText: "SES-20261125-01" })
    .getByRole("button")
    .click()
  await expect(drawer).toContainText(
    "Authenticated with a password and a two-factor code"
  )
})

test("只读访客不能通过直达地址管理成员，个人资料显示当前账号", async ({
  page,
}) => {
  await page.goto("/login?redirect=/settings/org/members")
  await page.getByText("zhouming@aries.example", { exact: true }).click()
  await expect(page.getByText("权限不足", { exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: "邀请新成员" })).toHaveCount(0)
  await page.goto("/settings/org/roles")
  await expect(page.getByText("权限不足", { exact: true })).toBeVisible()
  await expect(
    page.getByRole("button", { name: "恢复演示管理员权限" })
  ).toHaveCount(0)
  await page.getByRole("button", { name: "当前账号菜单", exact: true }).click()
  await page.getByRole("button", { name: "个人资料", exact: true }).click()
  await expect(page).toHaveURL(/\/settings\/profile$/)
  await expect(page.getByRole("main")).toContainText("zhouming@aries.example")
  await expect(page.getByRole("main")).toContainText("只读访客")
})

test("旧版误改角色后只恢复演示管理员权限，保留其他设置", async ({ page }) => {
  await page.goto("/login?redirect=/settings/org/roles")
  await page.getByText("zhangmin@aries.example", { exact: true }).click()
  const roles = page.getByRole("region", { name: "角色目录" })
  await expect(roles).toBeVisible()
  await page.evaluate(() => {
    const key = "aries-demo-workspace-v1"
    const state = JSON.parse(localStorage.getItem(key)!)
    const admin = state.members.find(
      (member: { id: string }) => member.id === "mem-01"
    )
    admin.roleId = "role-finance"
    state.securityPolicy.sessionTimeoutHours = 18
    localStorage.setItem(key, JSON.stringify(state))
  })
  await page.reload()
  await expect(page.getByText("权限不足", { exact: true })).toBeVisible()
  await page
    .getByRole("button", { name: "恢复演示管理员权限" })
    .click({ timeout: 5000 })
  await expect(roles).toBeVisible()
  await page.getByRole("tab", { name: "关联成员" }).click()
  await expect(
    page.getByRole("button", { name: "调整 张敏 的角色" })
  ).toBeDisabled()
  await page.goto("/settings/security/policy")
  await expect(
    page.getByRole("spinbutton", { name: "会话超时时间（小时）" })
  ).toHaveValue("18")
})

test("安全策略与采集调度保留显式的零值", async ({ page }) => {
  for (const [path, field] of [
    ["/settings/security/policy", "#sec-rotate"],
    ["/settings/system/params", "#gp-retries"],
  ] as const) {
    await page.goto(path)
    await page.locator(field).fill("0")
    await page
      .getByRole("button", { name: "保存", exact: true })
      .first()
      .click()
    await page.reload()
    await expect(page.locator(field)).toHaveValue("0")
  }
})
