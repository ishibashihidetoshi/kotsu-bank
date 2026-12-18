import { randomUUID } from "node:crypto";
import { z } from "zod";
import { guard, replier } from "@/lib/guard";
import { secret } from "@/lib/secrets";
import { MAX_TURNS, Turn, veteranReply } from "@/lib/veteran";

const Body = z.object({
  token: z.string().min(1).max(4096),
  history: z.array(Turn).max(MAX_TURNS - 1),
  question: z.string().trim().min(1).max(500),
});

// 自分で聞いてみる：訪問者がベテラン役に1つ質問する（10往復まで）
export async function POST(req: Request) {
  const requestId = randomUUID();
  const reply = replier(requestId);
  try {
    const g = await guard(req, Body, reply, 16_000);
    if (g instanceof Response) return g;
    const a = await veteranReply(g.body.history, g.body.question, await secret("anthropic-api-key"));
    if (!a) return reply(502, { remaining: g.remaining, error: "うまく答えられませんでした。言い方を変えて試してください" }, "veteran-invalid");
    return reply(200, { remaining: g.remaining, answer: a }, "ok");
  } catch (e) {
    console.error(JSON.stringify({ requestId, error: e instanceof Error ? e.name : "unknown" }));
    return reply(500, { error: "うまくいきませんでした" }, "error");
  }
}
