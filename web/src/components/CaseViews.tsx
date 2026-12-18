"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CASES, type CaseMemo } from "@/lib/sample";
import { addCaseMemo, clearDraft, getDraft, review, useCaseMemos, type Draft } from "./store";

const caseName = (id: string) => CASES.find((c) => c.id === id);

function badge(list: CaseMemo[]) {
  const wait = list.filter((m) => m.status === "wait").length;
  const comment = list.filter((m) => m.status === "comment").length;
  if (wait) return <span className="st wait-y">確認待ち {wait}</span>;
  if (comment) return <span className="st blue">コメント {comment}</span>;
  return <span className="st here">すべて確認ずみ</span>;
}

// 先輩のコメントのお知らせ（若手のホームと案件メモの一覧）
export function CommentNotice() {
  const { memos } = useCaseMemos();
  const c = memos.find((m) => m.status === "comment");
  if (!c) return null;
  return (
    <Link href={`/memo/${c.caseId}`} className="glass card notice">
      <span className="avatar blue" aria-hidden="true">田</span>
      <span className="grow"><b>田中さん</b>から「{c.comment?.split("\n")[0].slice(0, 14)}…」</span>
      <span className="accent strong">見る</span>
    </Link>
  );
}

export function CaseList() {
  const { memos } = useCaseMemos();
  return (
    <>
      <CommentNotice />
      <section className="glass card" aria-labelledby="cases">
        <h2 id="cases" className="lab">進行中・最近の案件</h2>
        <ul className="rows">
          {CASES.map((c) => {
            const list = memos.filter((m) => m.caseId === c.id);
            return (
              <li key={c.id}>
                <Link href={`/memo/${c.id}`} className="row center-row">
                  <span className="grow col">
                    <span className="strong">{c.name} {c.work} <span className="hint">（架空）</span></span>
                    <span className="hint">メモ {list.length}件・{list[0]?.date} 更新</span>
                  </span>
                  {badge(list)}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <Link href="/memo/new" className="glass fab" aria-label="案件メモを書く">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>書く
      </Link>
    </>
  );
}

const STATUS = { wait: <span className="st wait-y">田中さんの確認待ち</span>, comment: <span className="st blue">コメントあり</span>, ok: <span className="st here">確認ずみ</span>, none: null };

function MemoCard({ m }: { m: CaseMemo }) {
  return (
    <article className="glass card stack-s">
      <div className="between"><span className="strong">{m.date}</span>{STATUS[m.status]}</div>
      {m.asked && (
        <div>
          <p className="lab between">AI に聞いたこと<span className="chips">{m.asked.ids.map((id) => <Link key={id} href={`/ai/memos?id=${id}`} className="chip">{id}</Link>)}</span></p>
          <p>{m.asked.q}</p>
        </div>
      )}
      <div><p className="lab">自分の判断</p><p className="strong">{m.judgment}</p></div>
      {m.did && <div><p className="lab">やったこと</p><p>{m.did}</p></div>}
      {m.comment && (
        <div className="comment">
          <span className="avatar blue small" aria-hidden="true">田</span>
          <p>{m.comment}</p>
        </div>
      )}
    </article>
  );
}

export function CaseDetail({ id }: { id: string }) {
  const { memos } = useCaseMemos();
  const c = caseName(id);
  if (!c) return <p className="muted">案件が見つかりません</p>;
  return (
    <>
      <div className="head"><div><p className="sub"><Link href="/memo">‹ 案件メモ</Link></p><h1>{c.name} {c.work}</h1><p className="hint">（架空）</p></div></div>
      {memos.filter((m) => m.caseId === id).map((m) => <MemoCard key={m.id} m={m} />)}
    </>
  );
}

export function WriteMemo() {
  const router = useRouter();
  const [draft, setDraftState] = useState<Draft | null>(null);
  const [caseId, setCaseId] = useState<string>(CASES[0].id);
  const [judgment, setJudgment] = useState("");
  const [did, setDid] = useState("");
  const [ask, setAsk] = useState(true);
  useEffect(() => { setDraftState(getDraft()); }, []);

  function save() {
    addCaseMemo({ caseId, asked: draft ? { q: draft.q, ids: draft.ids } : undefined, judgment: judgment.trim(), did: did.trim(), status: ask ? "wait" : "none" });
    clearDraft();
    router.push(`/memo/${caseId}`);
  }

  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="between">
        <button type="button" className="text-btn" onClick={() => { clearDraft(); router.back(); }}>キャンセル</button>
        <h1 className="h-small">案件メモを書く</h1>
        <button type="submit" className="text-btn accent strong" disabled={!judgment.trim()}>保存</button>
      </div>
      <label className="glass card field">
        <span className="lab">案件</span>
        <select value={caseId} onChange={(e) => setCaseId(e.target.value)}>
          {CASES.map((c) => <option key={c.id} value={c.id}>{c.name} {c.work}</option>)}
        </select>
      </label>
      <section className="glass card stack-s">
        <p className="lab">AI に聞いたこと <span className="hint">（会話から自動で入ります）</span></p>
        {draft ? (
          <>
            <p>{draft.q}</p>
            <p className="muted">→ {draft.answer.slice(0, 60)}{draft.answer.length > 60 && "…"}</p>
            <div className="chips">{draft.ids.map((id) => <span key={id} className="chip">{id}</span>)}</div>
          </>
        ) : <p className="muted">なし（AI タブの答えの「＋ 案件メモに残す」から書くと入ります）</p>}
      </section>
      <label className="glass card field">
        <span className="lab">自分の判断</span>
        <textarea value={judgment} onChange={(e) => setJudgment(e.target.value)} maxLength={300} rows={3} placeholder="例：閑散期なので8%まで" required />
      </label>
      <label className="glass card field">
        <span className="lab">やったこと</span>
        <textarea value={did} onChange={(e) => setDid(e.target.value)} maxLength={300} rows={3} placeholder="例：見積書を出し直した、お客様に電話した" />
      </label>
      <label className="glass card toggle">
        <span className="avatar blue small" aria-hidden="true">田</span>
        <span className="grow strong">田中さんに確認を頼む</span>
        <input type="checkbox" role="switch" {...{ switch: "" }} checked={ask} onChange={(e) => setAsk(e.target.checked)} />
      </label>
      <p className="hint center">案件メモはこの端末の中にだけ残ります。サーバーには送りません。</p>
    </form>
  );
}

// 先輩のホーム：確認待ちの案件メモに、その場で「合ってる」「コメントする」
export function SenpaiHome() {
  const { memos, refresh } = useCaseMemos();
  const [writing, setWriting] = useState<string | null>(null);
  const [text, setText] = useState("");
  const waiting = memos.filter((m) => m.status === "wait");
  const shown = waiting.slice(0, 2);
  const done = (id: string, r: Parameters<typeof review>[1]) => { review(id, r); setWriting(null); setText(""); refresh(); };
  return (
    <>
      <section className="glass card">
        <p className="big-num"><b className="accent">{waiting.length}</b> 件の判断メモが確認待ちです</p>
        <p className="muted">若手が現場で決めたことを、合っていたか見てください</p>
      </section>
      {shown.map((m) => (
        <article key={m.id} className="glass card stack-s">
          <div className="between"><span><b>{m.author}</b><span className="muted">・{caseName(m.caseId)?.name}</span></span><span className="hint">{m.date}</span></div>
          {m.asked && <p className="muted">聞いたこと：{m.asked.q}</p>}
          <p className="strong">{m.judgment}</p>
          {writing === m.id ? (
            <div className="stack-s">
              <label className="sr" htmlFor={`c-${m.id}`}>コメント</label>
              <textarea id={`c-${m.id}`} className="input" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} rows={3} placeholder="例：判断は合ってる。ただ…" />
              <div className="btns">
                <button type="button" className="ghost-btn" onClick={() => setWriting(null)}>やめる</button>
                <button type="button" className="dark-btn grow" disabled={!text.trim()} onClick={() => done(m.id, { status: "comment", comment: text.trim() })}>コメントを送る</button>
              </div>
            </div>
          ) : (
            <div className="btns">
              <button type="button" className="dark-btn grow" onClick={() => done(m.id, { status: "ok" })}>合ってる</button>
              <button type="button" className="ghost-btn grow" onClick={() => setWriting(m.id)}>コメントする</button>
            </div>
          )}
        </article>
      ))}
      {waiting.length > shown.length && <p className="hint center">ほか {waiting.length - shown.length} 件</p>}
      {waiting.length === 0 && <p className="muted center">確認待ちはありません</p>}
      <p className="hint center">確認はこの端末の中にだけ残ります（デモ）</p>
    </>
  );
}
