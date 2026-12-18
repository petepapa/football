import * as React from "react";
import { AlertTriangle, Users } from "lucide-react";
import {
  getTeamFieldConfig,
  type SportLibraryItem,
  type SportRules,
} from "../sportLibraryStore";
import type { MixedGenderRatioMode, MixedGenderRule } from "../tournamentStore";

const fieldStyle: React.CSSProperties = {
  backgroundColor: "var(--mp-card-bg)",
  borderColor: "var(--mp-border)",
  color: "var(--mp-text)",
};

export interface MixedGenderRatioEditorProps {
  lib: SportLibraryItem;
  rulesOverride?: SportRules;
  value: MixedGenderRule;
  onChange: (next: MixedGenderRule) => void;
  compact?: boolean;
  scopeHint?: string;
}

const MODE_OPTIONS: Array<{ id: MixedGenderRatioMode; label: string; desc: string }> = [
  { id: "FIXED", label: "固定人数", desc: "精确指定男女人数" },
  { id: "MINIMUM", label: "保底人数", desc: "至少包含多少男生/女生" },
  { id: "EQUAL", label: "男女各半", desc: "按班级/全队 1:1 均衡" },
];

export function MixedGenderRatioEditor({
  lib,
  rulesOverride,
  value,
  onChange,
  compact = false,
  scopeHint,
}: MixedGenderRatioEditorProps) {
  if (lib.participantUnit === "PAIR") {
    return (
      <div
        className={`flex items-center justify-between gap-2 rounded-lg border ${
          compact ? "px-3 py-2" : "p-3.5"
        } text-[12px]`}
        style={{
          backgroundColor: "var(--mp-card-bg)",
          borderColor: "var(--mp-border)",
        }}
      >
        <div className="flex items-center gap-2 font-medium">
          <Users className="h-3.5 w-3.5" style={{ color: "var(--mp-primary)" }} />
          <span>双人男女混合：固定 1 男 1 女</span>
        </div>
        {scopeHint && (
          <span className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
            {scopeHint}
          </span>
        )}
      </div>
    );
  }

  const { starterCount, hasBench } = getTeamFieldConfig(lib, rulesOverride);
  const onFieldMale = value.onFieldMinMale ?? 0;
  const onFieldFemale = value.onFieldMinFemale ?? 0;
  const onFieldSumExceeds =
    Boolean(value.onFieldEnabled && starterCount) &&
    onFieldMale + onFieldFemale > (starterCount ?? 0);

  const switchMode = (mode: MixedGenderRatioMode) => {
    const defaultFixedTotal = starterCount && starterCount > 0 ? starterCount : 10;
    onChange({
      ...value,
      mode,
      ...(mode === "FIXED"
        ? {
            maleCount: value.maleCount ?? Math.floor(defaultFixedTotal / 2),
            femaleCount: value.femaleCount ?? Math.ceil(defaultFixedTotal / 2),
          }
        : {}),
      ...(mode === "MINIMUM"
        ? {
            minMale: value.minMale ?? 1,
            minFemale: value.minFemale ?? 2,
          }
        : {}),
      ...(mode === "EQUAL"
        ? {
            allowDiffOne: value.allowDiffOne ?? false,
          }
        : {}),
    });
  };

  return (
    <div
      className={`rounded-lg border ${compact ? "space-y-2.5 p-3" : "space-y-3 p-4"} text-[12px]`}
      style={{
        backgroundColor: "var(--mp-card-bg)",
        borderColor: "var(--mp-border)",
      }}
    >
      {/* 头部：标题 + 模式切换 + 作用范围提示 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold">
          <Users className="h-3.5 w-3.5" style={{ color: "var(--mp-primary)" }} />
          <span>男女混合配比</span>
          {scopeHint && (
            <span className="font-normal text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
              · {scopeHint}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1">
          {MODE_OPTIONS.map((opt) => {
            const active = value.mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => switchMode(opt.id)}
                title={opt.desc}
                className="rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition-colors"
                style={
                  active
                    ? {
                        backgroundColor: "var(--mp-primary-soft)",
                        borderColor: "var(--mp-primary)",
                        color: "var(--mp-primary)",
                      }
                    : {
                        backgroundColor: "var(--mp-card-subtle)",
                        borderColor: "var(--mp-border)",
                        color: "var(--mp-text-secondary)",
                      }
                }
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 报名名单配比控制 */}
      {value.mode === "FIXED" && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span style={{ color: "var(--mp-text-secondary)" }}>男生</span>
            <input
              type="number"
              min={0}
              max={50}
              value={value.maleCount ?? 0}
              onChange={(e) =>
                onChange({
                  ...value,
                  maleCount: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-16 rounded border px-2 py-1 text-center font-mono text-[12px]"
              style={fieldStyle}
            />
            <span style={{ color: "var(--mp-text-muted)" }}>人</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span style={{ color: "var(--mp-text-secondary)" }}>女生</span>
            <input
              type="number"
              min={0}
              max={50}
              value={value.femaleCount ?? 0}
              onChange={(e) =>
                onChange({
                  ...value,
                  femaleCount: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-16 rounded border px-2 py-1 text-center font-mono text-[12px]"
              style={fieldStyle}
            />
            <span style={{ color: "var(--mp-text-muted)" }}>人</span>
          </div>
          <span className="text-[11.5px]" style={{ color: "var(--mp-text-muted)" }}>
            合计 {(value.maleCount ?? 0) + (value.femaleCount ?? 0)} 人
            {starterCount && !hasBench ? `（参考场上 ${starterCount} 人）` : ""}
          </span>
        </div>
      )}

      {value.mode === "MINIMUM" && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span style={{ color: "var(--mp-text-secondary)" }}>男至少</span>
              <input
                type="number"
                min={0}
                max={50}
                value={value.minMale ?? 0}
                onChange={(e) =>
                  onChange({
                    ...value,
                    minMale: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-16 rounded border px-2 py-1 text-center font-mono text-[12px]"
                style={fieldStyle}
              />
              <span style={{ color: "var(--mp-text-muted)" }}>人</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span style={{ color: "var(--mp-text-secondary)" }}>女至少</span>
              <input
                type="number"
                min={0}
                max={50}
                value={value.minFemale ?? 0}
                onChange={(e) =>
                  onChange({
                    ...value,
                    minFemale: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-16 rounded border px-2 py-1 text-center font-mono text-[12px]"
                style={fieldStyle}
              />
              <span style={{ color: "var(--mp-text-muted)" }}>人</span>
            </div>
            <span className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
              0 表示不限该性别下限
            </span>
          </div>
          <p className="text-[11px]" style={{ color: "var(--mp-text-muted)" }}>
            说明：「保底人数」约束的是大名单入池门槛（自然班可全员入池做第1阶段普测），第2阶段分档点将每场再独立抽取男女各半（如 5 男 5 女）。
          </p>
        </div>
      )}

      {value.mode === "EQUAL" && (
        <label className="inline-flex cursor-pointer items-center gap-2 text-[12px]">
          <input
            type="checkbox"
            checked={Boolean(value.allowDiffOne)}
            onChange={(e) =>
              onChange({
                ...value,
                allowDiffOne: e.target.checked,
              })
            }
            className="accent-[var(--mp-primary)]"
          />
          <span>允许男女相差 1 人（适配总人数为奇数的班级）</span>
        </label>
      )}

      {/* 双层配比：由项目库 starterCount + allowSubstitution 自动判定是否露出「场上同时在场配比」 */}
      {hasBench && starterCount && (
        <div
          className="space-y-2 border-t pt-2.5"
          style={{ borderColor: "var(--mp-border)" }}
        >
          <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-medium">
            <input
              type="checkbox"
              checked={Boolean(value.onFieldEnabled)}
              onChange={(e) =>
                onChange({
                  ...value,
                  onFieldEnabled: e.target.checked,
                  onFieldMinMale: value.onFieldMinMale ?? (starterCount >= 2 ? 1 : 0),
                  onFieldMinFemale: value.onFieldMinFemale ?? 1,
                })
              }
              className="accent-[var(--mp-primary)]"
            />
            <span>限定场上同时在场男女人数（场上共 {starterCount} 人）</span>
          </label>

          {value.onFieldEnabled && (
            <div className="space-y-1.5 pl-5">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span style={{ color: "var(--mp-text-secondary)" }}>场上男至少</span>
                  <input
                    type="number"
                    min={0}
                    max={starterCount}
                    value={onFieldMale}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        onFieldMinMale: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-14 rounded border px-2 py-1 text-center font-mono text-[12px]"
                    style={fieldStyle}
                  />
                  <span style={{ color: "var(--mp-text-muted)" }}>人</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span style={{ color: "var(--mp-text-secondary)" }}>场上女至少</span>
                  <input
                    type="number"
                    min={0}
                    max={starterCount}
                    value={onFieldFemale}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        onFieldMinFemale: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-14 rounded border px-2 py-1 text-center font-mono text-[12px]"
                    style={fieldStyle}
                  />
                  <span style={{ color: "var(--mp-text-muted)" }}>人</span>
                </div>
              </div>

              {onFieldSumExceeds && (
                <div
                  className="inline-flex items-center gap-1 text-[11px]"
                  style={{ color: "var(--mp-danger)" }}
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    场上男女下限之和（{onFieldMale + onFieldFemale} 人）不能超过场上首发人数（
                    {starterCount} 人）
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
