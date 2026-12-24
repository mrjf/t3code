import { scopeProjectRef, scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { ScopedProjectRef } from "@t3tools/contracts/environment";
import type { Workspace } from "@t3tools/contracts/workspace";
import { useRouter } from "@tanstack/react-router";

import { filterVisibleThreadListThreads } from "@t3tools/client-runtime/state/thread-list";
import { useSidebar } from "~/components/ui/sidebar";
import { appAtomRegistry } from "~/rpc/atomRegistry";
import { environmentThreadShells } from "~/state/threads";
import { useThreadSelectionStore } from "~/threadSelectionStore";
import { buildThreadRouteParams } from "~/threadRoutes";
import { useUiStateStore } from "~/uiStateStore";
import { workspaceProjectGroups } from "@t3tools/client-runtime/state/workspaces";
import { useExcludedEnvironmentIds } from "./useEnvironmentFilter";
import { useHandleNewThread } from "./useHandleNewThread";
import { useSidebarProjectGroups } from "./useSidebarProjectGroups";
import { useStableCallback } from "./useStableCallback";
import { pickableProjectGroups } from "@t3tools/client-runtime/state/project-grouping";

interface SwitchableProject {
  readonly projectKey: string;
  readonly environmentId: ScopedProjectRef["environmentId"];
  readonly id: ScopedProjectRef["projectId"];
  readonly memberProjectRefs: ReadonlyArray<ScopedProjectRef>;
}

/** Every scope change clears the selection: it can hold threads the next scope hides. */
export function setProjectScope(projectKeys: readonly string[]): void {
  useThreadSelectionStore.getState().clearSelection();
  useUiStateStore.getState().setSidebarProjectScopeKeys([...projectKeys]);
}

/** Opens the latest thread among the projects, or starts one in the first project. */
function useOpenLatestThread() {
  const router = useRouter();
  const { handleNewThread } = useHandleNewThread();
  const { isMobile, setOpenMobile } = useSidebar();
  return (projects: readonly SwitchableProject[]) => {
    if (isMobile) setOpenMobile(false);
    const first = projects[0];
    if (!first) return;
    // Read at click time so callers don't re-render on every thread change.
    const visible = filterVisibleThreadListThreads(
      appAtomRegistry.get(environmentThreadShells.quietThreadShellsAtom),
      {
        scopedProjectKeys: new Set(
          projects.flatMap((project) =>
            project.memberProjectRefs.map((ref) => `${ref.environmentId}:${ref.projectId}`),
          ),
        ),
        delegatedUnderParent: appAtomRegistry.get(environmentThreadShells.delegatedUnderParentAtom),
      },
    );
    const latest = visible.reduce<(typeof visible)[number] | null>(
      (best, thread) => (best === null || thread.updatedAt > best.updatedAt ? thread : best),
      null,
    );
    if (latest) {
      void router.navigate({
        to: "/$environmentId/$threadId",
        params: buildThreadRouteParams(scopeThreadRef(latest.environmentId, latest.id)),
      });
    } else {
      void handleNewThread(scopeProjectRef(first.environmentId, first.id));
    }
  };
}

/** Scopes the app to a project and opens its latest thread, or a new one. `null` shows all projects. */
export function useSwitchToProject() {
  const openLatestThread = useOpenLatestThread();
  return useStableCallback((project: SwitchableProject | null) => {
    setProjectScope(project ? [project.projectKey] : []);
    if (project !== null) openLatestThread([project]);
  });
}

/** Switches the app to a workspace and opens its latest thread. `null` shows every project. */
export function useSwitchToWorkspace() {
  const openLatestThread = useOpenLatestThread();
  const groups = pickableProjectGroups(useSidebarProjectGroups(useExcludedEnvironmentIds()));
  return useStableCallback((workspace: Workspace | null) => {
    setProjectScope([]);
    useUiStateStore.getState().setActiveWorkspaceId(workspace?.id ?? null);
    if (workspace !== null) openLatestThread(workspaceProjectGroups(workspace, groups));
  });
}
