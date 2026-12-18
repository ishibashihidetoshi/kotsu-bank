import "server-only";
import type { z } from "zod";
import { config, type Config } from "./config";
import { secret } from "./secrets";
import { verifyTurnstile } from "./turnstile";
import { hashIp, takeQuota } from "./rateLimit";
import { clientIp, sameOrigin } from "./request";

type Reply = (status: number, body: object, result: string) => Response;

// AI を呼ぶ前の関門。順番：他サイト → 形 → 停止スイッチ → Turnstile → 回数。どれかで止まれば Response を返す
export async function guard<T extends z.ZodType>(req: Request, schema: T, reply: Reply, maxBody = 4096): Promise<{ body: z.infer<T>; cfg: Config; remaining: number } | Response> {
  if (!sameOrigin(req.headers)) return reply(403, { error: "このサイトからの呼び出しだけ受け付けます" }, "origin");
  if (!req.headers.get("content-type")?.startsWith("application/json")) return reply(415, { error: "JSON で送ってください" }, "type");
  const text = await req.text();
  if (text.length > maxBody) return reply(413, { error: "大きすぎます" }, "size");
  let json: unknown;
  try { json = JSON.parse(text); } catch { return reply(400, { error: "形が正しくありません" }, "body"); }
  const body = schema.safeParse(json);
  if (!body.success) return reply(400, { error: "形が正しくありません" }, "body");

  const cfg = config();
  if (!cfg.DEMO_ENABLED) return reply(503, { error: "デモは今止めています" }, "disabled");

  const ip = clientIp(req.headers);
  if (!(await verifyTurnstile((body.data as { token: string }).token, await secret("turnstile-secret"), ip)))
    return reply(403, { error: "人間の確認ができませんでした" }, "turnstile");

  const quota = await takeQuota(hashIp(ip ?? "unknown", await secret("ip-hash-salt")), { perIp: cfg.DAILY_LIMIT_PER_IP, total: cfg.DAILY_LIMIT_TOTAL });
  if (typeof quota === "string") return reply(429, { error: "今日の上限に達しました。明日また試してください", remaining: 0 }, `limit-${quota}`);

  return { body: body.data, cfg, remaining: quota.remaining };
}

// ログには本文を書かない。ID・時間・結果だけ
export function replier(requestId: string, started = Date.now()): Reply {
  return (status, body, result) => {
    console.log(JSON.stringify({ requestId, ms: Date.now() - started, status, result }));
    return Response.json({ ...body, requestId }, { status });
  };
}
