// /api/ask の関門と「記録がない」の返し方。AI・検索・SSM・Turnstile・DynamoDB はすべて偽物にして、外へは何も送らない
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  turnstile: true,
  counts: new Map<string, number>(),
  answer: vi.fn(),
  embed: vi.fn(async () => [[1, 0, 0]]),
}));

vi.mock("@/lib/secrets", () => ({ secret: async () => "test-value" }));
vi.mock("@/lib/turnstile", () => ({ verifyTurnstile: async () => h.turnstile }));
vi.mock("@/lib/embed", () => ({ getEmbedder: () => ({ embed: h.embed }) }));
vi.mock("@/lib/answer", async (orig) => ({ ...(await orig<typeof import("@/lib/answer")>()), answer: h.answer }));
// DynamoDB の代わり：条件つきの ADD を Map でまねる（上限に達していたら条件違反）
vi.mock("@aws-sdk/client-dynamodb", () => {
  class ConditionalCheckFailedException extends Error {}
  class DynamoDBClient {
    async send(cmd: { input: { Key: { pk: { S: string } }; ExpressionAttributeValues?: Record<string, { N: string }> } }) {
      const pk = cmd.input.Key.pk.S;
      const limit = Number(cmd.input.ExpressionAttributeValues?.[":limit"]?.N);
      const n = h.counts.get(pk) ?? 0;
      if (Number.isNaN(limit)) return { Item: n ? { count: { N: String(n) } } : undefined }; // GetItem
      if (n >= limit) throw new ConditionalCheckFailedException("limit");
      h.counts.set(pk, n + 1);
      return { Attributes: { count: { N: String(n + 1) } } };
    }
  }
  const Cmd = class { constructor(public input: unknown) {} };
  return { DynamoDBClient, ConditionalCheckFailedException, UpdateItemCommand: Cmd, GetItemCommand: Cmd };
});

const { POST } = await import("@/app/api/ask/route");
const { NO_RECORD_TEXT } = await import("@/lib/answer");

const ask = () =>
  POST(new Request("http://localhost/api/ask", {
    method: "POST",
    headers: { origin: "http://localhost", host: "localhost", "content-type": "application/json", "x-forwarded-for": "203.0.113.7" },
    body: JSON.stringify({ token: "t", question: "屋根に太陽光パネルがある家は？" }),
  }));

beforeEach(() => {
  Object.assign(process.env, { DEMO_ENABLED: "true", RATE_TABLE: "t", DAILY_LIMIT_PER_IP: "2", DAILY_LIMIT_TOTAL: "300", EMBED_MODEL: "cohere-v4" });
  h.turnstile = true;
  h.counts.clear();
  h.answer.mockReset().mockResolvedValue({ no_record: true, answer: "ちがう言い回し", memo_ids: [] });
  vi.spyOn(console, "log").mockImplementation(() => {});
});

describe("/api/ask", () => {
  it("Turnstile が通らなければ 403。AI は呼ばない", async () => {
    h.turnstile = false;
    const r = await ask();
    expect(r.status).toBe(403);
    expect(h.answer).not.toHaveBeenCalled();
  });

  it("1日の回数を超えたら 429。残り回数も返す", async () => {
    const a = await (await ask()).json();
    expect(a.remaining).toBe(1);
    const b = await (await ask()).json();
    expect(b.remaining).toBe(0);
    const r = await ask();
    expect(r.status).toBe(429);
    expect(h.answer).toHaveBeenCalledTimes(2);
  });

  it("DEMO_ENABLED=false なら 503。AI は呼ばない", async () => {
    process.env.DEMO_ENABLED = "false";
    expect((await ask()).status).toBe(503);
    expect(h.answer).not.toHaveBeenCalled();
  });

  it("記録がないときは、AI の言い回しによらず決まった文と空の根拠を返す", async () => {
    const body = await (await ask()).json();
    expect(body).toMatchObject({ no_record: true, answer: NO_RECORD_TEXT, memos: [] });
    expect(NO_RECORD_TEXT).toBe("記録がありません。木村さんに確認してください。");
  });
});
