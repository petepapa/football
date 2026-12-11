import * as React from "react";
import { BookOpen, Code2, Copy, FileText, ListTree, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export interface DocPageItem {
  path: string;
  name: string;
  desc: string;
}

export interface MarkdownDocViewerProps {
  projectTitle: string;
  docBadge?: string;
  summary: string;
  markdown: string;
  pages: DocPageItem[];
  pagesFootnote?: string;
  stack: [string, string][];
  deployCommand?: string;
  deployHint?: string;
  directoryTree: string;
  handoffNotes: string[];
  extraHeaderAction?: React.ReactNode;
}

interface HeadingNode {
  id: string;
  level: number;
  text: string;
}

function slugify(text: string, idx: number): string {
  const clean = text
    .trim()
    .replace(/[`*_~[\]()]/g, "")
    .replace(/\s+/g, "-")
    .toLowerCase();
  return `sec-${idx}-${clean.slice(0, 32)}`;
}

function parseHeadings(markdown: string): HeadingNode[] {
  const lines = markdown.split(/\r?\n/);
  const result: HeadingNode[] = [];
  let inCode = false;
  lines.forEach((line, idx) => {
    if (line.trim().startsWith("```")) {
      inCode = !inCode;
      return;
    }
    if (inCode) return;
    const m = line.match(/^(#{1,3})\s+(.+)$/);
    if (m) {
      result.push({
        id: slugify(m[2], idx),
        level: m[1].length,
        text: m[2].replace(/\*\*/g, "").trim(),
      });
    }
  });
  return result;
}

function renderInline(text: string): React.ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length >= 2) {
      return (
        <code
          key={i}
          className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11.5px] text-primary"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length >= 4) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function splitTableRow(row: string): string[] {
  const trimmed = row.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((c) => c.trim());
}

function isSeparatorRow(row: string): boolean {
  const cells = splitTableRow(row);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function MarkdownContent({ markdown }: { markdown: string }) {
  const lines = React.useMemo(() => markdown.split(/\r?\n/), [markdown]);
  const elements: React.ReactNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trimEnd();

    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Code block
    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      elements.push(
        <div key={`code-${i}`} className="my-3 overflow-hidden rounded-xl border bg-muted/50">
          {lang && (
            <div className="border-b bg-muted/70 px-3 py-1 font-mono text-[10.5px] text-muted-foreground">
              {lang}
            </div>
          )}
          <pre className="overflow-x-auto px-4 py-3 font-mono text-[11.5px] leading-relaxed text-foreground/90">
            {codeLines.join("\n")}
          </pre>
        </div>
      );
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      elements.push(<hr key={`hr-${i}`} className="my-5 border-border/80" />);
      i += 1;
      continue;
    }

    // Headings
    const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const text = hMatch[2].trim();
      const id = slugify(text, i);
      if (level === 1) {
        elements.push(
          <h1
            key={`h-${i}`}
            id={id}
            className="scroll-mt-20 border-b pb-2.5 text-[20px] font-bold tracking-tight text-foreground"
          >
            {renderInline(text)}
          </h1>
        );
      } else if (level === 2) {
        elements.push(
          <h2
            key={`h-${i}`}
            id={id}
            className="mt-7 scroll-mt-20 border-l-4 border-primary pl-3 text-[16.5px] font-semibold tracking-tight text-foreground"
          >
            {renderInline(text)}
          </h2>
        );
      } else if (level === 3) {
        elements.push(
          <h3
            key={`h-${i}`}
            id={id}
            className="mt-5 scroll-mt-20 text-[14px] font-semibold text-foreground"
          >
            {renderInline(text)}
          </h3>
        );
      } else {
        elements.push(
          <h4
            key={`h-${i}`}
            id={id}
            className="mt-4 scroll-mt-20 text-[13px] font-semibold text-foreground/90"
          >
            {renderInline(text)}
          </h4>
        );
      }
      i += 1;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      elements.push(
        <blockquote
          key={`q-${i}`}
          className="my-3 rounded-r-xl border-l-4 border-primary/60 bg-primary/5 px-4 py-2.5 text-[12.5px] leading-relaxed text-foreground/85"
        >
          {quoteLines.map((ql, qi) => (
            <p key={qi} className={qi > 0 ? "mt-1" : ""}>
              {renderInline(ql)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // GFM Table
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      lines[i + 1].includes("|") &&
      isSeparatorRow(lines[i + 1])
    ) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      elements.push(
        <div key={`tbl-${i}`} className="my-3 overflow-x-auto rounded-xl border bg-card">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead className="bg-muted/60">
              <tr>
                {headers.map((h, hi) => (
                  <th
                    key={hi}
                    className="whitespace-nowrap border-b px-3 py-2 font-semibold text-foreground"
                  >
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri} className="border-b last:border-b-0 hover:bg-muted/25">
                  {headers.map((_, ci) => (
                    <td
                      key={ci}
                      className="px-3 py-2 align-top leading-relaxed text-foreground/85"
                    >
                      {renderInline(r[ci] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i += 1;
      }
      elements.push(
        <ul key={`ul-${i}`} className="my-2 grid gap-1.5 pl-5 text-[12.5px] leading-relaxed text-foreground/85 list-disc">
          {items.map((item, ii) => (
            <li key={ii}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i += 1;
      }
      elements.push(
        <ol key={`ol-${i}`} className="my-2 grid gap-1.5 pl-5 text-[12.5px] leading-relaxed text-foreground/85 list-decimal">
          {items.map((item, ii) => (
            <li key={ii}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph
    const paraLines: string[] = [line];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,4}\s|```|---+$|>|\s*[-*]\s+|\s*\d+\.\s+)/.test(lines[i])
    ) {
      if (
        lines[i].includes("|") &&
        i + 1 < lines.length &&
        isSeparatorRow(lines[i + 1])
      ) {
        break;
      }
      paraLines.push(lines[i].trimEnd());
      i += 1;
    }
    elements.push(
      <p key={`p-${i}`} className="my-2 text-[12.5px] leading-relaxed text-foreground/85">
        {renderInline(paraLines.join(" "))}
      </p>
    );
  }

  return <div className="space-y-1">{elements}</div>;
}

export function MarkdownDocViewer({
  projectTitle,
  docBadge = "V1.0 开发规范",
  summary,
  markdown,
  pages,
  pagesFootnote,
  stack,
  deployCommand = "npm install\nnpm run dev   # http://localhost:5180\nnpm run build # 产出 dist",
  deployHint = "仓库根目录 prototype/ 已配置 vercel.json SPA 重写，所有深链接均可直接访问。",
  directoryTree,
  handoffNotes,
  extraHeaderAction,
}: MarkdownDocViewerProps) {
  const [activeTab, setActiveTab] = React.useState<"spec" | "handoff">("spec");
  const [tocQuery, setTocQuery] = React.useState("");

  const headings = React.useMemo(() => parseHeadings(markdown), [markdown]);
  const filteredHeadings = React.useMemo(() => {
    const q = tocQuery.trim().toLowerCase();
    if (!q) return headings;
    return headings.filter((h) => h.text.toLowerCase().includes(q));
  }, [headings, tocQuery]);

  const copyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      toast.success("已复制完整 Markdown 开发文档");
    } catch {
      toast.info("浏览器暂不支持剪贴板写入，可直接查看正文");
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-[1280px] gap-5 px-6 py-8">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border bg-card p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-primary/10 text-primary hover:bg-primary/15">{docBadge}</Badge>
            <span className="text-[12px] text-muted-foreground">{projectTitle}</span>
          </div>
          <h1 className="mt-2 text-[21px] font-semibold tracking-tight">开发文档与产品规格</h1>
          <p className="mt-1 max-w-[820px] text-[12.5px] leading-relaxed text-muted-foreground">
            {summary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <div className="flex items-center rounded-xl border bg-muted/40 p-1 text-[12px]">
            <button
              type="button"
              onClick={() => setActiveTab("spec")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors",
                activeTab === "spec"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <BookOpen className="h-3.5 w-3.5" />
              V1.0 产品开发文档
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("handoff")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors",
                activeTab === "handoff"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Code2 className="h-3.5 w-3.5" />
              原型页面与交接说明
            </button>
          </div>

          <Button variant="outline" size="sm" className="h-9 gap-1.5" onClick={copyMarkdown}>
            <Copy className="h-3.5 w-3.5" />
            复制文档
          </Button>
          {extraHeaderAction}
        </div>
      </div>

      {activeTab === "spec" ? (
        <div className="grid items-start gap-6 lg:grid-cols-[260px_1fr]">
          <aside className="rounded-2xl border bg-card p-4 shadow-sm lg:sticky lg:top-16">
            <div className="mb-2.5 flex items-center gap-1.5 text-[12px] font-semibold">
              <ListTree className="h-3.5 w-3.5 text-primary" />
              文档目录
            </div>
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={tocQuery}
                onChange={(e) => setTocQuery(e.target.value)}
                placeholder="筛选章节..."
                className="h-8 pl-8 text-[12px]"
              />
            </div>
            <nav className="max-h-[65vh] space-y-1 overflow-y-auto pr-1">
              {filteredHeadings.map((h) => (
                <a
                  key={h.id}
                  href={`#${h.id}`}
                  className={cn(
                    "block rounded-md px-2 py-1 text-[11.5px] leading-snug text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                    h.level === 1 && "font-semibold text-foreground",
                    h.level === 2 && "font-medium text-foreground/90",
                    h.level === 3 && "pl-4 text-[11px]"
                  )}
                >
                  {h.text}
                </a>
              ))}
            </nav>
          </aside>

          <article className="min-w-0 rounded-2xl border bg-card p-6 shadow-sm md:p-8">
            <MarkdownContent markdown={markdown} />
          </article>
        </div>
      ) : (
        <div className="grid gap-5">
          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-[15px]">
                <FileText className="h-4 w-4 text-primary" />
                原型页面清单
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[240px]">路径</TableHead>
                    <TableHead className="w-[150px]">页面</TableHead>
                    <TableHead>说明</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pages.map((p) => (
                    <TableRow key={p.path}>
                      <TableCell className="font-mono text-[11.5px] text-primary">
                        {p.path}
                      </TableCell>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell className="text-muted-foreground">{p.desc}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {pagesFootnote && (
                <p className="mt-3 text-[11px] text-muted-foreground">{pagesFootnote}</p>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-5 md:grid-cols-2">
            <Card className="surface">
              <CardHeader className="pb-4">
                <CardTitle className="text-[15px]">技术栈</CardTitle>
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
                <CardTitle className="text-[15px]">启动与部署</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2.5">
                <pre className="rounded-lg bg-muted/60 px-3 py-2.5 font-mono text-[11.5px] leading-relaxed">
                  {deployCommand}
                </pre>
                <div className="text-[11.5px] leading-relaxed text-muted-foreground">
                  {deployHint}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle className="text-[15px]">目录结构</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="overflow-x-auto rounded-lg bg-muted/60 px-4 py-3 font-mono text-[11.5px] leading-relaxed text-foreground/80">
                {directoryTree}
              </pre>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardHeader className="pb-4">
              <CardTitle className="text-[15px]">交接说明</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-[12px] leading-relaxed text-muted-foreground">
              {handoffNotes.map((note, idx) => (
                <div key={idx}>
                  {idx + 1}. {note}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
