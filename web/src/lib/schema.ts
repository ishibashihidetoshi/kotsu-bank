import { z } from "zod";

// 隠しルール＝判断メモの正解。条件・判断・理由に加えて、判断が反転する境目と、痛い目を見た話
export const Rule = z.object({
  id: z.string().regex(/^R\d{2}$/),
  category: z.enum(["受ける・断る", "いくら", "進め方"]),
  title: z.string().min(1),
  condition: z.string().min(1),
  judgment: z.string().min(1),
  reason: z.string().min(1),
  boundary: z.string().min(1),
  story: z.string().min(1).optional(),
});

// 評価の問題。none は「記録がない」と答えられるかを測る
export const Question = z.object({
  id: z.string().regex(/^Q\d{2}$/),
  kind: z.enum(["direct", "boundary", "multi", "none"]),
  question: z.string().min(1).max(500),
  rule_ids: z.array(z.string().regex(/^R\d{2}$/)),
  expected: z.string().min(1),
});

export type Rule = z.infer<typeof Rule>;
export type Question = z.infer<typeof Question>;

// 埋め込みに使う文。境目も入れる（「40cm なら？」のような質問を拾うため）
export const memoText = (m: Rule) => `${m.title}\n条件：${m.condition}\n判断：${m.judgment}\n理由：${m.reason}\n境目：${m.boundary}`;
