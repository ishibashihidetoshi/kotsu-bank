import { describe, expect, it } from "vitest";
import { conversationText, Turn } from "@/lib/veteran";

describe("自分で聞いてみる", () => {
  it("1回の質問は500文字まで、空は通さない", () => {
    expect(Turn.safeParse({ q: "あ".repeat(500), a: "" }).success).toBe(true);
    expect(Turn.safeParse({ q: "あ".repeat(501), a: "" }).success).toBe(false);
    expect(Turn.safeParse({ q: "  ", a: "" }).success).toBe(false);
  });
  it("会話はデータとして <conversation> で区切る", () => {
    expect(conversationText([{ q: "雨漏りの家は？", a: "受けねえ" }])).toBe("<conversation>\n若手：雨漏りの家は？\nベテラン：受けねえ\n</conversation>");
  });
});
