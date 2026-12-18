import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bluetooth,
  FileText,
  Globe,
  Layers,
  LayoutGrid,
  Monitor,
  Play,
  Smartphone,
  Trophy,
} from "lucide-react";
import homeCoverFootball from "@/assets/home-cover-football.jpg";
import homeCoverMaster from "@/assets/home-cover-master.jpg";
import homeCoverSmartRope from "@/assets/home-cover-smart-rope.svg";
import huoliLogo from "@/assets/huoli-logo.svg";
import { HOME_PROJECTS, PROJECTS, type ProjectId } from "@/platform/registry";
import { MasterThemeToggle } from "@/projects/master-platform/MasterThemeToggle";
import { MENU_GROUPS, MENU_ITEMS } from "@/projects/master-platform/menuData";
import "@/projects/master-platform/masterPlatform.css";

const COVER_IMAGE_MAP: Partial<Record<ProjectId, string>> = {
  football: homeCoverFootball,
};

export function PlatformHomePage() {
  const navigate = useNavigate();
  const planned = PROJECTS.filter((p) => p.status === "planned");

  const masterSummary = `跨体育项目通用菜单架构（${MENU_GROUPS.length} 大分组 · ${MENU_ITEMS.length} 项页面），支持多级权限一致性预览与暗黑模式`;

  return (
    <div className="mp-root flex min-h-screen flex-col">
      {/* 与「赛事总平台原型设计」统一的皇室蓝渐变顶栏 */}
      <header className="mp-header sticky top-0 z-40 h-[52px] shrink-0">
        <div className="mx-auto flex h-full max-w-[1160px] items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-2.5">
            <img
              src={huoliLogo}
              alt="全国学生健康活力大赛"
              className="h-8 w-8 rounded-full bg-white p-0.5 shadow-sm"
            />
            <span className="text-[15px] font-semibold tracking-tight text-white">
              全国学生健康活力大赛
            </span>
            <span className="text-white/40">/</span>
            <span className="text-[13px] text-white/90">原型中心</span>
          </div>

          <MasterThemeToggle />
        </div>
      </header>

      {/* 简约封面卡片画布 */}
      <main className="flex-1 px-5 py-8">
        <div className="mx-auto max-w-[1160px] space-y-6">
          {/* 3 列等高简约卡片 */}
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {/* 卡片 1：赛事总平台原型设计（首位） */}
            <article className="mp-card mp-card-hover group flex flex-col overflow-hidden">
              <button
                type="button"
                onClick={() => navigate("/master-platform")}
                className="relative aspect-[16/9] w-full overflow-hidden text-left focus-visible:outline-none"
                aria-label="进入赛事总平台原型设计"
              >
                <img
                  src={homeCoverMaster}
                  alt="赛事总平台原型设计封面"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </button>

              <div className="flex flex-1 flex-col p-4">
                <div className="min-w-0">
                  <h2 className="truncate text-[16px] font-semibold tracking-tight">
                    赛事总平台原型设计
                  </h2>
                  <p
                    className="mt-1.5 truncate text-[12.5px]"
                    style={{ color: "var(--mp-text-muted)" }}
                    title={masterSummary}
                  >
                    {masterSummary}
                  </p>
                </div>

                <div
                  className="mt-4 space-y-2 border-t pt-3.5"
                  style={{ borderColor: "var(--mp-border)" }}
                >
                  <button
                    type="button"
                    onClick={() => navigate("/master-platform")}
                    className="mp-btn-primary inline-flex h-9 w-full items-center justify-center gap-1.5 text-[13px] font-medium"
                  >
                    <span>进入总平台原型</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => navigate("/master-platform/overview")}
                      className="mp-btn-secondary inline-flex h-8 items-center justify-center gap-1 text-[12px]"
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      <span>总览对照</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("/master-platform/page/tournament")}
                      className="mp-btn-secondary inline-flex h-8 items-center justify-center gap-1 text-[12px]"
                    >
                      <Trophy className="h-3.5 w-3.5" />
                      <span>赛事管理</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>

            {/* 卡片 2：公开展示独立专项原型（足球） */}
            {HOME_PROJECTS.map((proj) => {
              const coverSrc = COVER_IMAGE_MAP[proj.id];
              const subLinks: {
                label: string;
                path: string;
                icon: typeof Smartphone;
                external?: boolean;
              }[] = [
                { label: "移动端", path: proj.mobileEntry, icon: Smartphone },
                ...(proj.portalEntry
                  ? [{ label: "专题页", path: proj.portalEntry, icon: Globe, external: true }]
                  : []),
                { label: "文档", path: proj.docsEntry, icon: FileText },
              ];

              return (
                <article
                  key={proj.id}
                  className="mp-card mp-card-hover group flex flex-col overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => navigate(proj.pcEntry)}
                    className="relative aspect-[16/9] w-full overflow-hidden text-left focus-visible:outline-none"
                    aria-label={`进入${proj.shortName} PC 管理端`}
                  >
                    {coverSrc && (
                      <img
                        src={coverSrc}
                        alt={`${proj.shortName}封面`}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    )}
                  </button>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="min-w-0">
                      <h2 className="truncate text-[16px] font-semibold tracking-tight">
                        {proj.shortName}
                      </h2>
                      <p
                        className="mt-1.5 truncate text-[12.5px]"
                        style={{ color: "var(--mp-text-muted)" }}
                        title={proj.tagline}
                      >
                        {proj.tagline}
                      </p>
                    </div>

                    <div
                      className="mt-4 space-y-2 border-t pt-3.5"
                      style={{ borderColor: "var(--mp-border)" }}
                    >
                      <button
                        type="button"
                        onClick={() => navigate(proj.pcEntry)}
                        className="mp-btn-primary inline-flex h-9 w-full items-center justify-center gap-1.5 text-[13px] font-medium"
                      >
                        <Monitor className="h-3.5 w-3.5" />
                        <span>进入 PC 管理端</span>
                      </button>

                      <div
                        className={`grid gap-2 ${
                          subLinks.length === 3 ? "grid-cols-3" : "grid-cols-2"
                        }`}
                      >
                        {subLinks.map((link) => {
                          const SubIcon = link.icon;
                          if (link.external) {
                            return (
                              <a
                                key={link.path}
                                href={link.path}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mp-btn-secondary inline-flex h-8 items-center justify-center gap-1 text-[12px]"
                              >
                                <SubIcon className="h-3.5 w-3.5" />
                                <span>{link.label}</span>
                              </a>
                            );
                          }
                          return (
                            <button
                              key={link.path}
                              type="button"
                              onClick={() => navigate(link.path)}
                              className="mp-btn-secondary inline-flex h-8 items-center justify-center gap-1 text-[12px]"
                            >
                              <SubIcon className="h-3.5 w-3.5" />
                              <span>{link.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}

            {/* 卡片 3：智能跳绳 · App 端独立原型 */}
            <article className="mp-card mp-card-hover group flex flex-col overflow-hidden">
              <button
                type="button"
                onClick={() => navigate("/smart-rope")}
                className="relative aspect-[16/9] w-full overflow-hidden text-left focus-visible:outline-none"
                aria-label="进入智能跳绳 App 端原型"
              >
                <img
                  src={homeCoverSmartRope}
                  alt="智能跳绳 App 端原型封面"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </button>

              <div className="flex flex-1 flex-col p-4">
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="truncate text-[16px] font-semibold tracking-tight">
                      智能跳绳 · App 端原型
                    </h2>
                    <span
                      className="inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[10.5px] font-medium"
                      style={{
                        backgroundColor: "var(--mp-primary-soft)",
                        borderColor: "var(--mp-primary-soft-border)",
                        color: "var(--mp-primary)",
                      }}
                    >
                      <Bluetooth className="h-3 w-3" />
                      独立手机原型
                    </span>
                  </div>
                  <p
                    className="mt-1.5 truncate text-[12.5px]"
                    style={{ color: "var(--mp-text-muted)" }}
                    title="蓝牙设备检查 → 按可用设备自动分批 → 固定编号轮换录入 → 手工调整与进度追踪"
                  >
                    蓝牙设备检查 → 按可用设备自动分批 → 固定编号轮换录入 → 手工调整与进度追踪
                  </p>
                </div>

                <div
                  className="mt-4 space-y-2 border-t pt-3.5"
                  style={{ borderColor: "var(--mp-border)" }}
                >
                  <button
                    type="button"
                    onClick={() => navigate("/smart-rope")}
                    className="mp-btn-primary inline-flex h-9 w-full items-center justify-center gap-1.5 text-[13px] font-medium"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>进入 App 端原型</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => navigate("/smart-rope")}
                      className="mp-btn-secondary inline-flex h-8 items-center justify-center gap-1 text-[12px]"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>开始体验</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("/smart-rope?view=storyboard")}
                      className="mp-btn-secondary inline-flex h-8 items-center justify-center gap-1 text-[12px]"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>流程分镜</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          </div>

          {/* 极简规划中提示行 */}
          {planned.length > 0 && (
            <div
              className="mp-card flex flex-wrap items-center gap-2 px-4 py-2.5 text-[12px]"
              style={{ color: "var(--mp-text-muted)" }}
            >
              <span className="font-medium" style={{ color: "var(--mp-text-secondary)" }}>
                后续规划专项：
              </span>
              {planned.map((p) => (
                <span
                  key={p.id}
                  className="rounded border px-2 py-0.5 text-[11px]"
                  style={{
                    backgroundColor: "var(--mp-card-subtle)",
                    borderColor: "var(--mp-border)",
                  }}
                >
                  {p.shortName}
                </span>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
