import { act, renderHook } from "@testing-library/react"
import { expect, it } from "vitest"
import { workspaceActions } from "./workspace-store"
import {
  notificationsActions,
  useNotificationsStore,
} from "./notifications-store"

it("迁移原账号的偏好与已读记录，切换账号时单独保存", () => {
  localStorage.setItem(
    "aries-demo-notifications-v1",
    JSON.stringify({
      alerts: [],
      inbox: [{ id: "legacy", read: true }],
      preferences: { dailyDigest: false },
    })
  )
  workspaceActions.signIn({ memberId: "mem-01" })
  const { result } = renderHook(useNotificationsStore)
  expect(result.current.preferences.dailyDigest).toBe(false)
  expect(result.current.inbox[0]?.read).toBe(true)

  act(() => {
    workspaceActions.switchAccount("mem-04")
  })
  expect(result.current.preferences.dailyDigest).toBe(true)
  expect(result.current.inbox[0]?.read).toBe(false)
  act(() => {
    notificationsActions.markAllInboxRead()
    notificationsActions.updatePreferences({ desktopPush: false })
  })
  expect(result.current.inbox[0]?.read).toBe(true)
  act(() => {
    workspaceActions.switchAccount("mem-01")
  })
  expect(result.current.preferences.desktopPush).toBe(true)
  act(() => {
    workspaceActions.switchAccount("mem-04")
  })
  expect(result.current.preferences.desktopPush).toBe(false)
  expect(result.current.inbox[0]?.read).toBe(true)
})
