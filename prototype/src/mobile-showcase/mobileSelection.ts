import * as React from "react";

export type MobileMatchEntryMode = "live" | "ocr" | "quick";

export interface MobileDataTarget {
  disciplineId: string;
  segment?: "standings" | "bracket" | "scorers" | "stats";
  nonce: number;
}

let selectedMobileMatchId = "m19";
let selectedMobileEntryMode: MobileMatchEntryMode = "live";
let selectedMobileDataTarget: MobileDataTarget | null = null;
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

export function setSelectedMobileDataTarget(
  disciplineId: string,
  segment?: MobileDataTarget["segment"]
) {
  selectedMobileDataTarget = {
    disciplineId,
    segment,
    nonce: Date.now() + Math.random(),
  };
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

export function useSelectedMobileDataTarget(): MobileDataTarget | null {
  const [val, setVal] = React.useState<MobileDataTarget | null>(selectedMobileDataTarget);
  React.useEffect(() => {
    const fn = () => setVal(selectedMobileDataTarget);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return val;
}
