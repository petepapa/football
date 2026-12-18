import type {
  AdjustReason,
  BatchGroup,
  RopeDevice,
  SortStrategy,
  TestStudent,
} from "./types";

export interface ActiveTestMeta {
  id: string;
  title: string;
  eventTag: string;
  schoolName: string;
  operatorName: string;
  operatorRole: string;
  durationSec: number;
  venue: string;
  date: string;
  timeSlot: string;
}

export const ACTIVE_TEST_META: ActiveTestMeta = {
  id: "rope-task-502",
  title: "五年级（2）班 · 1分钟跳绳测试",
  eventTag: "班级体测",
  schoolName: "汉峪小学",
  operatorName: "王建国",
  operatorRole: "体育教师",
  durationSec: 60,
  venue: "田径场东侧 A 区",
  date: "2026-12-17",
  timeSlot: "10:00",
};

export const ADJUST_REASONS: AdjustReason[] = [
  "绳体漏计",
  "中途断连补录",
  "违规扣减",
  "设备误触发",
  "其他",
];

const ROSTER_POOL: Omit<TestStudent, "absent">[] = [
  { id: "stu-01", no: "01", name: "林宇航", gender: "M", className: "五年级(2)班" },
  { id: "stu-02", no: "02", name: "苏婉清", gender: "F", className: "五年级(2)班" },
  { id: "stu-03", no: "03", name: "周致远", gender: "M", className: "五年级(2)班" },
  { id: "stu-04", no: "04", name: "沈星辰", gender: "F", className: "五年级(2)班" },
  { id: "stu-05", no: "05", name: "张子轩", gender: "M", className: "五年级(2)班" },
  { id: "stu-06", no: "06", name: "李沐橙", gender: "F", className: "五年级(2)班" },
  { id: "stu-07", no: "07", name: "王浩宇", gender: "M", className: "五年级(2)班" },
  { id: "stu-08", no: "08", name: "陈思琪", gender: "F", className: "五年级(2)班" },
  { id: "stu-09", no: "09", name: "赵一鸣", gender: "M", className: "五年级(2)班" },
  { id: "stu-10", no: "10", name: "杨若汐", gender: "F", className: "五年级(2)班" },
  { id: "stu-11", no: "11", name: "刘泽楷", gender: "M", className: "五年级(2)班" },
  { id: "stu-12", no: "12", name: "徐安琪", gender: "F", className: "五年级(2)班" },
  { id: "stu-13", no: "13", name: "孙睿哲", gender: "M", className: "五年级(2)班" },
  { id: "stu-14", no: "14", name: "吴可馨", gender: "F", className: "五年级(2)班" },
  { id: "stu-15", no: "15", name: "马俊熙", gender: "M", className: "五年级(2)班" },
  { id: "stu-16", no: "16", name: "唐语桐", gender: "F", className: "五年级(2)班" },
  { id: "stu-17", no: "17", name: "高明轩", gender: "M", className: "五年级(2)班" },
  { id: "stu-18", no: "18", name: "许欣怡", gender: "F", className: "五年级(2)班" },
  { id: "stu-19", no: "19", name: "黄俊杰", gender: "M", className: "五年级(2)班" },
  { id: "stu-20", no: "20", name: "郑雅涵", gender: "F", className: "五年级(2)班" },
  { id: "stu-21", no: "21", name: "罗浩然", gender: "M", className: "五年级(2)班" },
  { id: "stu-22", no: "22", name: "宋诗雨", gender: "F", className: "五年级(2)班" },
];

export type RosterPresetCount = 8 | 14 | 22;

export function createInitialStudents(count: RosterPresetCount = 14): TestStudent[] {
  return ROSTER_POOL.slice(0, count).map((s) => ({ ...s, absent: false }));
}

export function createInitialDevices(): RopeDevice[] {
  return [
    {
      id: "dev-1",
      code: 1,
      label: "1号智能跳绳",
      mac: "SR-8A:11",
      status: "ready",
      battery: 96,
      signal: 3,
      selected: true,
    },
    {
      id: "dev-2",
      code: 2,
      label: "2号智能跳绳",
      mac: "SR-8A:12",
      status: "ready",
      battery: 88,
      signal: 3,
      selected: true,
    },
    {
      id: "dev-3",
      code: 3,
      label: "3号智能跳绳",
      mac: "SR-8A:13",
      status: "ready",
      battery: 82,
      signal: 3,
      selected: true,
    },
    {
      id: "dev-4",
      code: 4,
      label: "4号智能跳绳",
      mac: "SR-8A:14",
      status: "ready",
      battery: 91,
      signal: 3,
      selected: true,
    },
    {
      id: "dev-5",
      code: 5,
      label: "5号智能跳绳",
      mac: "SR-8A:15",
      status: "low-battery",
      battery: 8,
      signal: 2,
      selected: false,
    },
    {
      id: "dev-6",
      code: 6,
      label: "6号智能跳绳",
      mac: "SR-8A:16",
      status: "offline",
      battery: 0,
      signal: 1,
      selected: false,
    },
  ];
}

export interface JumpRopeGrade {
  label: "优秀" | "良好" | "及格" | "待提高";
  tone: "emerald" | "sky" | "amber" | "rose";
}

/** 五年级 1 分钟跳绳《国标》参考评级 */
export function calculateJumpRopeGrade(
  count: number,
  gender: "M" | "F"
): JumpRopeGrade {
  const excellentLine = gender === "F" ? 148 : 145;
  const goodLine = gender === "F" ? 128 : 125;
  const passLine = 56;
  if (count >= excellentLine) return { label: "优秀", tone: "emerald" };
  if (count >= goodLine) return { label: "良好", tone: "sky" };
  if (count >= passLine) return { label: "及格", tone: "amber" };
  return { label: "待提高", tone: "rose" };
}

/**
 * 按照可用设备列表把待测人员切分为多个批次：
 * 每一批严格保留固定设备编号顺序（如 1号、2号、3号、4号），
 * 仅轮换学生，末批不足设备数时保留空设备槽位（student: null）。
 */
export function buildBatches(
  pendingStudents: TestStudent[],
  activeDevices: RopeDevice[],
  sortStrategy: SortStrategy = "studentNo",
  preserveOrder = false
): BatchGroup[] {
  const eligible = pendingStudents.filter((s) => !s.absent);
  if (activeDevices.length === 0 || eligible.length === 0) return [];

  const orderedDevices = [...activeDevices].sort((a, b) => a.code - b.code);
  const orderedStudents = preserveOrder
    ? [...eligible]
    : [...eligible].sort((a, b) => {
        if (sortStrategy === "gender") {
          if (a.gender !== b.gender) return a.gender === "M" ? -1 : 1;
        }
        return a.no.localeCompare(b.no, "zh-CN");
      });

  const batchSize = orderedDevices.length;
  const totalBatches = Math.ceil(orderedStudents.length / batchSize);
  const groups: BatchGroup[] = [];

  for (let b = 0; b < totalBatches; b++) {
    const slice = orderedStudents.slice(b * batchSize, (b + 1) * batchSize);
    groups.push({
      batchNumber: b + 1,
      slots: orderedDevices.map((dev, idx) => ({
        deviceCode: dev.code,
        deviceId: dev.id,
        student: slice[idx] ?? null,
      })),
    });
  }
  return groups;
}

/** 为指定学生在 60 秒单摇测试生成逼真的目标终值（约 122 ~ 183 次） */
export function computeDeterministicTargetCount(studentId: string): number {
  let hash = 0;
  for (let i = 0; i < studentId.length; i++) {
    hash = (hash * 31 + studentId.charCodeAt(i)) % 997;
  }
  return 122 + (hash % 62);
}
