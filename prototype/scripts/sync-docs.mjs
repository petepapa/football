import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const protoRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(protoRoot, "..");
const outDir = path.resolve(protoRoot, "src/content/docs");

fs.mkdirSync(outDir, { recursive: true });

const mappings = [
  ["校园足球赛事平台-V1短期开发版本.md", "football-v1.md"],
  ["校园体测联赛平台-V1短期开发版本.md", "fitness-v1.md"],
  ["校园赛事平台-多项目公共架构说明.md", "platform-architecture.md"],
];

for (const [srcName, destName] of mappings) {
  const srcPath = path.join(repoRoot, srcName);
  const destPath = path.join(outDir, destName);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing source doc: ${srcPath}`);
  }
  fs.copyFileSync(srcPath, destPath);
  console.log(`Synced ${srcName} -> src/content/docs/${destName}`);
}
