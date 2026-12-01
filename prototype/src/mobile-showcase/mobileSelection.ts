import * as React from "react";

let selectedMobileMatchId = "m19";
const listeners = new Set<() => void>();

export function setSelectedMobileMatchId(matchId: string) {
  if (!matchId || selectedMobileMatchId === matchId) return;
  selectedMobileMatchId = matchId;
  listeners.forEach((fn) => fn());
}

export function getSelectedMobileMatchId(): string {
  return selectedMobileMatchId;
}

export function useSelectedMobileMatchId(): string {
  const [val, setVal] = React.useState(selectedMobileMatchId);
  React.useEffect(() => {
    const fn = () => setVal(selectedMobileMatchId);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return val;
}
