"use client";
import { useState } from "react";
import { useTurnstile } from "./useTurnstile";
import { errorText, post } from "./post";

type Memo = { id: string; title: string; judgment: string; reason: string; boundary: string };
type Res = { no_record?: boolean; answer?: string; memos?: Memo[] };

const EXAMPLES = [
  "2月の工事で、施主から10%値引きしてほしいと言われました。どこまで応じてよいですか？",
  "隣の家の塀まで40cmしかありません。どう進めればよいですか？",
  "屋根に太陽光パネルが載っています。塗装のとき、パネルの脱着はどうしますか？",
];

export function AskForm({ siteKey }: { siteKey: string }) {
  const ts = useTurnstile(siteKey);
  const [question, setQuestion] = useState("");
  const [res, setRes] = useState<(Res & { error?: string; requestId?: string }) | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ts.ready || busy) return;
    setBusy(true);
    setRes(await post<Res>("/api/ask", { token: ts.take(), question }));
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} className="stack">
      <label htmlFor="q">若手の浜田として、木村 棟梁の判断を聞く</label>
      <textarea id="q" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={500} rows={3} required />
      <div className="chips" aria-label="質問の例">
        {EXAMPLES.map((x) => <button type="button" key={x} className="chip" onClick={() => setQuestion(x)}>{x}</button>)}
      </div>
      <p className="note">個人情報や会社の情報は入力しないでください。入力は保存しません。</p>
      <div ref={ts.ref} />
      <button type="submit" className="primary" disabled={!ts.ready || busy || !question.trim()}>
        {busy ? "考えています…" : ts.ready ? "聞く" : "確認中…"}
      </button>
      {res && (
        <section aria-live="polite" className="answer">
          {res.error ? <p className="error">{errorText(res)}</p> : <p className={res.no_record ? "no-record" : ""}>{res.answer}</p>}
          {res.memos?.map((m) => (
            <div key={m.id} className="memo">
              <strong>根拠 {m.id}：{m.title}</strong>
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
