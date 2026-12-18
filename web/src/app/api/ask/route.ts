import { randomUUID } from "node:crypto";
import { z } from "zod";
import { guard, replier } from "@/lib/guard";
import { secret } from "@/lib/secrets";
import { getEmbedder } from "@/lib/embed";
import { memos, memoVectors } from "@/lib/memos";
import { topK } from "@/lib/search";
import { answer, NO_RECORD_TEXT } from "@/lib/answer";

const Body = z.object({ token: z.string().min(1).max(4096), question: z.string().trim().min(1).max(500) });

// 若手の質問 → 埋め込み → 近いメモ上位 SEARCH_K 件 → 根拠つきで答える
export async function POST(req: Request) {
  const requestId = randomUUID();
  const reply = replier(requestId);
  try {
    const g = await guard(req, Body, reply);
    if (g instanceof Response) return g;
    const { body, cfg } = g;

    const [qv] = await getEmbedder(cfg.EMBED_MODEL).embed([body.question], "query");
    const hits = topK(qv, memoVectors(cfg.EMBED_MODEL), cfg.SEARCH_K);
    const found = hits.map((h) => memos.find((m) => m.id === h.id)!);

    const a = await answer(body.question, found, await secret("anthropic-api-key"), cfg.ANSWER_MODEL);
    if (!a) return reply(502, { remaining: g.remaining, error: "うまく答えられませんでした。言い方を変えて試してください" }, "answer-invalid");

    if (a.no_record) return reply(200, { remaining: g.remaining, no_record: true, answer: NO_RECORD_TEXT, memos: [] }, "ok-no-record"); // 表示は必ずこの文にそろえる
    const used = found.filter((m) => a.memo_ids.includes(m.id));
    return reply(200, { remaining: g.remaining, no_record: false, answer: a.answer, memos: used }, "ok-answered");
  } catch (e) {
    console.error(JSON.stringify({ requestId, error: e instanceof Error ? e.name : "unknown" }));
    return reply(500, { error: "うまくいきませんでした" }, "error");
  }
}
