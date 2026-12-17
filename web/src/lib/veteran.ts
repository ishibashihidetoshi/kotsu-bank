import "server-only";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import prompts from "../../../data/prompts.json";
import { memos } from "./memos";
import { claude } from "./claude";

export const MODEL = "claude-haiku-5-5";
export const MAX_TURNS = 10;

export const Turn = z.object({ q: z.string().trim().min(1).max(500), a: z.string().max(800) });
export type Turn = z.infer<typeof Turn>;

// 評価（eval/interview.py）と同じプロンプト・同じルールの渡し方
const RULES_TEXT = JSON.stringify(
  memos.map(({ id, title, condition, judgment, reason, boundary, story }) => ({ id, title, condition, judgment, reason, boundary, ...(story ? { story } : {}) })),
  null, 1);
const VETERAN_SYSTEM = prompts.veteran_system.replace("{rules}", RULES_TEXT);

// ponytail: 会話の履歴は画面から送られてくるので、ベテランの答えを書き換えられる。被害はその人の会話だけで、長さ・回数・費用の上限で抑える。
// 気になるなら答えに HMAC の署名を付ける
export async function veteranReply(history: Turn[], question: string, apiKey: string): Promise<string | null> {
  const messages = history.flatMap((t) => [{ role: "user" as const, content: t.q }, { role: "assistant" as const, content: t.a }]);
  const res = await claude(apiKey).messages.create({
    model: MODEL, max_tokens: 600, system: VETERAN_SYSTEM,
    messages: [...messages, { role: "user", content: question }],
    output_config: { effort: "low" },
  });
  if (res.stop_reason !== "end_turn") return null;
  const text = res.content.find((b) => b.type === "text")?.text.trim();
  return text ? text.slice(0, 800) : null;
}

export const Memo = z.object({
  title: z.string().max(60), condition: z.string().max(300), judgment: z.string().max(300),
  reason: z.string().max(300), boundary: z.string().max(300),
});
const Memos = z.object({ memos: z.array(Memo).max(10) });
export type Memo = z.infer<typeof Memo>;

// 条件も境目も「不明」のメモは、判断として使えない「あいまいな答え」として印を付ける
const unknown = (x: string) => /^不明[。.]?$/.test(x.trim());
export const isVague = (m: Memo) => unknown(m.condition) && unknown(m.boundary);

export function conversationText(history: Turn[]): string {
  return `<conversation>\n${history.map((t) => `若手：${t.q}\nベテラン：${t.a}`).join("\n\n")}\n</conversation>`;
}

// 残す：会話を判断メモの形にする。形が外れたら捨てる。保存はしない（その場だけ）
export async function summarize(history: Turn[], apiKey: string): Promise<Memo[] | null> {
  const res = await claude(apiKey).beta.messages.parse({
    model: MODEL, max_tokens: 4000, system: prompts.memo_system,
    messages: [{ role: "user", content: conversationText(history) }],
    output_config: { effort: "low", format: betaZodOutputFormat(Memos) },
  });
  if (res.stop_reason !== "end_turn" || !res.parsed_output) return null;
  const m = Memos.safeParse(res.parsed_output);
  return m.success ? m.data.memos : null;
}
