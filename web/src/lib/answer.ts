import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Rule } from "./schema";
import { memoText } from "./schema";
import prompts from "../../../data/prompts.json";

// AI に返させる形。外れたら捨てる
// no_record：メモで答えられない（記録がない）とき true。言い回しではなく、この値で機械的に数える
export const Answer = z.object({
  no_record: z.boolean(),
  answer: z.string().max(600),
  memo_ids: z.array(z.string()),
});
export type Answer = z.infer<typeof Answer>;

// プロンプトは公開してよい（秘密は鍵だけ）。評価（eval/）と同じものを使うため data/prompts.json に置く。質問は <question> の中のデータとして扱わせる
export const NO_RECORD_TEXT = "記録がありません。木村さんに確認してください。";

export const SYSTEM = prompts.answer_system;

export function buildUserMessage(question: string, found: Rule[]): string {
  const memos = found.map((m) => `<memo id="${m.id}">\n${memoText(m)}\n</memo>`).join("\n");
  return `<memos>\n${memos}\n</memos>\n\n<question>\n${question}\n</question>`;
}

// 形は合っていても、渡していないメモを根拠にしていたら捨てる（作り話の根拠を防ぐ）
export function checkAnswer(a: Answer, givenIds: string[]): boolean {
  if (a.no_record) return a.memo_ids.length === 0;
  return a.memo_ids.length > 0 && a.memo_ids.every((id) => givenIds.includes(id));
}

let client: Anthropic | undefined;

export async function answer(question: string, found: Rule[], apiKey: string, model: string): Promise<Answer | null> {
  client ??= new Anthropic({ apiKey, maxRetries: 1, timeout: 60_000 });
  const res = await client.beta.messages.parse({
    model,
    max_tokens: 4000,
    system: SYSTEM,
    messages: [{ role: "user", content: buildUserMessage(question, found) }],
    output_config: { effort: "low", format: betaZodOutputFormat(Answer) },
    // 安全のための拒否が出たとき、サーバー側で別のモデルに回す（Haiku はこの仕組みがないので付けない）
    ...(model.includes("haiku") ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }),
  });
  if (res.stop_reason !== "end_turn" || !res.parsed_output) return null;
  const a = Answer.safeParse(res.parsed_output);
  return a.success && checkAnswer(a.data, found.map((m) => m.id)) ? a.data : null;
}
