import { expect, it } from "vitest"

import { workspaceStoreSchema } from "../types/workspace-settings"
import { workspaceActions } from "./workspace-store"

it("规范化邮箱后拒绝重复邀请，不改动成员、审计记录或登录身份", () => {
  workspaceActions.resetDemoData()
  const key = "aries-demo-workspace-v1"
  const initial = localStorage.getItem(key) ?? ""
  const { members } = workspaceStoreSchema.parse(JSON.parse(initial))
  const member = members.find(
    ({ email }) => email === "zhangmin@aries.example"
  )!
  const email = `  ${member.email.toUpperCase()}  `
  expect(
    workspaceActions.addMember({ ...member, name: "Duplicate", email })
  ).toBe("duplicate-email")
  expect(localStorage.getItem(key)).toBe(initial)
  expect(workspaceActions.signIn({ email })).toBe("signed-in")
  const saved = workspaceStoreSchema.parse(
    JSON.parse(localStorage.getItem(key) ?? "")
  )
  expect(saved.session?.memberId).toBe(member.id)
  expect(saved.auditLogs[0]?.detailParams).toMatchObject({
    email: member.email,
  })
})

it("只读访客不能写入受保护的工作区数据或审计记录", () => {
  workspaceActions.resetDemoData()
  workspaceActions.signIn({ memberId: "mem-04" })
  try {
    const key = "aries-demo-workspace-v1"
    const before = localStorage.getItem(key)
    expect(
      workspaceActions.addMember({
        name: "Guest",
        email: "guest@example.com",
        departmentId: "dept-finops",
        roleId: "role-admin",
      })
    ).toBe(false)
    expect(
      workspaceActions.updateMember("mem-04", { roleId: "role-admin" })
    ).toBe(false)
    expect(workspaceActions.assignMembersToRole(["mem-04"], "role-admin")).toBe(
      0
    )
    workspaceActions.updateRolePermissions("role-viewer", ["org:roles"])
    workspaceActions.saveSecurityPolicy({ passwordRotateDays: 1 }, "测试")
    workspaceActions.resetDemoData()
    expect(workspaceActions.restoreDemoAdmin()).toBe(false)
    expect(localStorage.getItem(key)).toBe(before)
  } finally {
    workspaceActions.signIn({ memberId: "mem-01" })
  }
})

it("不能通过成员管理移除当前账号的角色权限", () => {
  workspaceActions.resetDemoData()
  try {
    expect(
      workspaceActions.updateMember("mem-01", { roleId: "role-finance" })
    ).toBe(false)
    expect(
      workspaceActions.assignMembersToRole(["mem-01"], "role-finance")
    ).toBe(0)
    expect(
      workspaceActions.assignMembersToRole(["mem-01", "mem-04"], "role-finance")
    ).toBe(1)
    const state = workspaceStoreSchema.parse(
      JSON.parse(localStorage.getItem("aries-demo-workspace-v1") ?? "")
    )
    expect(state.members.find(({ id }) => id === "mem-01")?.roleId).toBe(
      "role-admin"
    )
    expect(state.members.find(({ id }) => id === "mem-04")?.roleId).toBe(
      "role-finance"
    )
  } finally {
    workspaceActions.resetDemoData()
  }
})
