import { randomUUID } from "node:crypto";
import { z } from "zod";
import { config } from "@/lib/config";
import { secret } from "@/lib/secrets";
import { verifyTurnstile } from "@/lib/turnstile";
import { hashIp, takeQuota } from "@/lib/rateLimit";
import { embedTitan } from "@/lib/embed";
import { clientIp, sameOrigin } from "@/lib/request";

const MAX_BODY = 4096;
const Body = z.object({ token: z.string().min(1).max(4096) });

// 段階1の疎通確認：停止スイッチ → Turnstile → 回数 → Bedrock の順に通す
export async function POST(req: Request) {
  const requestId = randomUUID();
  const started = Date.now();
  const reply = (status: number, body: object, result: string) => {
    // ログには本文を書かない。ID・時間・結果だけ
    console.log(JSON.stringify({ requestId, ms: Date.now() - started, status, result }));
    return Response.json({ ...body, requestId }, { status });
  };

  try {
    if (!sameOrigin(req.headers)) return reply(403, { error: "このサイトからの呼び出しだけ受け付けます" }, "origin");
    if (!req.headers.get("content-type")?.startsWith("application/json")) return reply(415, { error: "JSON で送ってください" }, "type");
    const text = await req.text();
    if (text.length > MAX_BODY) return reply(413, { error: "大きすぎます" }, "size");
    const body = Body.safeParse(JSON.parse(text));
    if (!body.success) return reply(400, { error: "形が正しくありません" }, "body");

    const cfg = config();
    if (!cfg.DEMO_ENABLED) return reply(503, { error: "デモは今止めています" }, "disabled");

    const ip = clientIp(req.headers);
    if (!(await verifyTurnstile(body.data.token, await secret("turnstile-secret"), ip)))
      return reply(403, { error: "人間の確認ができませんでした" }, "turnstile");

    const quota = await takeQuota(hashIp(ip ?? "unknown", await secret("ip-hash-salt")), {
      perIp: cfg.DAILY_LIMIT_PER_IP,
      total: cfg.DAILY_LIMIT_TOTAL,
    });
    if (quota !== "ok") return reply(429, { error: "今日の上限に達しました。明日また試してください" }, `limit-${quota}`);

    const vec = await embedTitan("外壁塗装の見積もり");
    return reply(200, { ok: true, dims: vec.length }, "ok");
  } catch (e) {
    console.error(JSON.stringify({ requestId, error: e instanceof Error ? e.name : "unknown" }));
    return reply(500, { error: "うまくいきませんでした" }, "error"); // 安全側：詳細は出さない
  }
}
