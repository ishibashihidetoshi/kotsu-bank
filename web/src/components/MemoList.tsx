"use client";
import { useEffect, useMemo, useState } from "react";
import { getLocalMemos } from "./store";

type M = { id: string; title: string; condition: string; judgment: string; reason: string; boundary: string; local?: boolean };

// 境目の札：数字があれば数字だけ（「5%」「60cm」）、なければ「あり」、不明なら「まだ」
export function boundaryTag(b: string): string {
  if (/^(不明|—|-)/.test(b.trim())) return "まだ";
  const n = b.match(/\d+(?:\.\d+)?\s*(?:%|％|cm|mm|m|℃|年|万円|円|割|時間|日|回|歳)/);
  return n ? n[0].replace(/\s/g, "") : "あり";
}

export function MemoList({ memos }: { memos: M[] }) {
  const [local, setLocal] = useState<M[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    setLocal(getLocalMemos().map((m) => ({ ...m, local: true })));
    const id = new URLSearchParams(location.search).get("id");
    if (id) { setOpen(id); setTimeout(() => document.getElementById(`m-${id}`)?.scrollIntoView({ block: "center" }), 50); }
  }, []);
  const all = useMemo(() => [...local.slice().reverse(), ...memos], [local, memos]);
  const shown = all.filter((m) => !q.trim() || [m.id, m.title, m.condition, m.judgment, m.reason, m.boundary].some((x) => x.includes(q.trim())));

  return (
    <>
      <label className="glass search">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6A645C" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        <span className="sr">判断メモを探す</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="判断メモを探す" type="search" />
      </label>
      <ul className="glass card rows" aria-label="判断メモ">
        {shown.map((m) => {
          const tag = boundaryTag(m.boundary);
          const isOpen = open === m.id;
          return (
            <li key={m.id} id={`m-${m.id}`}>
              <button type="button" className={isOpen ? "row memo-row open" : "row memo-row"} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : m.id)}>
                <span className="rid">{m.id}</span>
                <span className="grow col">
                  <span className="strong">{m.title}</span>
                  <span className="tags">
                    <span className={tag === "まだ" ? "st wait-y" : "st acc"}>境目 {tag}</span>
                    {m.local && <span className="st here">この端末だけ</span>}
                    <span className="reason">理由：{m.reason}</span>
                  </span>
                </span>
              </button>
              {isOpen && (
                <dl className="detail">
                  <dt>条件</dt><dd>{m.condition}</dd>
                  <dt>判断</dt><dd>{m.judgment}</dd>
                  <dt>理由</dt><dd>{m.reason}</dd>
                  <dt>境目</dt><dd>{m.boundary}</dd>
                </dl>
              )}
            </li>
          );
        })}
        {shown.length === 0 && <li className="muted pad">見つかりませんでした</li>}
      </ul>
      <p className="hint center">木村 棟梁（架空）から聞き取った {all.length} 件{local.length > 0 && `（うち ${local.length} 件はこの端末だけ）`}</p>
    </>
  );
}
