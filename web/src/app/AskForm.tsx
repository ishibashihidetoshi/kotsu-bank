"use client";
import { useState } from "react";

type Memo = { id: string; title: string; judgment: string; reason: string; boundary: string };
type Res = { no_record?: boolean; answer?: string; memos?: Memo[]; error?: string; requestId: string };

// 段階6で画面を作り直す。いまは質問して、答えと根拠のメモを文字で出すだけ
export function AskForm({ siteKey }: { siteKey: string }) {
  const [res, setRes] = useState<Res | null>(null);
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const r = await fetch("/api/ask", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: String(f.get("cf-turnstile-response") ?? ""), question: String(f.get("question") ?? "") }),
    });
    setRes(await r.json());
    setBusy(false);
    (window as unknown as { turnstile?: { reset: () => void } }).turnstile?.reset();
  }
  return (
    <form onSubmit={onSubmit}>
      <label htmlFor="q">若手として、木村 棟梁の判断を聞く</label>
      <textarea id="q" name="question" maxLength={500} rows={3} required placeholder="例：隣の家の塀まで40cmしかありません。どう進めればよいですか？" />
      <div className="cf-turnstile" data-sitekey={siteKey} />
      <button type="submit" disabled={busy}>{busy ? "考えています…" : "聞く"}</button>
      {res && (
        <section aria-live="polite">
          {res.error ? <p>{res.error}（ID: {res.requestId}）</p> : <p>{res.answer}</p>}
          {res.memos?.map((m) => (
            <div key={m.id} className="memo">
              <strong>{m.id} {m.title}</strong>
              <p>判断：{m.judgment}</p>
              <p>理由：{m.reason}</p>
              <p>境目：{m.boundary}</p>
            </div>
          ))}
        </section>
      )}
    </form>
  );
}
