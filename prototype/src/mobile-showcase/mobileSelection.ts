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
  stageId?: string;
  nonce: number;
}

export interface MobileMatchesTarget {
  disciplineId: string;
  bucket?: "byDay" | "pending" | "toFinish" | "finished";
  nonce: number;
}

let selectedMobileMatchId = "m19";
let selectedMobileEntryMode: MobileMatchEntryMode = "live";
let selectedMobileDataTarget: MobileDataTarget | null = null;
let selectedMobileMatchesTarget: MobileMatchesTarget | null = null;
let selectedMobileTeamsDisciplineId = "all";
let selectedMobileTeamId = "e1-1";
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
  segment?: MobileDataTarget["segment"],
  stageId?: string
) {
  selectedMobileDataTarget = {
    disciplineId,
    segment,
    stageId,
    nonce: Date.now() + Math.random(),
  };
  listeners.forEach((fn) => fn());
}

export function getSelectedMobileDataTarget(): MobileDataTarget | null {
  return selectedMobileDataTarget;
}

export function setSelectedMobileMatchesTarget(
  disciplineId: string,
  bucket?: MobileMatchesTarget["bucket"]
) {
  selectedMobileMatchesTarget = {
    disciplineId,
    bucket,
    nonce: Date.now() + Math.random(),
  };
  listeners.forEach((fn) => fn());
}

export function getSelectedMobileMatchesTarget(): MobileMatchesTarget | null {
  return selectedMobileMatchesTarget;
}

export function setSelectedMobileTeamsDisciplineId(disciplineId: string) {
  selectedMobileTeamsDisciplineId = disciplineId || "all";
  listeners.forEach((fn) => fn());
}

export function getSelectedMobileTeamsDisciplineId(): string {
  return selectedMobileTeamsDisciplineId;
}

export function setSelectedMobileTeamId(entryId: string) {
  if (!entryId) return;
  selectedMobileTeamId = entryId;
  listeners.forEach((fn) => fn());
}

export function getSelectedMobileTeamId(): string {
  return selectedMobileTeamId;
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

export function useSelectedMobileMatchesTarget(): MobileMatchesTarget | null {
  const [val, setVal] = React.useState<MobileMatchesTarget | null>(
    selectedMobileMatchesTarget
  );
  React.useEffect(() => {
    const fn = () => setVal(selectedMobileMatchesTarget);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return val;
}

export function useSelectedMobileTeamsDisciplineId(): string {
  const [val, setVal] = React.useState<string>(selectedMobileTeamsDisciplineId);
  React.useEffect(() => {
    const fn = () => setVal(selectedMobileTeamsDisciplineId);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return val;
}

export function useSelectedMobileTeamId(): string {
  const [val, setVal] = React.useState<string>(selectedMobileTeamId);
  React.useEffect(() => {
    const fn = () => setVal(selectedMobileTeamId);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return val;
}
