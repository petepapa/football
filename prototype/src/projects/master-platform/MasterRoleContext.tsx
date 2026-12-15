import * as React from "react";
import {
  type ArchitectureMode,
  type RoleId,
  type WorkspaceId,
} from "./menuData";

export interface MasterPlatformContextValue {
  roleId: RoleId;
  setRoleId: (next: RoleId) => void;
  archMode: ArchitectureMode;
  setArchMode: (next: ArchitectureMode) => void;
  activeWorkspaceId: WorkspaceId;
  setActiveWorkspaceId: (next: WorkspaceId) => void;
}

export const MasterPlatformContext = React.createContext<MasterPlatformContextValue>({
  roleId: "national_admin",
  setRoleId: () => {},
  archMode: "longterm",
  setArchMode: () => {},
  activeWorkspaceId: "event-center",
  setActiveWorkspaceId: () => {},
});

export function useMasterPlatformRole() {
  return React.useContext(MasterPlatformContext);
}
