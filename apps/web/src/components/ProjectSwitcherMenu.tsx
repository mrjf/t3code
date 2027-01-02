import { part, plural, T, useGT, Var } from "gt-react";
import {
  CheckIcon,
  LayersIcon,
  PlusIcon,
  ServerIcon,
  SettingsIcon,
  SquarePenIcon,
} from "lucide-react";
import type { ReactElement, ReactNode } from "react";

import { useEnvironmentFilter } from "~/hooks/useEnvironmentFilter";
import { useSwitchToProject } from "~/hooks/useSwitchToProject";
import { useWorkspaceProjectGroups } from "~/hooks/useWorkspaces";
import { openWorkspaceDialog } from "./WorkspaceDialog";
import { useUiStateStore } from "~/uiStateStore";
import { ProjectOfflineLabel } from "./ProjectEnvironmentBadge";
import { ProjectFavicon } from "./ProjectFavicon";
import {
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuSub,
  MenuSubPopup,
  MenuSubTrigger,
  MenuTrigger,
} from "./ui/menu";

/**
 * Lists the current workspace's projects; choosing one switches the whole app to it.
 * The trigger is the caller's, so the header and the breadcrumb can each style theirs.
 */
export function ProjectSwitcherMenu(props: {
  trigger: ReactElement;
  children: ReactNode;
  newThreadLabel?: string;
  onNewThread?: () => void;
}) {
  const { workspace, projects, label } = useWorkspaceProjectGroups();
  const scopeKeys = useUiStateStore((store) => store.sidebarProjectScopeKeys);
  const switchToProject = useSwitchToProject();

  return (
    <Menu>
      <MenuTrigger render={props.trigger}>{props.children}</MenuTrigger>
      <MenuPopup align="start" className="min-w-52">
        {props.onNewThread ? (
          <>
            <MenuItem onClick={props.onNewThread}>
              <SquarePenIcon className="size-4" />
              {props.newThreadLabel}
            </MenuItem>
            <MenuSeparator />
          </>
        ) : null}
        <MenuItem onClick={() => switchToProject(null)}>
          <LayersIcon className="size-4" />
          <span className="flex-1">{label}</span>
          {scopeKeys.length === 0 ? <CheckIcon className="size-3.5" /> : null}
        </MenuItem>
        <MenuSeparator />
        {projects.map((group) => (
          <MenuItem key={group.projectKey} onClick={() => switchToProject(group)}>
            <ProjectFavicon project={group} className="size-4" />
            <span dir="auto" className="min-w-0 flex-1 truncate">
              {group.displayName}
            </span>
            {group.offline ? <ProjectOfflineLabel /> : null}
            {scopeKeys.includes(group.projectKey) ? <CheckIcon className="size-3.5" /> : null}
          </MenuItem>
        ))}
        <MenuSeparator />
        <EnvironmentFilterSubmenu />
        {workspace ? (
          <MenuItem onClick={() => openWorkspaceDialog(workspace)}>
            <SettingsIcon className="size-4" />
            <T>
              Edit <Var>{workspace.name}</Var>
            </T>
          </MenuItem>
        ) : null}
        <MenuItem onClick={() => openWorkspaceDialog(null)}>
          <PlusIcon className="size-4" />
          <T>New workspace</T>
        </MenuItem>
      </MenuPopup>
    </Menu>
  );
}

/** Hides whole environments from the sidebar; shown once there is more than one, or one is already hidden. */
function EnvironmentFilterSubmenu() {
  const gt = useGT();
  const { environments, excludedEnvironmentIds, setExcludedEnvironmentIds } =
    useEnvironmentFilter();
  const selected = environments.filter(
    (environment) => !excludedEnvironmentIds.has(environment.environmentId),
  );
  const filtered = selected.length < environments.length;
  if (environments.length <= 1 && !filtered) return null;
  const label = !filtered
    ? gt`All environments`
    : selected.length === 0
      ? gt`No environments`
      : selected.length === 1
        ? selected[0]!.label
        : gt`${plural(
            { count: selected.length },
            {
              one: part`${{ count: selected.length }} environments`,
              other: part`${{ count: selected.length }} environments`,
            },
          )}`;
  return (
    <>
      <MenuSub>
        <MenuSubTrigger aria-label={gt`Environments: ${{ environments: label }}`}>
          <ServerIcon className="size-4" />
          <span dir="auto" className="min-w-0 flex-1 truncate">
            {label}
          </span>
        </MenuSubTrigger>
        <MenuSubPopup aria-label={gt`Filter environments`}>
          <MenuCheckboxItem
            checked={!filtered}
            onCheckedChange={(checked) =>
              setExcludedEnvironmentIds(
                checked
                  ? new Set()
                  : new Set(environments.map((environment) => environment.environmentId)),
              )
            }
          >
            {gt`All environments`}
          </MenuCheckboxItem>
          <MenuSeparator />
          {environments.map((environment) => (
            <MenuCheckboxItem
              key={environment.environmentId}
              checked={!excludedEnvironmentIds.has(environment.environmentId)}
              onCheckedChange={(checked) => {
                const next = new Set(excludedEnvironmentIds);
                if (checked) next.delete(environment.environmentId);
                else next.add(environment.environmentId);
                setExcludedEnvironmentIds(next);
              }}
            >
              <span dir="auto" className="min-w-0 flex-1 truncate">
                {environment.label}
              </span>
            </MenuCheckboxItem>
          ))}
        </MenuSubPopup>
      </MenuSub>
      <MenuSeparator />
    </>
  );
}
