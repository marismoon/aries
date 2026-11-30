import { useTranslation } from "react-i18next"
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useMatches,
  useNavigate,
} from "react-router"
import {
  AppShell,
  ShellRouterProvider,
  type ShellLinkProps,
  type WorkspaceNavigation,
  useDocumentTitle,
} from "@marismoon/shell"
import { AppIcon } from "@marismoon/ui/icons"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@marismoon/ui/ui/dropdown-menu"
import { Button } from "@marismoon/ui/ui/button"

import { ShellLabelsBridge } from "../lib/i18n/ShellLabelsBridge"
import { workspaceModules } from "./workspace-modules"

function renderLink({ end, ...props }: ShellLinkProps) {
  return end === undefined ? (
    <Link {...props} />
  ) : (
    <NavLink {...props} end={end} />
  )
}

export function StarterShell() {
  const { pathname, key } = useLocation()
  const routeId = useMatches().at(-1)?.id
  const navigate = useNavigate()
  const { t } = useTranslation()
  const page =
    workspaceModules.find(({ id }) => id === routeId) ?? workspaceModules[0]
  const title = t(page.titleKey)

  useDocumentTitle(`${title} · Aries`)

  const navigation: WorkspaceNavigation = {
    showPlaceholders: false,
    modules: workspaceModules.map(
      ({ id, path, titleKey, icon, railPosition }) => {
        const label = t(titleKey)
        return {
          id,
          label,
          railPosition,
          visibleOnMobile: true,
          icon: <AppIcon icon={icon} size={22} stateful aria-hidden="true" />,
          items: [
            {
              id,
              label,
              path,
              icon: (
                <AppIcon icon={icon} size={16} stateful aria-hidden="true" />
              ),
            },
          ],
          commands: {
            triggerLabel: t("nav.search"),
            placeholder: t("nav.placeholder"),
            items: [{ title: label, description: "", path, icon }],
          },
        }
      }
    ),
    directoryDescription: t("nav.directoryDescription"),
    createLabel: t("nav.create"),
    unavailableLabel: t("nav.unavailable"),
    brandLabel: t("nav.brand"),
    brandPath: workspaceModules[0].path,
    brandMark: "M",
    userLabel: t("nav.user"),
    avatarSrc: "",
    avatarFallback: "M",
  }
  return (
    <ShellRouterProvider
      value={{
        activePath: pathname,
        locationKey: key,
        onNavigate: navigate,
        renderLink,
      }}
    >
      <ShellLabelsBridge>
        <AppShell
          navigation={navigation}
          routeModule={page.id}
          renderUserMenu={(avatar) => (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("nav.accountMenu")}
                >
                  {avatar}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem asChild>
                  <Link to="/settings">{t("settings.title")}</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        >
          <Outlet />
        </AppShell>
      </ShellLabelsBridge>
    </ShellRouterProvider>
  )
}
