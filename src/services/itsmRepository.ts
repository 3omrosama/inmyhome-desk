import { ItsmRepository, TenantWorkspace, WorkspaceDataset } from '../types/itsm';
import { WORKSPACES, WORKSPACE_DATASETS } from '../data/sampleData';

function cloneDataset<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Sample in-memory repository implementing the ItsmRepository contract.
 * When backend integration begins, swap this module with an API client implementation
 * without rewriting UI components.
 */
export const sampleItsmRepository: ItsmRepository = {
  getWorkspaces(): TenantWorkspace[] {
    return cloneDataset(WORKSPACES);
  },

  getWorkspaceDataset(workspaceId: string): WorkspaceDataset {
    const dataset = WORKSPACE_DATASETS[workspaceId] ?? WORKSPACE_DATASETS[WORKSPACES[0].id];
    return cloneDataset(dataset);
  },
};
