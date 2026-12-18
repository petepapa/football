export type RopeScreenId =
  | "entry"
  | "device-check"
  | "batch-plan"
  | "batch-capture"
  | "complete";

export type BatchPhase = "ready" | "recording" | "finished";

export interface RopeDevice {
  id: string;
  code: number;
  label: string;
  mac: string;
  status: "ready" | "low-battery" | "offline";
  battery: number;
  signal: 1 | 2 | 3;
  selected: boolean;
}

export interface TestStudent {
  id: string;
  no: string;
  name: string;
  gender: "M" | "F";
  className: string;
  absent?: boolean;
}

export type AdjustReason =
  | "绳体漏计"
  | "中途断连补录"
  | "违规扣减"
  | "设备误触发"
  | "其他";

export interface StudentScoreRecord {
  studentId: string;
  batchNumber: number;
  deviceCode: number;
  rawCount: number;
  finalCount: number;
  adjusted: boolean;
  adjustReason?: AdjustReason;
  adjustNote?: string;
  recordedAt: string;
}

export interface BatchSlot {
  deviceCode: number;
  deviceId: string;
  student: TestStudent | null;
}

export interface BatchGroup {
  batchNumber: number;
  slots: BatchSlot[];
}

export type CaptureSpeedMode = "demo" | "realtime";

export type SortStrategy = "studentNo" | "gender";
