import * as React from "react";
import { type RoleId } from "./menuData";

export interface MasterPlatformContextValue {
  roleId: RoleId;
  setRoleId: (next: RoleId) => void;
}

export const MasterPlatformContext = React.createContext<MasterPlatformContextValue>({
  roleId: "national_admin",
  setRoleId: () => {},
});

export function useMasterPlatformRole() {
  return React.useContext(MasterPlatformContext);
}
