// 判断メモ30件の埋め込みを、モデルごとに data/embeddings/<id>.json に保存する（手元で1回だけ実行）
// 実行：cd web && npx tsx scripts/embed-memos.ts
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { z } from "zod";
import { EMBEDDERS } from "../src/lib/embed";
import { Rule, memoText } from "../src/lib/schema";

const rules = z.array(Rule).parse(JSON.parse(readFileSync(new URL("../../data/rules.json", import.meta.url), "utf8")));
const dir = new URL("../../data/embeddings/", import.meta.url);
mkdirSync(dir, { recursive: true });

for (const e of Object.values(EMBEDDERS)) {
  const vecs = await e.embed(rules.map(memoText), "document");
  const vectors = Object.fromEntries(rules.map((r, i) => [r.id, vecs[i].map((x) => Math.round(x * 1e6) / 1e6)]));
  writeFileSync(new URL(`${e.id}.json`, dir), JSON.stringify({ model: e.id, vectors }) + "\n");
  console.log(e.id, rules.length, "件", vecs[0].length, "次元");
}
