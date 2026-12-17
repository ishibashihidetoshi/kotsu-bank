import { describe, expect, it } from "vitest";
import { parseConfig } from "@/lib/config";
import { verifyTurnstile } from "@/lib/turnstile";
import { dayKey, hashIp } from "@/lib/rateLimit";
import { clientIp, sameOrigin } from "@/lib/request";

const ok = (body: unknown, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;

describe("設定値", () => {
  it("足りなければ失敗する", () => {
    expect(() => parseConfig({ DEMO_ENABLED: "true" })).toThrow();
    expect(() => parseConfig({ DEMO_ENABLED: "yes", RATE_TABLE: "t" })).toThrow();
  });
  it("DEMO_ENABLED=false で止まる値になる", () => {
    const c = parseConfig({ DEMO_ENABLED: "false", RATE_TABLE: "t" });
    expect(c).toEqual({ DEMO_ENABLED: false, RATE_TABLE: "t", DAILY_LIMIT_PER_IP: 20, DAILY_LIMIT_TOTAL: 300, EMBED_MODEL: "titan-v2", SEARCH_K: 3, ANSWER_MODEL: "claude-haiku-5-5" });
  });
});

describe("Turnstile の検証", () => {
  it("success: true だけを通す", async () => {
    expect(await verifyTurnstile("t", "s", undefined, ok({ success: true }))).toBe(true);
    expect(await verifyTurnstile("t", "s", undefined, ok({ success: false }))).toBe(false);
    expect(await verifyTurnstile("t", "s", undefined, ok({ success: "true" }))).toBe(false);
  });
  it("トークンなし・通信エラー・500 は止める側", async () => {
    expect(await verifyTurnstile("", "s", undefined, ok({ success: true }))).toBe(false);
    expect(await verifyTurnstile("t", "s", undefined, (async () => { throw new Error("x"); }) as typeof fetch)).toBe(false);
    expect(await verifyTurnstile("t", "s", undefined, ok({ success: true }, 500))).toBe(false);
  });
});

describe("回数制限の部品", () => {
  it("IP は秘密の値でハッシュ化され、元の IP を含まない", () => {
    const h = hashIp("203.0.113.5", "salt");
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toBe(hashIp("203.0.113.5", "other"));
  });
  it("日付の区切りは日本時間", () => {
    expect(dayKey(new Date("2026-12-17T14:59:00Z"))).toBe("2026-12-17");
    expect(dayKey(new Date("2026-12-17T15:00:00Z"))).toBe("2026-12-18");
  });
});

describe("Origin の確認", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("同じホストだけ通す", () => {
    expect(sameOrigin(h({ origin: "https://a.example", host: "a.example" }))).toBe(true);
    expect(sameOrigin(h({ origin: "https://evil.example", host: "a.example" }))).toBe(false);
    expect(sameOrigin(h({ host: "a.example" }))).toBe(false);
  });
});

describe("訪問者の IP", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("CloudFront の値を使い、ポートと [] を外す", () => {
    expect(clientIp(h({ "cloudfront-viewer-address": "198.51.100.1:443", "x-forwarded-for": "203.0.113.7" }), false)).toBe("198.51.100.1");
    expect(clientIp(h({ "cloudfront-viewer-address": "[2001:db8::1]:443" }), false)).toBe("2001:db8::1");
  });
  it("本番では偽装できる x-forwarded-for を使わない", () => {
    expect(clientIp(h({ "x-forwarded-for": "203.0.113.7" }), false)).toBeUndefined();
    expect(clientIp(h({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }), true)).toBe("203.0.113.7");
  });
});
