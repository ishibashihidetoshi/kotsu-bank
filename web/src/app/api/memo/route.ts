import { randomUUID } from "node:crypto";
import { z } from "zod";
import { guard, replier } from "@/lib/guard";
import { secret } from "@/lib/secrets";
import { isVague, MAX_TURNS, Turn, summarize } from "@/lib/veteran";

const Body = z.object({ token: z.string().min(1).max(4096), history: z.array(Turn).min(1).max(MAX_TURNS) });

// 残す：会話から判断メモを作って返す（保存しない）
export async function POST(req: Request) {
  const requestId = randomUUID();
  const reply = replier(requestId);
  try {
    const g = await guard(req, Body, reply, 16_000);
    if (g instanceof Response) return g;
    const memos = await summarize(g.body.history, await secret("anthropic-api-key"));
    if (!memos) return reply(502, { remaining: g.remaining, error: "メモにまとめられませんでした" }, "memo-invalid");
    const marked = memos.map((m) => ({ ...m, vague: isVague(m) })).sort((a, b) => Number(a.vague) - Number(b.vague));
    return reply(200, { remaining: g.remaining, memos: marked }, "ok");
  } catch (e) {
    console.error(JSON.stringify({ requestId, error: e instanceof Error ? e.name : "unknown" }));
    return reply(500, { error: "うまくいきませんでした" }, "error");
  }
}
