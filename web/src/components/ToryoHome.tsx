"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { NO_RECORD_SAMPLE } from "@/lib/sample";
import { getLocalMemos, getNoRecord } from "./store";

type Weak = { id: string; title: string };

// 棟梁のホーム：記録がなかった質問（回数順）と、境目がまだの判断メモ
export function ToryoHome({ weak }: { weak: Weak[] }) {
  const [asked, setAsked] = useState(NO_RECORD_SAMPLE);
  const [local, setLocal] = useState<Weak[]>([]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const counts = new Map(NO_RECORD_SAMPLE.map((x) => [x.q, x.n]));
    for (const q of getNoRecord()) counts.set(q, (counts.get(q) ?? 0) + 1);
    setAsked([...counts].map(([q, n]) => ({ q, n })).sort((a, b) => b.n - a.n).slice(0, 5));
    setLocal(getLocalMemos().filter((m) => /^不明/.test(m.boundary)).map(({ id, title }) => ({ id, title })));
  }, []);
  return (
    <>
      <section className="glass card" aria-labelledby="norec">
        <h2 id="norec" className="lab">若手が聞いたのに、記録がなかったこと</h2>
        <ul className="rows">
          {asked.map((x) => (
            <li key={x.q} className="row center-row"><span className="count">{x.n}<small>回</small></span><span className="grow strong">{x.q}</span></li>
          ))}
        </ul>
      </section>
      <section className="glass card" aria-labelledby="weak">
        <h2 id="weak" className="lab">境目がまだ決まっていない判断</h2>
        <ul className="rows">
          {[...local, ...weak].map((m) => (
            <li key={m.id}><Link href={`/ai/memos?id=${m.id}`} className="row center-row"><span className="rid">{m.id}</span><span className="grow strong">{m.title}</span><span className="st wait-y">境目 まだ</span></Link></li>
          ))}
        </ul>
      </section>
      <button type="button" className="dark-btn big-btn" onClick={() => setOpen(!open)} aria-expanded={open}>話して答える（10分）</button>
      <p className="hint center">AI が上から順に聞きます。答えは判断メモになります</p>
      {open && (
        <div className="glass card stack-s">
          <p className="muted">このデモでは、棟梁役も AI が演じています。聞き出し役の AI がどこまで聞き出せたかの評価は、<Link href="/about" className="accent strong">このデモについて</Link> に載せています。</p>
          <Link href="/about/interview" className="ghost-btn">聞き取りの例を見る</Link>
        </div>
      )}
    </>
  );
}
