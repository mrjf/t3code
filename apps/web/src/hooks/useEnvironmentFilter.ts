import { selectProjectGroupingSettings } from "@t3tools/client-runtime/state/project-grouping";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";

import { filterSidebarProjectScopeKeysByEnvironment } from "~/sidebarProjectGrouping";
import { useEnvironmentIdentities } from "~/state/environments";
import { useThreadSelectionStore } from "~/threadSelectionStore";
import { useUiStateStore } from "~/uiStateStore";
import { useClientSettings } from "./useSettings";
import { useSidebarProjectGroups } from "./useSidebarProjectGroups";
import { useStableCallback } from "./useStableCallback";

export function useExcludedEnvironmentIds(): ReadonlySet<EnvironmentId> {
  return new Set(useUiStateStore((store) => store.sidebarExcludedEnvironmentIds));
}

/** The sidebar's environment filter: which environments' projects and threads are hidden on this device. */
export function useEnvironmentFilter() {
  const environments = useEnvironmentIdentities();
  const excludedEnvironmentIds = useExcludedEnvironmentIds();
  const projectGroups = useSidebarProjectGroups(excludedEnvironmentIds);
  const settings = useClientSettings(selectProjectGroupingSettings);
  // Hiding a project's last environment drops it from the scope; the selection can hold threads the next scope hides.
  const setExcludedEnvironmentIds = useStableCallback((next: ReadonlySet<EnvironmentId>) => {
    const keys = filterSidebarProjectScopeKeysByEnvironment({
      groups: projectGroups,
      environmentIds: environments.map((environment) => environment.environmentId),
      keys: useUiStateStore.getState().sidebarProjectScopeKeys,
      settings,
      excludedEnvironmentIds: next,
    });
    useThreadSelectionStore.getState().clearSelection();
    useUiStateStore.setState({
      sidebarExcludedEnvironmentIds: [...next],
      sidebarProjectScopeKeys: [...keys],
    });
  });
  return { environments, excludedEnvironmentIds, setExcludedEnvironmentIds };
}
