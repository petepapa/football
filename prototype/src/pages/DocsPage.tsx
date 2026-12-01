import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

const pages = [
  ["/dashboard", "工作台", "赛前总览、待办与四段进度"],
  ["/season", "赛事资料", "赛季基本信息、封面与资源摘要"],
  ["/competitions", "比赛设项", "赛事容器与设项列表"],
  ["/discipline/:id?", "设项配置", "年级（可跨年级）、性别、人制、竞赛规则"],
  ["/entries/:id?", "参赛球队", "勾选班级生成球队、领队（班主任）、教练（选填）与种子"],
  ["/stages/:id?", "阶段与编排", "建阶段生成比赛骨架、抽签落位 / 确认对阵"],
  ["/bracket/:id?", "对阵图", "淘汰赛轮次树、循环赛列表与首列冻结交锋矩阵"],
  ["/resources", "场地与时段", "多选兼容人制场地、绑定场地与星期的开放时段、常规比赛日与特殊禁赛日"],
  ["/schedule", "赛程排期", "一键自动排期、单场调场、按日批量顺延与冲突阻断（管理时空）"],
  ["/matches", "赛果录入", "按比赛日与 2 态查看全场次，点击进入单场《比赛记录单》检录、录分与更正（执裁数据）"],
  ["/registration", "报名管理", "Excel 导入 / 逐个添加、审核与设项一键截止"],
  ["/stats", "数据统计", "赛中实时查看分组/循环积分榜、淘汰赛进程、射手榜、停赛预警与 MVP 榜"],
  ["/awards", "表彰发布", "分设项完赛校验、确认团队与个人奖项、发布表彰并批量导出奖状与总结报告"],
  ["/handbook", "秩序册", "设项 / 赛季两级导出、姓名脱敏（*）与最近导出记录"],
  ["/mobile", "移动端原型", "APP 端稳态 4 Tab 基础框架与左机右文交互展示台"],
];

const stack = [
  ["框架", "Vite 5 + React 18 + TypeScript"],
  ["路由", "React Router 6（BrowserRouter）"],
  ["样式", "Tailwind CSS 3，主题色使用 CSS 变量"],
  ["组件", "shadcn/ui（Radix 原语），源码在 src/components/ui"],
  ["图标", "lucide-react"],
  ["数据", "本地模拟数据，集中在 src/lib/data.ts"],
];

export function DocsPage() {
  return (
    <div className="mx-auto grid w-full max-w-[1120px] gap-5 px-8 py-9">
      <div>
        <h1 className="text-[20px] font-semibold tracking-tight">开发文档</h1>
        <p className="mt-1 max-w-[760px] text-[12.5px] leading-relaxed text-muted-foreground">
          本原型覆盖校园足球赛事平台的赛前完整链路：赛事建项（赛事资料 / 比赛设项 / 设项配置 / 参赛球队）→
          编排赛程（阶段与编排 / 对阵图 / 赛程排期）与报名管理（并行）→ 赛前产物（秩序册）。所有页面均为真实路由，可直接复制链接分享。
        </p>
      </div>

      <Card className="surface">
        <CardHeader className="pb-4">
          <CardTitle>页面清单</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[210px]">路径</TableHead>
                <TableHead className="w-[140px]">页面</TableHead>
                <TableHead>说明</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pages.map(([path, name, desc]) => (
                <TableRow key={path}>
                  <TableCell className="font-mono text-[11.5px] text-primary">{path}</TableCell>
                  <TableCell className="font-medium">{name}</TableCell>
                  <TableCell className="text-muted-foreground">{desc}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="mt-3 text-[11px] text-muted-foreground">
            设项 id：d1 三年级、d2 四年级、d3 五年级、d4 六年级。例如 /bracket/d3 直接打开五年级对阵图。
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="surface">
          <CardHeader className="pb-4">
            <CardTitle>技术栈</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {stack.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[64px_1fr] gap-2 text-[12px]">
                <span className="text-muted-foreground">{k}</span>
                <span>{v}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="surface">
          <CardHeader className="pb-4">
            <CardTitle>启动与部署</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2.5">
            <div className="rounded-lg bg-muted/60 px-3 py-2.5 font-mono text-[11.5px] leading-relaxed">
              npm install
              <br />
              npm run dev&nbsp;&nbsp;&nbsp;# http://localhost:5180
              <br />
              npm run build&nbsp;&nbsp;# 产出 dist
            </div>
            <div className="text-[11.5px] leading-relaxed text-muted-foreground">
              Vercel 导入仓库后，Root Directory 选择 <span className="font-mono">prototype</span>，框架自动识别为 Vite。
              仓库已包含 <span className="font-mono">vercel.json</span>，配置了 SPA 重写，深链接可直接访问。
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["Vite", "React 18", "TypeScript", "Tailwind", "shadcn/ui", "React Router"].map((t) => (
                <Badge key={t} variant="secondary">
                  {t}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="surface">
        <CardHeader className="pb-4">
          <CardTitle>目录结构</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto rounded-lg bg-muted/60 px-4 py-3 font-mono text-[11.5px] leading-relaxed text-foreground/80">
{`src/
├── components/
│   ├── layout/     AppShell · PrototypeBar · PrototypeFooter
│   └── ui/         shadcn/ui 组件
├── lib/            data.ts（模拟数据）· drawStore.ts（抽签状态）· guides.ts（页面说明）
├── pages/          PC 页面
├── App.tsx         路由表
└── index.css       主题变量`}
          </pre>
        </CardContent>
      </Card>

      <Card className="surface">
        <CardHeader className="pb-4">
          <CardTitle>交接说明</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-[12px] leading-relaxed text-muted-foreground">
          <div>1. 路由集中在 src/App.tsx，新增页面在此注册；PC 页面共用 AppShell 布局。</div>
          <div>2. 全部数据来自 src/lib/data.ts，接入接口时保持字段名不变即可，页面层无需改动。</div>
          <div>3. 页面内多数按钮为视觉状态，未接业务逻辑；每页底部 footer 写明了预期操作与注意事项。</div>
          <div>4. 术语、字段与规则以《校园足球赛事平台-V1短期开发版本.md》为准。</div>
        </CardContent>
      </Card>
    </div>
  );
}
