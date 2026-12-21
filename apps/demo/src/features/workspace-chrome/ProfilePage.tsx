import { FrostCard } from "@marismoon/ui/shared/FrostCard"
import { useUiText } from "@/lib/i18n/use-ui-text"
import {
  getCurrentMember,
  useWorkspaceStore,
} from "@/shared/mocks/workspace-store"

export function ProfilePage() {
  const tl = useUiText()
  const store = useWorkspaceStore()
  const member = getCurrentMember(store)
  if (!member) return null
  const role = store.roles.find(({ id }) => id === member.roleId)
  const department = store.departments.find(
    ({ id }) => id === member.departmentId
  )
  return (
    <FrostCard className="p-6">
      <h2 className="font-semibold">{tl(member.name)}</h2>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-(length:--text-body)">
        <dt>{tl("邮箱")}</dt>
        <dd>{member.email}</dd>
        <dt>{tl("角色")}</dt>
        <dd>{role ? tl(role.name) : "—"}</dd>
        <dt>{tl("所属部门")}</dt>
        <dd>{department ? tl(department.name) : "—"}</dd>
      </dl>
    </FrostCard>
  )
}
