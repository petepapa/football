import * as React from "react";

export type MobileMatchEntryMode = "live" | "ocr" | "quick";

export interface MobileOcrSkippedNotice {
  id: string;
  scope: "starter" | "event" | "score" | "mvp";
  rowSeq?: number;
  title: string;
  reason: string;
}

export interface MobileOcrImportPayload {
  matchId: string;
  summaryText: string;
  skippedNotices: MobileOcrSkippedNotice[];
  paperHomeScore?: number;
  paperAwayScore?: number;
  nonce: number;
}

export interface MobileDataTarget {
  disciplineId: string;
  segment?: "stage" | "standings" | "bracket" | "players" | "scorers" | "mvp" | "stats";
  nonce: number;
}

let selectedMobileMatchId = "m19";
let selectedMobileEntryMode: MobileMatchEntryMode = "live";
let selectedMobileDataTarget: MobileDataTarget | null = null;
let mobileOcrImportPayload: MobileOcrImportPayload | null = null;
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

export function setMobileOcrImportPayload(payload: MobileOcrImportPayload | null) {
  mobileOcrImportPayload = payload;
  listeners.forEach((fn) => fn());
}

export function useMobileOcrImportPayload(): MobileOcrImportPayload | null {
  const [val, setVal] = React.useState<MobileOcrImportPayload | null>(mobileOcrImportPayload);
  React.useEffect(() => {
    const fn = () => setVal(mobileOcrImportPayload);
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
