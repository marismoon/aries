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
