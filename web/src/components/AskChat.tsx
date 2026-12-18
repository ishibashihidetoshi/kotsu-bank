"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { errorText, post } from "./post";
import { addLocalMemo, logNoRecord, setDraft } from "./store";
import { useTurnstile } from "./useTurnstile";
import { useKeyboard } from "./useKeyboard";

type Ref = { id: string; title: string };
type Msg =
  | { kind: "me"; text: string }
  | { kind: "answer"; text: string; memos: Ref[]; q: string }
  | { kind: "none"; q: string; asked: boolean }
  | { kind: "toryo"; text: string }
  | { kind: "saved"; ids: string[] }
  | { kind: "note"; text: string; error?: boolean };
type Memo = { title: string; condition: string; judgment: string; reason: string; boundary: string; vague: boolean };

const EXAMPLES = ["2月の工事で10%値引きを頼まれた。どこまで応じていい？", "隣の塀まで40cm しかない家は？", "屋根に太陽光パネルがある家は？"];

export function AskChat({ siteKey, seg, perIp, initialLeft }: { siteKey: string; seg: React.ReactNode; perIp: number; initialLeft: number | null }) {
  const ts = useTurnstile(siteKey);
  useKeyboard();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<number | null>(initialLeft);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (msgs.length) end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs, busy]);

  const add = (...m: Msg[]) => setMsgs((x) => [...x, ...m]);
  const fail = (r: { error?: string; requestId?: string }) => add({ kind: "note", text: errorText(r) ?? "うまくいきませんでした", error: true });

  // 判断メモから答える（記録がなければ、棟梁に聞くボタンを出す）
  async function ask(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    setBusy(true);
    setQ("");
    add({ kind: "me", text: question });
    const r = await post<{ no_record: boolean; answer: string; memos: Ref[]; remaining: number }>("/api/ask", { token: await ts.next(), question });
    if (typeof r.remaining === "number") setLeft(r.remaining);
    if (r.error) fail(r);
    else if (r.no_record) { logNoRecord(question); add({ kind: "none", q: question, asked: false }); }
    else add({ kind: "answer", text: r.answer, memos: r.memos.map(({ id, title }) => ({ id, title })), q: question });
    setBusy(false);
  }

  // 記録がないとき：棟梁役に聞き、答えを判断メモの形にして、この端末に残す
  async function askToryo(i: number, question: string) {
    if (busy) return;
    setBusy(true);
    setMsgs((x) => x.map((m, j) => (j === i && m.kind === "none" ? { ...m, asked: true } : m)));
    const v = await post<{ answer: string; remaining: number }>("/api/veteran", { token: await ts.next(), history: [], question });
    if (typeof v.remaining === "number") setLeft(v.remaining);
    if (v.error) { fail(v); setBusy(false); return; }
    add({ kind: "toryo", text: v.answer });
    const m = await post<{ memos: Memo[]; remaining: number }>("/api/memo", { token: await ts.next(), history: [{ q: question, a: v.answer }] });
    if (typeof m.remaining === "number") setLeft(m.remaining);
    if (m.error) fail(m);
    else {
      const usable = m.memos.filter((x) => !x.vague);
      if (usable.length === 0) add({ kind: "note", text: "条件や境目がはっきりしないので、判断メモにはしませんでした。具体的な1件を前に置いて聞き直してみてください" });
      else add({ kind: "saved", ids: usable.map(({ vague: _, ...x }) => addLocalMemo({ ...x, question }).id) });
    }
    setBusy(false);
  }

  return (
    <>
      <div className="head">
        <div>
          <p className="sub">メモから答え、なければ棟梁に聞く</p>
          <h1 className="big">AI</h1>
        </div>
        <p className="glass pill" aria-live="polite">{left === null ? `1日${perIp}回まで` : <>あと <b className="accent">{left}</b> 回</>}</p>
      </div>
      {seg}

      <div className="chat" aria-live="polite">
        {msgs.length === 0 && (
          <div className="glass card stack-s">
            <p className="muted">現場で迷ったことを聞いてください。木村 棟梁（架空）の判断メモ30件だけを根拠に答えます。</p>
            {EXAMPLES.map((x) => <button key={x} type="button" className="chip-q" onClick={() => setQ(x)}>{x}</button>)}
            <p className="hint">個人情報や会社の情報は入力しないでください。入力は保存しません。</p>
          </div>
        )}
        {msgs.map((m, i) => {
          switch (m.kind) {
            case "me": return <p key={i} className="me">{m.text}</p>;
            case "answer": return (
              <div key={i} className="glass bubble">
                <p className="sub">判断メモから</p>
                <p className="ans">{m.text}</p>
                <div className="chips">
                  {m.memos.map((x) => <Link key={x.id} href={`/ai/memos?id=${x.id}`} className="chip">{x.id} {x.title}</Link>)}
                  <Link href="/memo/new" className="add" onClick={() => setDraft({ q: m.q, ids: m.memos.map((x) => x.id), answer: m.text })}>＋ 案件メモに残す</Link>
                </div>
              </div>
            );
            case "none": return (
              <div key={i} className="glass bubble">
                <p className="norec"><span aria-hidden="true" />記録がありません</p>
                {!m.asked && (
                  <button type="button" className="dark-btn" disabled={busy} onClick={() => askToryo(i, m.q)}>
                    <span className="avatar small light" aria-hidden="true">木</span>木村 棟梁に聞いてみる
                  </button>
                )}
              </div>
            );
            case "toryo": return (
              <div key={i} className="toryo">
                <span className="avatar ink" aria-hidden="true">木</span>
                <p className="glass">{m.text}</p>
              </div>
            );
            case "saved": return (
              <Link key={i} href={`/ai/memos?id=${m.ids[0]}`} className="saved">
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M5 12l5 5 9-10" /></svg>
                判断メモ {m.ids.join("・")} に残しました（この端末だけ）
              </Link>
            );
            case "note": return <p key={i} className={m.error ? "note error" : "note"}>{m.text}</p>;
          }
        })}
        {busy && <p className="note">考えています…</p>}
        <div ref={end} />
      </div>

      <form className="glass askbar" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <div ref={ts.ref} className="ts" />
        <svg role="img" aria-label={ts.ready ? "人間の確認ずみ" : "人間の確認中"} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={ts.ready ? "#2E7D5B" : "#A8A29A"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z" />{ts.ready && <path d="M9 12l2 2 4-4" />}</svg>
        <label htmlFor="q" className="sr">現場のことを聞く</label>
        <input id="q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder="現場のことを聞く" enterKeyHint="send" autoComplete="off" />
        <button type="submit" className="send" aria-label="送る" disabled={!ts.ready || busy || !q.trim() || left === 0}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
        </button>
      </form>
    </>
  );
}
