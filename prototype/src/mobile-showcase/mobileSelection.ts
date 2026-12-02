import * as React from "react";

export type MobileMatchEntryMode = "live" | "ocr" | "quick";

let selectedMobileMatchId = "m19";
let selectedMobileEntryMode: MobileMatchEntryMode = "live";
const listeners = new Set<() => void>();

export function setSelectedMobileMatchId(matchId: string) {
  if (!matchId || selectedMobileMatchId === matchId) return;
  selectedMobileMatchId = matchId;
  listeners.forEach((fn) => fn());
}

export function setSelectedMobileMatchEntryMode(mode: MobileMatchEntryMode) {
  selectedMobileEntryMode = mode;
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

export function useSelectedMobileMatchEntryMode(): MobileMatchEntryMode {
  const [val, setVal] = React.useState<MobileMatchEntryMode>(selectedMobileEntryMode);
  React.useEffect(() => {
    const fn = () => setVal(selectedMobileEntryMode);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return val;
}
