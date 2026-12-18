// 案件メモ・先輩の確認・棟梁に聞いた判断メモは、端末の中（localStorage）にだけ残り、外へ送らない
import { describe, expect, it, vi } from "vitest";

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), keys: () => [...m.keys()] };
};
const local = mem();
const session = mem();
Object.assign(globalThis, { localStorage: local, sessionStorage: session });
const fetchSpy = vi.fn();
globalThis.fetch = fetchSpy as unknown as typeof fetch;

const s = await import("@/components/store");

describe("端末の中だけのデータ", () => {
  it("案件メモを書く・確認する・判断メモを残すとき、通信しない", () => {
    s.setDraft({ q: "値引きはどこまで？", ids: ["R19"], answer: "8%まで" });
    const memo = s.addCaseMemo({ caseId: "aoki", asked: { q: "値引きはどこまで？", ids: ["R19"] }, judgment: "8%まで", did: "出し直した", status: "wait" });
    s.review(memo.id, { status: "comment", comment: "合ってる" });
    const r31 = s.addLocalMemo({ title: "t", condition: "c", judgment: "j", reason: "r", boundary: "不明", question: "q" });
    s.logNoRecord("太陽光パネル");

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(r31.id).toBe("R31");
    expect(s.getCaseMemos().find((m) => m.id === memo.id)).toMatchObject({ status: "comment", comment: "合ってる" });
    expect(local.keys().every((k) => k.startsWith("kb."))).toBe(true);
  });

  it("画面のコードに、案件メモをサーバーへ送る呼び出しがない", async () => {
    const { readFileSync } = await import("node:fs");
    for (const f of ["src/components/store.ts", "src/components/CaseViews.tsx", "src/components/ToryoHome.tsx"])
      expect(readFileSync(f, "utf8")).not.toMatch(/fetch\(|post\(|sendBeacon|XMLHttpRequest/);
  });
});
