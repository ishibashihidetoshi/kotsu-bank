"use client";
import { useState } from "react";
import { useTurnstile } from "./useTurnstile";
import { errorText, post } from "./post";

type Turn = { q: string; a: string };
type Memo = { title: string; condition: string; judgment: string; reason: string; boundary: string; vague: boolean };
const MAX_TURNS = 10;

// 自分で聞いてみる：訪問者がベテラン役（AI）に直接質問し、最後に判断メモにまとめる。会話は画面の中だけ（保存しない）
export function TryInterview({ siteKey }: { siteKey: string }) {
  const ts = useTurnstile(siteKey);
  const [history, setHistory] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [memos, setMemos] = useState<Memo[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const left = MAX_TURNS - history.length;

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    if (!ts.ready || busy || left <= 0) return;
    setBusy(true);
    setError("");
    const r = await post<{ answer: string }>("/api/veteran", { token: ts.take(), history, question });
    if (r.error) setError(errorText(r) ?? "");
    else { setHistory([...history, { q: question.trim(), a: r.answer }]); setQuestion(""); }
    setBusy(false);
  }

  async function summarize() {
    if (!ts.ready || busy || history.length === 0) return;
    setBusy(true);
    setError("");
    const r = await post<{ memos: Memo[] }>("/api/memo", { token: ts.take(), history });
    if (r.error) setError(errorText(r) ?? "");
    else setMemos(r.memos);
    setBusy(false);
  }

  return (
    <div className="stack">
      <ol className="chat">
        {history.map((t, i) => (
          <li key={i}>
            <p className="q">あなた：{t.q}</p>
            <p className="a">木村：{t.a}</p>
          </li>
        ))}
      </ol>
      <form onSubmit={ask} className="stack">
        <label htmlFor="iq">木村 棟梁に聞く（あと {left} 回）</label>
        <textarea id="iq" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={500} rows={2} required disabled={left <= 0}
          placeholder="ヒント：「判断の基準は？」より「雨漏りしている家から塗装の依頼が来たら？」のように、具体的な1件を前に置くと話してくれます" />
        <p className="note">個人情報や会社の情報は入力しないでください。会話は保存しません。</p>
        <div ref={ts.ref} />
        <div className="row">
          <button type="submit" className="primary" disabled={!ts.ready || busy || left <= 0 || !question.trim()}>
            {busy ? "考えています…" : ts.ready ? "聞く" : "確認中…"}
          </button>
          <button type="button" onClick={summarize} disabled={!ts.ready || busy || history.length === 0}>メモにまとめる</button>
        </div>
      </form>
      {error && <p className="error" aria-live="polite">{error}</p>}
      {memos && (
        <section aria-live="polite">
          <h3>聞き出した判断メモ（{memos.filter((m) => !m.vague).length} 件{memos.some((m) => m.vague) && `、あいまいな答え ${memos.filter((m) => m.vague).length} 件`}）</h3>
          {memos.length === 0 && <p>まだ判断が出ていません。具体的な1件を前に置いて聞いてみてください。</p>}
          {memos.map((m, i) => (
            <div key={i} className={m.vague ? "memo vague" : "memo"}>
              {m.vague && <p className="tag">あいまいな答え：条件も境目も分からないので、判断としては使えません。具体的な1件を前に置いて聞き直してみてください</p>}
              <strong>{m.title}</strong>
              <p>条件：{m.condition}</p>
              <p>判断：{m.judgment}</p>
              <p>理由：{m.reason}</p>
              <p>境目：{m.boundary}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
